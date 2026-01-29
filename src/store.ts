import { create } from 'zustand';

// Types
export type Attachment = {
  id: string;
  name: string;
  path: string;
  type: 'image' | 'document' | 'code' | 'other';
  size: number;
  mimeType?: string;
};

export type Message = {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  isStreaming?: boolean;
  attachments?: Attachment[];
};

export type LogEvent = {
  id: string;
  source: 'gateway' | 'tool' | 'system';
  event: string;
  payload: unknown;
  timestamp: number;
};

export type MemoryTab = 'history' | 'files' | 'scratchpad';

export type HistoryItem = {
  id: string;
  query: string;
  response: string;
  timestamp: number;
  tool?: string;
};

export type ActiveFile = {
  path: string;
  name: string;
  lastAccessed: number;
  type: 'code' | 'document' | 'config' | 'other';
};

export type OrbState = 'idle' | 'thinking' | 'speaking' | 'listening';

// Mobile UI Types
export type MobilePanel = 'chat' | 'memory' | 'inspector';

// Settings Tab Types
export type SettingsTab = 'connection' | 'skills' | 'tools' | 'agents' | 'about';

// Skill Types (matching V2/gateway protocol)
export type SkillEntry = {
  name: string;
  description: string;
  source: 'bundled' | 'managed' | 'workspace';
  skillKey: string;
  emoji?: string;
  primaryEnv?: string; // API key env var
  disabled: boolean;
  eligible: boolean;
  missing: {
    bins: string[];
    env: string[];
    config: string[];
  };
  install?: Array<{
    id: string;
    manager: string;
    command: string;
  }>;
};

// Agent Types
export type AgentEntry = {
  id: string;
  name?: string;
  identity?: {
    name?: string;
    emoji?: string;
    avatar?: string;
  };
  isDefault?: boolean;
};

// Tool Types
export type ToolEntry = {
  name: string;
  description: string;
  category: string;
  enabled: boolean;
  requiresApproval: boolean;
};

// Sandbox Review Types
export type SandboxChangeType = 'create' | 'modify' | 'delete' | 'rename';

export type SandboxChange = {
  id: string;
  type: SandboxChangeType;
  path: string;
  originalPath?: string; // For renames
  diff?: string; // Unified diff for modifications
  content?: string; // Full content for new files
  language?: string; // For syntax highlighting
  timestamp: number;
};

export type SandboxReviewState = {
  isOpen: boolean;
  changes: SandboxChange[];
  selectedChangeId: string | null;
  sandboxId: string | null;
  description: string;
};

// Gateway instance holder (outside of Zustand for reference stability)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let sharedGatewayRef: any = null;

export const setSharedGateway = (gateway: unknown) => {
  sharedGatewayRef = gateway;
};

export const getSharedGateway = () => sharedGatewayRef;

interface ProxiState {
  // Connection
  isConnected: boolean;
  setConnected: (connected: boolean) => void;
  gatewayUrl: string;
  setGatewayUrl: (url: string) => void;
  sessionId: string | null;
  setSessionId: (id: string | null) => void;

  // Chat State
  messages: Message[];
  addMessage: (msg: Message) => void;
  updateMessage: (id: string, content: string) => void;
  clearMessages: () => void;

  // Inspector State
  logs: LogEvent[];
  addLog: (log: LogEvent) => void;
  clearLogs: () => void;
  isInspectorOpen: boolean;
  toggleInspector: () => void;

  // Avatar State
  orbState: OrbState;
  setOrbState: (state: OrbState) => void;

  // Settings State
  isSettingsOpen: boolean;
  openSettings: () => void;
  closeSettings: () => void;
  settingsTab: SettingsTab;
  setSettingsTab: (tab: SettingsTab) => void;

  // Gateway Token
  gatewayToken: string;
  setGatewayToken: (token: string) => void;

  // Skills State
  skills: SkillEntry[];
  skillsLoading: boolean;
  skillsError: string | null;
  setSkills: (skills: SkillEntry[]) => void;
  setSkillsLoading: (loading: boolean) => void;
  setSkillsError: (error: string | null) => void;
  toggleSkill: (skillKey: string) => void;

  // Agents State
  agents: AgentEntry[];
  agentsLoading: boolean;
  agentsError: string | null;
  activeAgentId: string | null;
  setAgents: (agents: AgentEntry[]) => void;
  setAgentsLoading: (loading: boolean) => void;
  setAgentsError: (error: string | null) => void;
  setActiveAgentId: (id: string | null) => void;

