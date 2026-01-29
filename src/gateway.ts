// Gateway client for connecting to Moltbot
// Based on Moltbot's protocol (ui/src/ui/gateway.ts)

export type GatewayEventFrame = {
  type: 'event';
  event: string;
  payload?: unknown;
  seq?: number;
};

export type GatewayResponseFrame = {
  type: 'res';
  id: string;
  ok: boolean;
  payload?: unknown;
  error?: { code: string; message: string };
};

export type GatewayHelloOk = {
  type: 'hello-ok';
  protocol: number;
  features?: { methods?: string[]; events?: string[] };
  snapshot?: unknown;
};

type Pending = {
  resolve: (value: unknown) => void;
  reject: (err: Error) => void;
};

export type GatewayClientOptions = {
  url: string;
  password?: string;
  maxReconnectAttempts?: number; // Max retries before giving up (default: 10, -1 for infinite)
  onHello?: (hello: GatewayHelloOk) => void;
  onEvent?: (evt: GatewayEventFrame) => void;
  onClose?: (info: { code: number; reason: string }) => void;
  onStreamChunk?: (sessionId: string, chunk: string) => void;
  onReconnecting?: (attempt: number, maxAttempts: number) => void;
  onMaxReconnectReached?: () => void;
  onConnecting?: () => void;
};

export class GatewayClient {
  private ws: WebSocket | null = null;
  private pending = new Map<string, Pending>();
  private closed = false;
  private backoffMs = 800;
  private msgId = 0;
  private reconnectAttempts = 0;
  private maxReconnectAttempts: number;

  constructor(private opts: GatewayClientOptions) {
    this.maxReconnectAttempts = opts.maxReconnectAttempts ?? 10;
  }

  start() {
    this.closed = false;
    this.reconnectAttempts = 0;
    this.backoffMs = 800;
    this.connect();
  }

  /** Reset and attempt to reconnect after max attempts reached */
  retry() {
    this.reconnectAttempts = 0;
    this.backoffMs = 800;
    this.connect();
  }

  stop() {
    this.closed = true;
    this.ws?.close();
    this.ws = null;
    this.flushPending(new Error('gateway client stopped'));
  }

  get connected() {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  private connect() {
    if (this.closed) return;
    this.opts.onConnecting?.();
    this.ws = new WebSocket(this.opts.url);
    this.ws.onopen = () => this.sendConnect();
    this.ws.onmessage = (ev) => this.handleMessage(String(ev.data ?? ''));
    this.ws.onclose = (ev) => {
      this.ws = null;
      this.flushPending(new Error(`gateway closed (${ev.code}): ${ev.reason}`));
      this.opts.onClose?.({ code: ev.code, reason: ev.reason || '' });
      this.scheduleReconnect();
    };
    this.ws.onerror = () => {};
  }

  private scheduleReconnect() {
    if (this.closed) return;

    // Check if we've exceeded max attempts (-1 means infinite)
    if (this.maxReconnectAttempts !== -1 && this.reconnectAttempts >= this.maxReconnectAttempts) {
      this.opts.onMaxReconnectReached?.();
      return;
    }

    this.reconnectAttempts++;
    this.opts.onReconnecting?.(this.reconnectAttempts, this.maxReconnectAttempts);

    const delay = this.backoffMs;
    this.backoffMs = Math.min(this.backoffMs * 1.7, 15_000);
    setTimeout(() => this.connect(), delay);
  }

  private flushPending(err: Error) {
    for (const [, p] of this.pending) p.reject(err);
    this.pending.clear();
  }

  private sendConnect() {
    const params = {
      minProtocol: 3,
      maxProtocol: 3,
      client: {
        id: 'proxi-desktop',
        version: '0.1.0',
        platform: 'desktop',
        mode: 'webchat',
      },
      role: 'operator',
      scopes: ['operator.admin'],
      caps: [],
      auth: this.opts.password ? { password: this.opts.password } : undefined,
    };

    this.request<GatewayHelloOk>('connect', params)
      .then((hello) => {
        // Reset reconnect state on successful connection
        this.backoffMs = 800;
        this.reconnectAttempts = 0;
        this.opts.onHello?.(hello);
      })
      .catch(() => {
        this.ws?.close(4008, 'connect failed');
      });
  }

  private handleMessage(raw: string) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return;
    }

    const frame = parsed as { type?: unknown };

    if (frame.type === 'event') {
      const evt = parsed as GatewayEventFrame;

      // Handle streaming events
      if (evt.event === 'session.stream.chunk') {
        const payload = evt.payload as { sessionId?: string; chunk?: string } | undefined;
        if (payload?.sessionId && payload?.chunk) {
          this.opts.onStreamChunk?.(payload.sessionId, payload.chunk);
        }
      }

      this.opts.onEvent?.(evt);
      return;
    }

