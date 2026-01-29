import React, { useState, useEffect, useCallback } from 'react';
import { useStore, SettingsTab, SkillEntry, AgentEntry, ToolEntry, getSharedGateway } from '../store';
import { GatewayClient } from '../gateway';
import {
  X,
  Server,
  Trash2,
  Info,
  Wifi,
  WifiOff,
  RefreshCw,
  Zap,
  Bot,
  Wrench,
  Search,
  Check,
  AlertCircle,
  Download,
  Key,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle,
  XCircle,
} from 'lucide-react';
import clsx from 'clsx';

// Skill message type for success/error feedback
type SkillMessage = {
  kind: 'success' | 'error';
  message: string;
};
type SkillMessageMap = Record<string, SkillMessage>;

// Tab configuration
const TABS: { id: SettingsTab; label: string; icon: typeof Server }[] = [
  { id: 'connection', label: 'Connection', icon: Server },
  { id: 'skills', label: 'Skills', icon: Zap },
  { id: 'tools', label: 'Tools', icon: Wrench },
  { id: 'agents', label: 'Agents', icon: Bot },
  { id: 'about', label: 'About', icon: Info },
];

export const Settings: React.FC = () => {
  const {
    isSettingsOpen,
    closeSettings,
    gatewayUrl,
    setGatewayUrl,
    gatewayToken,
    setGatewayToken,
    clearMessages,
    clearLogs,
    sessionId,
    setSessionId,
    isMobile,
    isConnected,
    messages,
    logs,
    settingsTab,
    setSettingsTab,
    skills,
    skillsLoading,
    skillsError,
    setSkills,
    setSkillsLoading,
    setSkillsError,
    agents,
    agentsLoading,
    agentsError,
    setAgents,
    setAgentsLoading,
    setAgentsError,
    activeAgentId,
    setActiveAgentId,
    tools,
    toolsLoading,
    toolsError,
    setTools,
    setToolsLoading,
    setToolsError,
  } = useStore();

  const [localGatewayUrl, setLocalGatewayUrl] = useState(gatewayUrl);
  const [localGatewayToken, setLocalGatewayToken] = useState(gatewayToken);
  const [showToken, setShowToken] = useState(false);
  const [showConfirmClear, setShowConfirmClear] = useState(false);
  const [skillFilter, setSkillFilter] = useState('');
  const [toolFilter, setToolFilter] = useState('');
  const [skillMessages, setSkillMessages] = useState<SkillMessageMap>({});
  const [busySkillKey, setBusySkillKey] = useState<string | null>(null);
  const [skillApiEdits, setSkillApiEdits] = useState<Record<string, string>>({});

  // Use shared gateway from App instead of creating a new one
  const getGateway = useCallback((): GatewayClient | null => {
    return getSharedGateway() as GatewayClient | null;
  }, []);

  // Load data when settings opens and gateway is connected
  useEffect(() => {
    if (!isSettingsOpen || !isConnected) return;

    const gateway = getGateway();
    if (gateway) {
      loadSkillsData(gateway);
      loadAgentsData(gateway);
      loadToolsData(gateway);
    }
  }, [isSettingsOpen, isConnected]); // eslint-disable-line react-hooks/exhaustive-deps

  // Data loading functions
  const loadSkillsData = useCallback(async (gateway: GatewayClient) => {
    setSkillsLoading(true);
    setSkillsError(null);
    try {
      const result = await gateway.getSkillsStatus();
      // Cast the source type explicitly
      const skills = result.skills.map((s) => ({
        ...s,
        source: s.source as 'bundled' | 'managed' | 'workspace',
      }));
      setSkills(skills);
    } catch (err) {
      setSkillsError(err instanceof Error ? err.message : 'Failed to load skills');
    } finally {
      setSkillsLoading(false);
    }
  }, [setSkills, setSkillsLoading, setSkillsError]);

  const loadAgentsData = useCallback(async (gateway: GatewayClient) => {
    setAgentsLoading(true);
    setAgentsError(null);
    try {
      const result = await gateway.getAgentsList();
      const agentsWithDefault = result.agents.map((a) => ({
        ...a,
        isDefault: a.id === result.defaultId,
      }));
      setAgents(agentsWithDefault);
      // Set active agent if not set
      if (!useStore.getState().activeAgentId && result.defaultId) {
        setActiveAgentId(result.defaultId);
      }
    } catch (err) {
      setAgentsError(err instanceof Error ? err.message : 'Failed to load agents');
    } finally {
      setAgentsLoading(false);
    }
  }, [setAgents, setAgentsLoading, setAgentsError, setActiveAgentId]);

  const loadToolsData = useCallback(async (gateway: GatewayClient) => {
    setToolsLoading(true);
    setToolsError(null);
    try {
      const result = await gateway.getToolsList();
      setTools(result.tools);
    } catch (err) {
      setToolsError(err instanceof Error ? err.message : 'Failed to load tools');
    } finally {
      setToolsLoading(false);
    }
  }, [setTools, setToolsLoading, setToolsError]);

  // Skill operations
  const handleToggleSkill = useCallback(async (skillKey: string, currentlyDisabled: boolean) => {
    const gateway = getGateway();
    if (!gateway || busySkillKey) return;
    setBusySkillKey(skillKey);
    try {
      await gateway.updateSkillEnabled(skillKey, currentlyDisabled); // enable if disabled
      // Reload skills to get updated state
      await loadSkillsData(gateway);
      setSkillMessages((prev) => ({
        ...prev,
        [skillKey]: { kind: 'success', message: currentlyDisabled ? 'Enabled' : 'Disabled' },
      }));
    } catch (err) {
      setSkillMessages((prev) => ({
        ...prev,
        [skillKey]: { kind: 'error', message: err instanceof Error ? err.message : 'Failed' },
      }));
    } finally {
      setBusySkillKey(null);
    }
  }, [busySkillKey, loadSkillsData, getGateway]);

  const handleSaveApiKey = useCallback(async (skillKey: string, envName: string) => {
    const gateway = getGateway();
    if (!gateway || busySkillKey) return;
    const value = skillApiEdits[skillKey] || '';
    if (!value.trim()) return;

    setBusySkillKey(skillKey);
    try {
      await gateway.saveSkillApiKey(skillKey, envName, value);
      await loadSkillsData(gateway);
      setSkillMessages((prev) => ({
        ...prev,
        [skillKey]: { kind: 'success', message: 'API key saved' },
      }));
      // Clear the edit field after successful save
      setSkillApiEdits((prev) => ({ ...prev, [skillKey]: '' }));
    } catch (err) {
      setSkillMessages((prev) => ({
        ...prev,
        [skillKey]: { kind: 'error', message: err instanceof Error ? err.message : 'Failed to save' },
      }));
    } finally {
      setBusySkillKey(null);
    }
  }, [busySkillKey, skillApiEdits, loadSkillsData, getGateway]);

  const handleInstallSkill = useCallback(async (skillKey: string, installId: string) => {
    const gateway = getGateway();
    if (!gateway || busySkillKey) return;
    setBusySkillKey(skillKey);
    try {
      const result = await gateway.installSkill(skillKey, installId);
      await loadSkillsData(gateway);
      setSkillMessages((prev) => ({
        ...prev,
        [skillKey]: { kind: 'success', message: result.output || 'Installed successfully' },
      }));
    } catch (err) {
      setSkillMessages((prev) => ({
        ...prev,
        [skillKey]: { kind: 'error', message: err instanceof Error ? err.message : 'Install failed' },
      }));
    } finally {
      setBusySkillKey(null);
    }
  }, [busySkillKey, loadSkillsData, getGateway]);

  // Tool operations
  const handleToggleTool = useCallback(async (toolName: string, currentlyEnabled: boolean) => {
    const gateway = getGateway();
    if (!gateway) return;
    try {
      await gateway.updateToolEnabled(toolName, !currentlyEnabled);
      await loadToolsData(gateway);
    } catch (err) {
      setToolsError(err instanceof Error ? err.message : 'Failed to toggle tool');
    }
  }, [loadToolsData, setToolsError, getGateway]);

  // Refresh handlers
  const handleRefreshSkills = useCallback(() => {
    const gateway = getGateway();
    if (gateway) {
      setSkillMessages({});
      loadSkillsData(gateway);
    }
  }, [loadSkillsData, getGateway]);

  const handleRefreshTools = useCallback(() => {
    const gateway = getGateway();
    if (gateway) {
      loadToolsData(gateway);
    }
  }, [loadToolsData, getGateway]);

  const handleRefreshAgents = useCallback(() => {
    const gateway = getGateway();
    if (gateway) {
      loadAgentsData(gateway);
    }
  }, [loadAgentsData, getGateway]);

  // Sync local state when props change
  useEffect(() => {
    setLocalGatewayUrl(gatewayUrl);
    setLocalGatewayToken(gatewayToken);
  }, [gatewayUrl, gatewayToken]);

  if (!isSettingsOpen) return null;

  const handleSaveConnection = () => {
    setGatewayUrl(localGatewayUrl);
    setGatewayToken(localGatewayToken);
  };

  const handleClearAll = () => {
    clearMessages();
    clearLogs();
    setSessionId(null);
    setShowConfirmClear(false);
  };

  const handleClose = () => {
    setLocalGatewayUrl(gatewayUrl);
    setLocalGatewayToken(gatewayToken);
    closeSettings();
  };

  const hasConnectionChanges =
    localGatewayUrl !== gatewayUrl || localGatewayToken !== gatewayToken;

  // Filter skills
  const filteredSkills = skills.filter(
    (s) =>
      s.name.toLowerCase().includes(skillFilter.toLowerCase()) ||
      s.description.toLowerCase().includes(skillFilter.toLowerCase())
  );

  // Filter tools
  const filteredTools = tools.filter(
    (t) =>
      t.name.toLowerCase().includes(toolFilter.toLowerCase()) ||
      t.description.toLowerCase().includes(toolFilter.toLowerCase())
  );

  // Render tab content
  const renderTabContent = () => {
    switch (settingsTab) {
      case 'connection':
        return (
          <ConnectionTab
            isConnected={isConnected}
            sessionId={sessionId}
            localGatewayUrl={localGatewayUrl}
            setLocalGatewayUrl={setLocalGatewayUrl}
            localGatewayToken={localGatewayToken}
            setLocalGatewayToken={setLocalGatewayToken}
            showToken={showToken}
            setShowToken={setShowToken}
            hasChanges={hasConnectionChanges}
            onSave={handleSaveConnection}
            messages={messages}
            logs={logs}
            showConfirmClear={showConfirmClear}
            setShowConfirmClear={setShowConfirmClear}
            onClearAll={handleClearAll}
            isMobile={isMobile}
          />
        );
      case 'skills':
        return (
          <SkillsTab
            skills={filteredSkills}
            loading={skillsLoading}
            error={skillsError}
            filter={skillFilter}
            setFilter={setSkillFilter}
            totalCount={skills.length}
            isMobile={isMobile}
            onRefresh={handleRefreshSkills}
            onToggle={handleToggleSkill}
            onSaveApiKey={handleSaveApiKey}
            onInstall={handleInstallSkill}
            messages={skillMessages}
            busyKey={busySkillKey}
            apiEdits={skillApiEdits}
            setApiEdit={(key, value) => setSkillApiEdits((prev) => ({ ...prev, [key]: value }))}
          />
        );
      case 'tools':
        return (
          <ToolsTab
            tools={filteredTools}
            loading={toolsLoading}
            error={toolsError}
            filter={toolFilter}
            setFilter={setToolFilter}
            totalCount={tools.length}
            isMobile={isMobile}
            onRefresh={handleRefreshTools}
            onToggle={handleToggleTool}
          />
        );
      case 'agents':
        return (
          <AgentsTab
            agents={agents}
            loading={agentsLoading}
            error={agentsError}
            activeAgentId={activeAgentId}
            setActiveAgentId={setActiveAgentId}
            isMobile={isMobile}
            onRefresh={handleRefreshAgents}
          />
        );
      case 'about':
        return <AboutTab isMobile={isMobile} />;
      default:
        return null;
    }
  };

  // Mobile Layout - Full screen with tab bar
  if (isMobile) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-[#1e1e1e]">
        {/* Header */}
        <div className="h-12 px-3 flex items-center justify-between border-b border-white/10 bg-[#252526]/90 shrink-0 safe-area-top">
          <h2 className="text-base font-semibold text-white">Settings</h2>
          <button
            onClick={handleClose}
            className="p-2 rounded-lg hover:bg-white/10 transition text-white/60"
          >
            <X size={20} />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="flex border-b border-white/10 bg-[#252526]/60 overflow-x-auto shrink-0">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = settingsTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setSettingsTab(tab.id)}
                className={clsx(
                  'flex-1 min-w-[80px] flex flex-col items-center gap-1 py-3 px-2 transition-colors',
                  isActive
                    ? 'text-blue-400 border-b-2 border-blue-400'
                    : 'text-white/50'
                )}
              >
                <Icon size={18} />
                <span className="text-[10px] font-medium">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">{renderTabContent()}</div>
      </div>
    );
  }

  // Desktop Layout - Modal with sidebar tabs
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-2xl h-[600px] bg-[#1e1e1e] rounded-xl border border-white/10 shadow-2xl overflow-hidden flex">
        {/* Sidebar */}
        <div className="w-48 bg-[#252526]/80 border-r border-white/10 flex flex-col shrink-0">
          <div className="h-12 px-4 flex items-center border-b border-white/10">
            <h2 className="text-sm font-semibold text-white">Settings</h2>
          </div>
          <nav className="flex-1 p-2 space-y-1">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = settingsTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setSettingsTab(tab.id)}
                  className={clsx(
                    'w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors',
                    isActive
                      ? 'bg-blue-500/20 text-blue-400'
                      : 'text-white/60 hover:bg-white/5 hover:text-white'
                  )}
                >
                  <Icon size={16} />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col">
          {/* Header */}
          <div className="h-12 px-4 flex items-center justify-between border-b border-white/10">
            <h3 className="text-sm font-medium text-white/80">
              {TABS.find((t) => t.id === settingsTab)?.label}
            </h3>
            <button
              onClick={handleClose}
              className="p-1.5 rounded hover:bg-white/10 transition text-white/60 hover:text-white"
            >
              <X size={16} />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto">{renderTabContent()}</div>
        </div>
      </div>
    </div>
  );
};