  // Tools State
  tools: ToolEntry[];
  toolsLoading: boolean;
  toolsError: string | null;
  setTools: (tools: ToolEntry[]) => void;
  setToolsLoading: (loading: boolean) => void;
  setToolsError: (error: string | null) => void;

  // Memory Core State
  activeMemoryTab: MemoryTab;
  setActiveMemoryTab: (tab: MemoryTab) => void;
  history: HistoryItem[];
  setHistory: (items: HistoryItem[]) => void;
  activeFiles: ActiveFile[];
  setActiveFiles: (files: ActiveFile[]) => void;
  scratchpad: string;
  setScratchpad: (content: string) => void;

  // Sandbox Review State
  sandboxReview: SandboxReviewState;
  openSandboxReview: (params: { sandboxId: string; changes: SandboxChange[]; description: string }) => void;
  closeSandboxReview: () => void;
  selectSandboxChange: (id: string | null) => void;
  approveChange: (id: string) => void;
  rejectChange: (id: string) => void;
  approveAllChanges: () => void;
  rejectAllChanges: () => void;

  // Mobile UI State
  isMobile: boolean;
  setIsMobile: (isMobile: boolean) => void;
  activeMobilePanel: MobilePanel;
  setActiveMobilePanel: (panel: MobilePanel) => void;
  isMobileSidebarOpen: boolean;
  setMobileSidebarOpen: (isOpen: boolean) => void;
}