    if (frame.type === 'res') {
      const res = parsed as GatewayResponseFrame;
      const pending = this.pending.get(res.id);
      if (!pending) return;
      this.pending.delete(res.id);
      if (res.ok) pending.resolve(res.payload);
      else pending.reject(new Error(res.error?.message ?? 'request failed'));
      return;
    }
  }

  request<T = unknown>(method: string, params?: unknown): Promise<T> {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return Promise.reject(new Error('gateway not connected'));
    }
    const id = String(++this.msgId);
    const frame = { type: 'req', id, method, params };
    const p = new Promise<T>((resolve, reject) => {
      this.pending.set(id, { resolve: (v) => resolve(v as T), reject });
    });
    this.ws.send(JSON.stringify(frame));
    return p;
  }

  // High-level API methods
  async sendMessage(
    sessionId: string,
    message: string,
    attachments?: Array<{ path: string; name: string; mimeType?: string }>
  ): Promise<{ messageId: string }> {
    return this.request('session.message', {
      sessionId,
      message,
      attachments: attachments?.map((a) => ({
        type: 'file',
        path: a.path,
        name: a.name,
        mimeType: a.mimeType,
      })),
    });
  }

  async createSession(agentId?: string): Promise<{ sessionId: string }> {
    return this.request('session.create', { agentId });
  }

  async getSessionHistory(sessionId: string): Promise<{ messages: unknown[] }> {
    return this.request('session.history', { sessionId });
  }

  // Sandbox methods
  async approveSandboxChange(
    sandboxId: string,
    changeId: string,
    agentId?: string,
    sessionKey?: string
  ): Promise<{ ok: boolean }> {
    return this.request('sandbox.approve.change', { sandboxId, changeId, agentId, sessionKey });
  }

  async rejectSandboxChange(
    sandboxId: string,
    changeId: string,
    agentId?: string,
    sessionKey?: string
  ): Promise<{ ok: boolean }> {
    return this.request('sandbox.reject.change', { sandboxId, changeId, agentId, sessionKey });
  }

  async approveAllSandboxChanges(
    sandboxId: string,
    agentId?: string,
    sessionKey?: string
  ): Promise<{ ok: boolean }> {
    return this.request('sandbox.approve.all', { sandboxId, agentId, sessionKey });
  }

  async rejectAllSandboxChanges(
    sandboxId: string,
    agentId?: string,
    sessionKey?: string
  ): Promise<{ ok: boolean }> {
    return this.request('sandbox.reject.all', { sandboxId, agentId, sessionKey });
  }

  async getSandboxSession(
    sandboxId: string,
    agentId?: string,
    sessionKey?: string
  ): Promise<{
    sandboxId: string;
    description: string;
    status: string;
    changes: Array<{
      id: string;
      type: string;
      path: string;
      originalPath?: string;
      diff?: string;
      content?: string;
      language?: string;
    }>;
  }> {
    return this.request('sandbox.get', { sandboxId, agentId, sessionKey });
  }

  async listPendingSandboxes(
    agentId?: string,
    sessionKey?: string
  ): Promise<{
    sessions: Array<{
      sandboxId: string;
      description: string;
      changeCount: number;
      createdAt: number;
    }>;
  }> {
    return this.request('sandbox.list.pending', { agentId, sessionKey });
  }

  // Skills API
  async getSkillsStatus(): Promise<{
    skills: Array<{
      name: string;
      description: string;
      source: string;
      skillKey: string;
      emoji?: string;
      primaryEnv?: string;
      disabled: boolean;
      eligible: boolean;
      missing: { bins: string[]; env: string[]; config: string[] };
      install?: Array<{ id: string; manager: string; command: string }>;
    }>;
  }> {
    return this.request('skills.status', {});
  }

  async updateSkillEnabled(skillKey: string, enabled: boolean): Promise<{ ok: boolean }> {
    return this.request('skills.update', { skillKey, enabled });
  }

  async saveSkillApiKey(skillKey: string, envName: string, value: string): Promise<{ ok: boolean }> {
    return this.request('skills.setApiKey', { skillKey, envName, value });
  }

  async installSkill(skillKey: string, installId: string): Promise<{ ok: boolean; output?: string }> {
    return this.request('skills.install', { skillKey, installId });
  }

  // Agents API
  async getAgentsList(): Promise<{
    defaultId: string;
    agents: Array<{
      id: string;
      name?: string;
      identity?: { name?: string; emoji?: string; avatar?: string };
    }>;
  }> {
    return this.request('agents.list', {});
  }

  // Tools API
  async getToolsList(): Promise<{
    tools: Array<{
      name: string;
      description: string;
      category: string;
      enabled: boolean;
      requiresApproval: boolean;
    }>;
  }> {
    return this.request('tools.list', {});
  }

  async updateToolEnabled(toolName: string, enabled: boolean): Promise<{ ok: boolean }> {
    return this.request('tools.update', { toolName, enabled });
  }
}