// Connection Tab
const ConnectionTab: React.FC<{
  isConnected: boolean;
  sessionId: string | null;
  localGatewayUrl: string;
  setLocalGatewayUrl: (url: string) => void;
  localGatewayToken: string;
  setLocalGatewayToken: (token: string) => void;
  showToken: boolean;
  setShowToken: (show: boolean) => void;
  hasChanges: boolean;
  onSave: () => void;
  messages: unknown[];
  logs: unknown[];
  showConfirmClear: boolean;
  setShowConfirmClear: (show: boolean) => void;
  onClearAll: () => void;
  isMobile: boolean;
}> = ({
  isConnected,
  sessionId,
  localGatewayUrl,
  setLocalGatewayUrl,
  localGatewayToken,
  setLocalGatewayToken,
  showToken,
  setShowToken,
  hasChanges,
  onSave,
  messages,
  logs,
  showConfirmClear,
  setShowConfirmClear,
  onClearAll,
  isMobile,
}) => {
  return (
    <div className={clsx('space-y-6', isMobile ? 'p-4' : 'p-5')}>
      {/* Status */}
      <div
        className={clsx(
          'flex items-center gap-3 p-3 rounded-lg',
          isConnected
            ? 'bg-green-500/10 border border-green-500/20'
            : 'bg-orange-500/10 border border-orange-500/20'
        )}
      >
        {isConnected ? (
          <Wifi size={20} className="text-green-400" />
        ) : (
          <WifiOff size={20} className="text-orange-400 animate-pulse" />
        )}
        <div className="flex-1">
          <p
            className={clsx(
              'text-sm font-medium',
              isConnected ? 'text-green-400' : 'text-orange-400'
            )}
          >
            {isConnected ? 'Connected' : 'Connecting...'}
          </p>
          {sessionId && (
            <p className="text-xs text-white/40 mt-0.5 font-mono">
              Session: {sessionId.slice(0, 16)}...
            </p>
          )}
        </div>
      </div>

      {/* Gateway URL */}
      <div>
        <label className="text-xs text-white/50 block mb-1.5">Gateway URL</label>
        <input
          type="text"
          value={localGatewayUrl}
          onChange={(e) => setLocalGatewayUrl(e.target.value)}
          className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white placeholder-white/40 focus:outline-none focus:border-blue-500/50 font-mono"
          placeholder="ws://localhost:18789"
        />
      </div>

      {/* Gateway Token */}
      <div>
        <label className="text-xs text-white/50 block mb-1.5">
          Gateway Token (optional)
        </label>
        <div className="relative">
          <input
            type={showToken ? 'text' : 'password'}
            value={localGatewayToken}
            onChange={(e) => setLocalGatewayToken(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2.5 pr-10 text-sm text-white placeholder-white/40 focus:outline-none focus:border-blue-500/50 font-mono"
            placeholder="Enter gateway token..."
          />
          <button
            type="button"
            onClick={() => setShowToken(!showToken)}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-white/40 hover:text-white/60"
          >
            {showToken ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
        <p className="text-xs text-white/30 mt-1.5">
          Run <code className="bg-white/5 px-1 rounded">moltbot doctor --generate-gateway-token</code> to get a token
        </p>
      </div>

      {/* Save Button */}
      {hasChanges && (
        <button
          onClick={onSave}
          className="w-full py-2.5 rounded-lg bg-blue-500 text-white text-sm font-medium transition hover:bg-blue-600 flex items-center justify-center gap-2"
        >
          <RefreshCw size={16} />
          Save & Reconnect
        </button>
      )}

      {/* Divider */}
      <div className="border-t border-white/10" />

      {/* Data Stats */}
      <div>
        <h4 className="text-xs text-white/50 uppercase tracking-wider mb-3">Data</h4>
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="bg-white/5 rounded-lg p-3 text-center">
            <p className="text-lg font-semibold text-white">{messages.length}</p>
            <p className="text-xs text-white/50">Messages</p>
          </div>
          <div className="bg-white/5 rounded-lg p-3 text-center">
            <p className="text-lg font-semibold text-white">{logs.length}</p>
            <p className="text-xs text-white/50">Log entries</p>
          </div>
        </div>

        {!showConfirmClear ? (
          <button
            onClick={() => setShowConfirmClear(true)}
            className="w-full py-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm font-medium transition hover:bg-red-500/20 flex items-center justify-center gap-2"
          >
            <Trash2 size={16} />
            Clear All Data
          </button>
        ) : (
          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30">
            <p className="text-xs text-white/60 mb-3 text-center">
              This will clear all messages, logs, and reset the session.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setShowConfirmClear(false)}
                className="flex-1 py-2 rounded-lg bg-white/5 text-white/70 text-sm font-medium transition hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                onClick={onClearAll}
                className="flex-1 py-2 rounded-lg bg-red-500 text-white text-sm font-medium transition hover:bg-red-600"
              >
                Confirm
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Skills Tab
const SkillsTab: React.FC<{
  skills: SkillEntry[];
  loading: boolean;
  error: string | null;
  filter: string;
  setFilter: (f: string) => void;
  totalCount: number;
  isMobile: boolean;
  onRefresh: () => void;
  onToggle: (skillKey: string, currentlyDisabled: boolean) => void;
  onSaveApiKey: (skillKey: string, envName: string) => void;
  onInstall: (skillKey: string, installId: string) => void;
  messages: SkillMessageMap;
  busyKey: string | null;
  apiEdits: Record<string, string>;
  setApiEdit: (key: string, value: string) => void;
}> = ({
  skills,
  loading,
  error,
  filter,
  setFilter,
  totalCount,
  isMobile,
  onRefresh,
  onToggle,
  onSaveApiKey,
  onInstall,
  messages,
  busyKey,
  apiEdits,
  setApiEdit,
}) => {
  return (
    <div className={clsx(isMobile ? 'p-4' : 'p-5')}>
      {/* Header with refresh */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h4 className="text-sm font-medium text-white">MCP Skills</h4>
          <p className="text-xs text-white/40">Bundled, managed, and workspace skills</p>
        </div>
        <button
          onClick={onRefresh}
          disabled={loading}
          className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition text-white/60 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
        <input
          type="text"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Search skills..."
          className="w-full bg-white/5 border border-white/10 rounded-lg pl-9 pr-16 py-2 text-sm text-white placeholder-white/40 focus:outline-none focus:border-blue-500/50"
        />
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-white/40">
          {skills.length}/{totalCount}
        </span>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 mb-4 flex items-center gap-2">
          <AlertCircle size={16} className="text-red-400 shrink-0" />
          <p className="text-sm text-red-400">{error}</p>
        </div>
      )}

      {/* Loading state */}
      {loading && skills.length === 0 ? (
        <div className="flex items-center justify-center h-48">
          <Loader2 size={24} className="animate-spin text-blue-400" />
        </div>
      ) : skills.length === 0 ? (
        <div className="text-center py-8 text-white/40">
          <Zap size={32} className="mx-auto mb-2 opacity-50" />
          <p className="text-sm">No skills found</p>
          <p className="text-xs mt-1">Skills will appear when gateway is connected</p>
        </div>
      ) : (
        <div className="space-y-2">
          {skills.map((skill) => (
            <SkillCard
              key={skill.skillKey}
              skill={skill}
              onToggle={() => onToggle(skill.skillKey, skill.disabled)}
              onSaveApiKey={() => skill.primaryEnv && onSaveApiKey(skill.skillKey, skill.primaryEnv)}
              onInstall={(installId) => onInstall(skill.skillKey, installId)}
              message={messages[skill.skillKey]}
              isBusy={busyKey === skill.skillKey}
              apiValue={apiEdits[skill.skillKey] || ''}
              onApiChange={(value) => setApiEdit(skill.skillKey, value)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

// Skill Card
const SkillCard: React.FC<{
  skill: SkillEntry;
  onToggle: () => void;
  onSaveApiKey: () => void;
  onInstall: (installId: string) => void;
  message?: SkillMessage;
  isBusy: boolean;
  apiValue: string;
  onApiChange: (value: string) => void;
}> = ({ skill, onToggle, onSaveApiKey, onInstall, message, isBusy, apiValue, onApiChange }) => {
  const [showApiKey, setShowApiKey] = useState(false);

  const hasMissing =
    skill.missing.bins.length > 0 ||
    skill.missing.env.length > 0 ||
    skill.missing.config.length > 0;

  return (
    <div
      className={clsx(
        'bg-white/5 border border-white/10 rounded-lg overflow-hidden',
        skill.disabled && 'opacity-60'
      )}
    >
      <div className="p-3 flex items-start gap-3">
        {/* Emoji/Icon */}
        <div className="text-2xl shrink-0">{skill.emoji || '🔧'}</div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h4 className="text-sm font-medium text-white truncate">{skill.name}</h4>
            <span
              className={clsx(
                'text-[10px] px-1.5 py-0.5 rounded-full',
                skill.source === 'bundled'
                  ? 'bg-blue-500/20 text-blue-400'
                  : skill.source === 'managed'
                    ? 'bg-purple-500/20 text-purple-400'
                    : 'bg-green-500/20 text-green-400'
              )}
            >
              {skill.source}
            </span>
            {!skill.eligible && (
              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-orange-500/20 text-orange-400">
                blocked
              </span>
            )}
          </div>
          <p className="text-xs text-white/50 mt-0.5 line-clamp-2">{skill.description}</p>

          {/* Missing deps */}
          {hasMissing && (
            <div className="mt-2 flex flex-wrap gap-1">
              {skill.missing.bins.map((bin) => (
                <span
                  key={bin}
                  className="text-[10px] px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-400"
                >
                  needs: {bin}
                </span>
              ))}
              {skill.missing.env.map((env) => (
                <span
                  key={env}
                  className="text-[10px] px-1.5 py-0.5 rounded bg-yellow-500/20 text-yellow-400"
                >
                  {env}
                </span>
              ))}
              {skill.missing.config.map((cfg) => (
                <span
                  key={cfg}
                  className="text-[10px] px-1.5 py-0.5 rounded bg-red-500/20 text-red-400"
                >
                  config: {cfg}
                </span>
              ))}
            </div>
          )}

          {/* Success/Error message */}
          {message && (
            <div
              className={clsx(
                'mt-2 flex items-center gap-1.5 text-xs',
                message.kind === 'success' ? 'text-green-400' : 'text-red-400'
              )}
            >
              {message.kind === 'success' ? <CheckCircle size={12} /> : <XCircle size={12} />}
              {message.message}
            </div>
          )}
        </div>

        {/* Toggle */}
        <button
          onClick={onToggle}
          disabled={isBusy}
          className={clsx(
            'shrink-0 w-10 h-6 rounded-full transition-colors',
            skill.disabled ? 'bg-white/10' : 'bg-green-500',
            isBusy && 'opacity-50'
          )}
        >
          {isBusy ? (
            <Loader2 size={14} className="animate-spin mx-auto text-white" />
          ) : (
            <div
              className={clsx(
                'w-4 h-4 rounded-full bg-white transition-transform mx-1',
                skill.disabled ? 'translate-x-0' : 'translate-x-4'
              )}
            />
          )}
        </button>
      </div>

      {/* API Key Section */}
      {skill.primaryEnv && (
        <div className="px-3 pb-3 pt-0">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Key size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-white/40" />
              <input
                type={showApiKey ? 'text' : 'password'}
                value={apiValue}
                onChange={(e) => onApiChange(e.target.value)}
                placeholder={`${skill.primaryEnv}...`}
                className="w-full bg-white/5 border border-white/10 rounded pl-8 pr-8 py-1.5 text-xs text-white placeholder-white/30 focus:outline-none focus:border-blue-500/50 font-mono"
              />
              <button
                onClick={() => setShowApiKey(!showApiKey)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-white/40"
              >
                {showApiKey ? <EyeOff size={12} /> : <Eye size={12} />}
              </button>
            </div>
            <button
              onClick={onSaveApiKey}
              disabled={isBusy || !apiValue.trim()}
              className="px-2.5 py-1.5 rounded bg-blue-500/20 text-blue-400 text-xs font-medium hover:bg-blue-500/30 transition disabled:opacity-50"
            >
              {isBusy ? <Loader2 size={12} className="animate-spin" /> : 'Save'}
            </button>
          </div>
        </div>
      )}

      {/* Install options */}
      {skill.install && skill.install.length > 0 && hasMissing && (
        <div className="px-3 pb-3 flex gap-2 flex-wrap">
          {skill.install.map((inst) => (
            <button
              key={inst.id}
              onClick={() => onInstall(inst.id)}
              disabled={isBusy}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-purple-500/20 text-purple-400 text-xs font-medium hover:bg-purple-500/30 transition disabled:opacity-50"
            >
              {isBusy ? <Loader2 size={12} className="animate-spin" /> : <Download size={12} />}
              Install via {inst.manager}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// Tools Tab
const ToolsTab: React.FC<{
  tools: ToolEntry[];
  loading: boolean;
  error: string | null;
  filter: string;
  setFilter: (f: string) => void;
  totalCount: number;
  isMobile: boolean;
  onRefresh: () => void;
  onToggle: (toolName: string, currentlyEnabled: boolean) => void;
}> = ({ tools, loading, error, filter, setFilter, totalCount, isMobile, onRefresh, onToggle }) => {
  // Group tools by category
  const groupedTools = tools.reduce(
    (acc, tool) => {
      const cat = tool.category || 'Other';
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(tool);
      return acc;
    },
    {} as Record<string, ToolEntry[]>
  );

  return (
    <div className={clsx(isMobile ? 'p-4' : 'p-5')}>
      {/* Header with refresh */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h4 className="text-sm font-medium text-white">Available Tools</h4>
          <p className="text-xs text-white/40">Tools provided by skills and the system</p>
        </div>
        <button
          onClick={onRefresh}
          disabled={loading}
          className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition text-white/60 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
        <input
          type="text"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Search tools..."
          className="w-full bg-white/5 border border-white/10 rounded-lg pl-9 pr-16 py-2 text-sm text-white placeholder-white/40 focus:outline-none focus:border-blue-500/50"
        />
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-white/40">
          {tools.length}/{totalCount}
        </span>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 mb-4 flex items-center gap-2">
          <AlertCircle size={16} className="text-red-400 shrink-0" />
          <p className="text-sm text-red-400">{error}</p>
        </div>
      )}

      {/* Loading state */}
      {loading && tools.length === 0 ? (
        <div className="flex items-center justify-center h-48">
          <Loader2 size={24} className="animate-spin text-blue-400" />
        </div>
      ) : Object.keys(groupedTools).length === 0 ? (
        <div className="text-center py-8 text-white/40">
          <Wrench size={32} className="mx-auto mb-2 opacity-50" />
          <p className="text-sm">No tools found</p>
          <p className="text-xs mt-1">Tools will appear when gateway is connected</p>
        </div>
      ) : (
        <div className="space-y-4">
          {Object.entries(groupedTools).map(([category, categoryTools]) => (
            <div key={category}>
              <h4 className="text-xs text-white/50 uppercase tracking-wider mb-2">{category}</h4>
              <div className="space-y-1">
                {categoryTools.map((tool) => (
                  <div
                    key={tool.name}
                    className="flex items-center gap-3 p-2.5 bg-white/5 border border-white/10 rounded-lg"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white truncate">{tool.name}</p>
                      <p className="text-xs text-white/40 truncate">{tool.description}</p>
                    </div>
                    {tool.requiresApproval && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-yellow-500/20 text-yellow-400 shrink-0">
                        Approval
                      </span>
                    )}
                    {/* Toggle switch */}
                    <button
                      onClick={() => onToggle(tool.name, tool.enabled)}
                      className={clsx(
                        'shrink-0 w-9 h-5 rounded-full transition-colors',
                        tool.enabled ? 'bg-green-500' : 'bg-white/10'
                      )}
                    >
                      <div
                        className={clsx(
                          'w-3.5 h-3.5 rounded-full bg-white transition-transform mx-0.5',
                          tool.enabled ? 'translate-x-4' : 'translate-x-0'
                        )}
                      />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// Agents Tab
const AgentsTab: React.FC<{
  agents: AgentEntry[];
  loading: boolean;
  error: string | null;
  activeAgentId: string | null;
  setActiveAgentId: (id: string | null) => void;
  isMobile: boolean;
  onRefresh: () => void;
}> = ({ agents, loading, error, activeAgentId, setActiveAgentId, isMobile, onRefresh }) => {
  return (
    <div className={clsx(isMobile ? 'p-4' : 'p-5')}>
      {/* Header with refresh */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h4 className="text-sm font-medium text-white">Agent Personalities</h4>
          <p className="text-xs text-white/40">Select which agent to use for conversations</p>
        </div>
        <button
          onClick={onRefresh}
          disabled={loading}
          className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition text-white/60 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 mb-4 flex items-center gap-2">
          <AlertCircle size={16} className="text-red-400 shrink-0" />
          <p className="text-sm text-red-400">{error}</p>
        </div>
      )}

      {/* Loading state */}
      {loading && agents.length === 0 ? (
        <div className="flex items-center justify-center h-48">
          <Loader2 size={24} className="animate-spin text-blue-400" />
        </div>
      ) : agents.length === 0 ? (
        <div className="text-center py-8 text-white/40">
          <Bot size={32} className="mx-auto mb-2 opacity-50" />
          <p className="text-sm">No agents configured</p>
          <p className="text-xs mt-1">Agents will appear when gateway is connected</p>
        </div>
      ) : (
        <div className="space-y-2">
          {agents.map((agent) => {
            const isActive = activeAgentId === agent.id || (!activeAgentId && agent.isDefault);
            return (
              <button
                key={agent.id}
                onClick={() => setActiveAgentId(agent.id)}
                className={clsx(
                  'w-full flex items-center gap-3 p-3 rounded-lg border transition-colors text-left',
                  isActive
                    ? 'bg-blue-500/20 border-blue-500/40'
                    : 'bg-white/5 border-white/10 hover:bg-white/10'
                )}
              >
                {/* Avatar */}
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-lg shrink-0">
                  {agent.identity?.emoji || '🤖'}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">
                    {agent.identity?.name || agent.name || agent.id}
                  </p>
                  <p className="text-xs text-white/40">{agent.id}</p>
                </div>

                {/* Active indicator */}
                {isActive && <Check size={18} className="text-blue-400 shrink-0" />}
                {agent.isDefault && !isActive && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-white/40">
                    default
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

// About Tab
const AboutTab: React.FC<{ isMobile: boolean }> = ({ isMobile }) => {
  return (
    <div className={clsx(isMobile ? 'p-4' : 'p-5', 'space-y-4')}>
      <div className="text-center py-4">
        <div className="text-5xl mb-3">🤖</div>
        <h3 className="text-lg font-semibold text-white">Proxi Desktop</h3>
        <p className="text-sm text-white/50">Your intelligent desktop companion</p>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between py-2 border-b border-white/5">
          <span className="text-sm text-white/70">Version</span>
          <span className="text-sm text-white/50 font-mono">0.1.0</span>
        </div>
        <div className="flex items-center justify-between py-2 border-b border-white/5">
          <span className="text-sm text-white/70">Platform</span>
          <span className="text-sm text-white/50">{isMobile ? 'Mobile Web' : 'Desktop'}</span>
        </div>
        <div className="flex items-center justify-between py-2 border-b border-white/5">
          <span className="text-sm text-white/70">Gateway Protocol</span>
          <span className="text-sm text-white/50 font-mono">v3</span>
        </div>
      </div>

      <div className="pt-4 text-center">
        <p className="text-xs text-white/30">
          Powered by Moltbot Gateway
        </p>
      </div>
    </div>
  );
};

export default Settings;