export const useStore = create<ProxiState>((set) => ({
  // Connection
  isConnected: false,
  setConnected: (connected) => set({ isConnected: connected }),
  gatewayUrl: localStorage.getItem('proxi_gateway_url') || 'ws://localhost:18789',
  setGatewayUrl: (url) => {
    localStorage.setItem('proxi_gateway_url', url);
    set({ gatewayUrl: url });
  },
  sessionId: localStorage.getItem('proxi_session_id') || null,
  setSessionId: (id) => {
    if (id) {
      localStorage.setItem('proxi_session_id', id);
    } else {
      localStorage.removeItem('proxi_session_id');
    }
    set({ sessionId: id });
  },

  // Chat - with localStorage persistence
  messages: (() => {
    try {
      const stored = localStorage.getItem('proxi_messages');
      if (stored) {
        const parsed = JSON.parse(stored) as Message[];
        // Limit to last 100 messages on load to prevent bloat
        return parsed.slice(-100);
      }
    } catch {
      // Ignore parse errors
    }
    return [];
  })(),
  addMessage: (msg) =>
    set((state) => {
      const newMessages = [...state.messages, msg];
      // Persist to localStorage (limit to last 100 messages)
      try {
        localStorage.setItem('proxi_messages', JSON.stringify(newMessages.slice(-100)));
      } catch {
        // Ignore storage errors (quota exceeded, etc.)
      }
      return { messages: newMessages };
    }),
  updateMessage: (id, content) =>
    set((state) => {
      const newMessages = state.messages.map((m) =>
        m.id === id ? { ...m, content, isStreaming: false } : m
      );
      // Persist to localStorage
      try {
        localStorage.setItem('proxi_messages', JSON.stringify(newMessages.slice(-100)));
      } catch {
        // Ignore storage errors
      }
      return { messages: newMessages };
    }),
  clearMessages: () => {
    localStorage.removeItem('proxi_messages');
    return set({ messages: [] });
  },

  // Inspector
  logs: [],
  addLog: (log) => set((state) => ({ logs: [log, ...state.logs].slice(0, 500) })),
  clearLogs: () => set({ logs: [] }),
  isInspectorOpen: false,
  toggleInspector: () => set((state) => ({ isInspectorOpen: !state.isInspectorOpen })),

  // Avatar
  orbState: 'idle',
  setOrbState: (s) => set({ orbState: s }),

  // Settings
  isSettingsOpen: false,
  openSettings: () => set({ isSettingsOpen: true }),
  closeSettings: () => set({ isSettingsOpen: false, settingsTab: 'connection' }),
  settingsTab: 'connection',
  setSettingsTab: (tab) => set({ settingsTab: tab }),

  // Gateway Token
  gatewayToken: localStorage.getItem('proxi_gateway_token') || '',
  setGatewayToken: (token) => {
    localStorage.setItem('proxi_gateway_token', token);
    set({ gatewayToken: token });
  },

  // Skills
  skills: [],
  skillsLoading: false,
  skillsError: null,
  setSkills: (skills) => set({ skills }),
  setSkillsLoading: (loading) => set({ skillsLoading: loading }),
  setSkillsError: (error) => set({ skillsError: error }),
  toggleSkill: (skillKey) =>
    set((state) => ({
      skills: state.skills.map((s) =>
        s.skillKey === skillKey ? { ...s, disabled: !s.disabled } : s
      ),
    })),

  // Agents
  agents: [],
  agentsLoading: false,
  agentsError: null,
  activeAgentId: localStorage.getItem('proxi_active_agent') || null,
  setAgents: (agents) => set({ agents }),
  setAgentsLoading: (loading) => set({ agentsLoading: loading }),
  setAgentsError: (error) => set({ agentsError: error }),
  setActiveAgentId: (id) => {
    if (id) localStorage.setItem('proxi_active_agent', id);
    else localStorage.removeItem('proxi_active_agent');
    set({ activeAgentId: id });
  },

  // Tools
  tools: [],
  toolsLoading: false,
  toolsError: null,
  setTools: (tools) => set({ tools }),
  setToolsLoading: (loading) => set({ toolsLoading: loading }),
  setToolsError: (error) => set({ toolsError: error }),

  // Memory Core
  activeMemoryTab: 'history',
  setActiveMemoryTab: (tab) => set({ activeMemoryTab: tab }),
  history: [],
  setHistory: (items) => set({ history: items }),
  activeFiles: [],
  setActiveFiles: (files) => set({ activeFiles: files }),
  scratchpad: localStorage.getItem('proxi_scratchpad') || '',
  setScratchpad: (content) => {
    localStorage.setItem('proxi_scratchpad', content);
    set({ scratchpad: content });
  },

  // Sandbox Review
  sandboxReview: {
    isOpen: false,
    changes: [],
    selectedChangeId: null,
    sandboxId: null,
    description: '',
  },
  openSandboxReview: ({ sandboxId, changes, description }) =>
    set({
      sandboxReview: {
        isOpen: true,
        changes,
        selectedChangeId: changes[0]?.id ?? null,
        sandboxId,
        description,
      },
    }),
  closeSandboxReview: () =>
    set({
      sandboxReview: {
        isOpen: false,
        changes: [],
        selectedChangeId: null,
        sandboxId: null,
        description: '',
      },
    }),
  selectSandboxChange: (id) =>
    set((state) => ({
      sandboxReview: { ...state.sandboxReview, selectedChangeId: id },
    })),
  approveChange: (id) =>
    set((state) => ({
      sandboxReview: {
        ...state.sandboxReview,
        changes: state.sandboxReview.changes.filter((c) => c.id !== id),
        selectedChangeId:
          state.sandboxReview.selectedChangeId === id
            ? state.sandboxReview.changes.find((c) => c.id !== id)?.id ?? null
            : state.sandboxReview.selectedChangeId,
      },
    })),
  rejectChange: (id) =>
    set((state) => ({
      sandboxReview: {
        ...state.sandboxReview,
        changes: state.sandboxReview.changes.filter((c) => c.id !== id),
        selectedChangeId:
          state.sandboxReview.selectedChangeId === id
            ? state.sandboxReview.changes.find((c) => c.id !== id)?.id ?? null
            : state.sandboxReview.selectedChangeId,
      },
    })),
  approveAllChanges: () =>
    set((state) => ({
      sandboxReview: {
        ...state.sandboxReview,
        changes: [],
        selectedChangeId: null,
        isOpen: false,
      },
    })),
  rejectAllChanges: () =>
    set((state) => ({
      sandboxReview: {
        ...state.sandboxReview,
        changes: [],
        selectedChangeId: null,
        isOpen: false,
      },
    })),

  // Mobile UI
  isMobile: false,
  setIsMobile: (isMobile) => set({ isMobile }),
  activeMobilePanel: 'chat',
  setActiveMobilePanel: (panel) => set({ activeMobilePanel: panel }),
  isMobileSidebarOpen: false,
  setMobileSidebarOpen: (isOpen) => set({ isMobileSidebarOpen: isOpen }),
}));
