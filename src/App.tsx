import { useEffect, useRef, useCallback, useState, lazy, Suspense } from 'react';
import { useStore, Attachment, setSharedGateway } from './store';
import { GatewayClient } from './gateway';
import { Layout } from './components/Layout';
import { Chat } from './components/Chat';
import { Inspector } from './components/Inspector';
import { MemoryCore } from './components/MemoryCore';
import Avatar from './components/Avatar';

// Lazy load heavy components for code splitting
const SandboxReview = lazy(() => import('./components/SandboxReview').then(m => ({ default: m.SandboxReview })));
const Settings = lazy(() => import('./components/Settings').then(m => ({ default: m.Settings })));

// Loading fallback for lazy components
const LazyLoadingFallback = () => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
    <div className="flex flex-col items-center gap-3">
      <div className="w-8 h-8 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
      <p className="text-white/60 text-sm">Loading...</p>
    </div>
  </div>
);

function App() {
  const {
    orbState,
    setOrbState,
    addMessage,
    updateMessage,
    addLog,
    setConnected,
    gatewayUrl,
    sessionId,
    setSessionId,
    openSandboxReview,
    isMobile,
  } = useStore();

  const [isProcessing, setIsProcessing] = useState(false);
  const [connectionState, setConnectionState] = useState<'connecting' | 'connected' | 'reconnecting' | 'failed'>('connecting');
  const [reconnectInfo, setReconnectInfo] = useState<{ attempt: number; maxAttempts: number } | null>(null);
  const gatewayRef = useRef<GatewayClient | null>(null);
  const streamingMessageId = useRef<string | null>(null);
  const streamBuffer = useRef<string>('');

  // Initialize gateway connection
  useEffect(() => {
    const gateway = new GatewayClient({
      url: gatewayUrl,
      maxReconnectAttempts: 10,
      onConnecting: () => {
        setConnectionState('connecting');
      },
      onHello: (hello) => {
        setConnected(true);
        setConnectionState('connected');
        setReconnectInfo(null);
        addLog({
          id: crypto.randomUUID(),
          source: 'gateway',
          event: 'connected',
          payload: { protocol: hello.protocol, features: hello.features },
          timestamp: Date.now(),
        });

        // Create or resume session
        if (sessionId) {
          // Try to verify/resume existing session
          gateway.getSessionHistory(sessionId).then(() => {
            addLog({
              id: crypto.randomUUID(),
              source: 'gateway',
              event: 'session.resumed',
              payload: { sessionId },
              timestamp: Date.now(),
            });
          }).catch(() => {
            // Session doesn't exist anymore, create new one
            addLog({
              id: crypto.randomUUID(),
              source: 'gateway',
              event: 'session.expired',
              payload: { oldSessionId: sessionId },
              timestamp: Date.now(),
            });
            gateway.createSession().then(({ sessionId: sid }) => {
              setSessionId(sid);
              addLog({
                id: crypto.randomUUID(),
                source: 'gateway',
                event: 'session.created',
                payload: { sessionId: sid },
                timestamp: Date.now(),
              });
            });
          });
        } else {
          gateway.createSession().then(({ sessionId: sid }) => {
            setSessionId(sid);
            addLog({
              id: crypto.randomUUID(),
              source: 'gateway',
              event: 'session.created',
              payload: { sessionId: sid },
              timestamp: Date.now(),
            });
          });
        }
      },
      onClose: ({ code, reason }) => {
        setConnected(false);
        addLog({
          id: crypto.randomUUID(),
          source: 'gateway',
          event: 'disconnected',
          payload: { code, reason },
          timestamp: Date.now(),
        });
      },
      onReconnecting: (attempt, maxAttempts) => {
        setConnectionState('reconnecting');
        setReconnectInfo({ attempt, maxAttempts });
        addLog({
          id: crypto.randomUUID(),
          source: 'gateway',
          event: 'reconnecting',
          payload: { attempt, maxAttempts },
          timestamp: Date.now(),
        });
      },
      onMaxReconnectReached: () => {
        setConnectionState('failed');
        setReconnectInfo(null);
        addLog({
          id: crypto.randomUUID(),
          source: 'gateway',
          event: 'max_reconnect_reached',
          payload: { message: 'Maximum reconnection attempts reached' },
          timestamp: Date.now(),
        });
      },
      onEvent: (evt) => {
        addLog({
          id: crypto.randomUUID(),
          source: 'gateway',
          event: evt.event,
          payload: evt.payload,
          timestamp: Date.now(),
        });

        // Handle response completion
        if (evt.event === 'session.message.complete') {
          const payload = evt.payload as { content?: string } | undefined;
          if (streamingMessageId.current && payload?.content) {
            updateMessage(streamingMessageId.current, payload.content);
          }
          streamingMessageId.current = null;
          streamBuffer.current = '';
          setOrbState('idle');
          setIsProcessing(false);
        }

        // Handle sandbox review request
        if (evt.event === 'sandbox.review') {
          const payload = evt.payload as {
            sandboxId?: string;
            description?: string;
            changes?: Array<{
              id: string;
              type: 'create' | 'modify' | 'delete' | 'rename';
              path: string;
              originalPath?: string;
              diff?: string;
              content?: string;
              language?: string;
            }>;
          } | undefined;

          if (payload?.sandboxId && payload?.changes) {
            openSandboxReview({
              sandboxId: payload.sandboxId,
              description: payload.description || 'Proxi made changes that need your review',
              changes: payload.changes.map((c) => ({
                ...c,
                timestamp: Date.now(),
              })),
            });
          }
        }
      },
      onStreamChunk: (_sid, chunk) => {
        // Append to streaming message
        if (streamingMessageId.current) {
          streamBuffer.current += chunk;
          updateMessage(streamingMessageId.current, streamBuffer.current);
          setOrbState('speaking');
        }
      },
    });

    gatewayRef.current = gateway;
    setSharedGateway(gateway);
    gateway.start();

    return () => {
      gateway.stop();
      setSharedGateway(null);
    };
  }, [gatewayUrl]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSendMessage = useCallback(
    async (content: string, attachments?: Attachment[]) => {
      if (!gatewayRef.current || !sessionId || isProcessing) return;

      setIsProcessing(true);
      setOrbState('thinking');

      // Add user message with attachments
      const userMsgId = crypto.randomUUID();
      addMessage({
        id: userMsgId,
        role: 'user',
        content,
        timestamp: Date.now(),
        attachments,
      });

      // Add placeholder for assistant response
      const assistantMsgId = crypto.randomUUID();
      streamingMessageId.current = assistantMsgId;
      streamBuffer.current = '';
      addMessage({
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        timestamp: Date.now(),
        isStreaming: true,
      });

      try {
        // Convert attachments to gateway format
        const gatewayAttachments = attachments?.map((a) => ({
          path: a.path,
          name: a.name,
          mimeType: a.mimeType,
        }));

        await gatewayRef.current.sendMessage(sessionId, content, gatewayAttachments);
        addLog({
          id: crypto.randomUUID(),
          source: 'gateway',
          event: 'message.sent',
          payload: { sessionId, message: content, attachmentCount: attachments?.length || 0 },
          timestamp: Date.now(),
        });
      } catch (err) {
        updateMessage(assistantMsgId, `Error: ${err instanceof Error ? err.message : 'Failed to send message'}`);
        setOrbState('idle');
        setIsProcessing(false);
        streamingMessageId.current = null;
      }
    },
    [sessionId, isProcessing, addMessage, updateMessage, addLog, setOrbState]
  );

  // Handle retry connection
  const handleRetryConnection = useCallback(() => {
    if (gatewayRef.current) {
      setConnectionState('connecting');
      gatewayRef.current.retry();
    }
  }, []);

  // Get connection status text and color
  const getConnectionStatus = () => {
    switch (connectionState) {
      case 'connected':
        return { text: 'Connected', color: 'text-green-400' };
      case 'connecting':
        return { text: 'Connecting...', color: 'text-yellow-400' };
      case 'reconnecting':
        return {
          text: reconnectInfo
            ? `Reconnecting (${reconnectInfo.attempt}/${reconnectInfo.maxAttempts})...`
            : 'Reconnecting...',
          color: 'text-yellow-400',
        };
      case 'failed':
        return { text: 'Connection failed', color: 'text-red-400' };
      default:
        return { text: 'Unknown', color: 'text-white/50' };
    }
  };

  const connectionStatus = getConnectionStatus();

  return (
    <>
      <Layout
        header={
          <div className="flex items-center gap-2 non-draggable">
            <Avatar state={orbState} size={isMobile ? 28 : 36} />
            <div>
              <h1 className={isMobile ? 'text-xs font-semibold text-white' : 'text-sm font-semibold text-white'}>
                Proxi
              </h1>
              <p className="text-[10px]">
                <span className={connectionStatus.color}>{connectionStatus.text}</span>
                {!isMobile && sessionId && connectionState === 'connected' && (
                  <span className="text-white/50"> • Session: {sessionId.slice(0, 8)}...</span>
                )}
              </p>
              {connectionState === 'failed' && (
                <button
                  onClick={handleRetryConnection}
                  className="text-[10px] text-blue-400 hover:text-blue-300 underline mt-0.5"
                >
                  Retry connection
                </button>
              )}
            </div>
          </div>
        }
        sidebar={<MemoryCore />}
        chat={<Chat onSendMessage={handleSendMessage} isProcessing={isProcessing} />}
        inspector={<Inspector />}
      />
      <Suspense fallback={<LazyLoadingFallback />}>
        <SandboxReview />
        <Settings />
      </Suspense>
    </>
  );
}

export default App;
