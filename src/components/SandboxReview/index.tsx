import React, { useState } from 'react';
import { useStore, SandboxChange } from '../../store';
import { X, Check, XCircle, ChevronRight, ChevronLeft, File, FilePlus, FileMinus, FileEdit, Code, Play, MonitorPlay } from 'lucide-react';
import clsx from 'clsx';
import { DiffViewer } from './DiffViewer';
import { PreviewPanel } from './PreviewPanel';

type ViewMode = 'code' | 'preview';

/**
 * Detect if a file can be previewed
 */
function canPreviewFile(path: string): boolean {
  const ext = path.split('.').pop()?.toLowerCase() || '';
  // Note: ts/tsx excluded - they need transpilation
  return ['html', 'htm', 'css', 'scss', 'js', 'jsx', 'md', 'markdown', 'svg', 'json', 'py'].includes(ext);
}

export const SandboxReview: React.FC = () => {
  const {
    sandboxReview,
    closeSandboxReview,
    selectSandboxChange,
    approveChange,
    rejectChange,
    approveAllChanges,
    rejectAllChanges,
    isMobile,
  } = useStore();

  const { isOpen, changes, selectedChangeId, description } = sandboxReview;

  // View mode state
  const [viewMode, setViewMode] = useState<ViewMode>('preview');
  // Mobile: show file list or detail view
  const [mobileShowFileList, setMobileShowFileList] = useState(true);

  // Check if selected file is previewable
  const selectedChange = changes.find((c) => c.id === selectedChangeId);
  const selectedCanPreview = selectedChange && canPreviewFile(selectedChange.path) && selectedChange.content;

  // Auto-switch to preview mode when a previewable file is selected
  const effectiveViewMode = selectedCanPreview ? viewMode : 'code';

  if (!isOpen || changes.length === 0) return null;

  const getChangeIcon = (type: SandboxChange['type'], size: number = 16) => {
    switch (type) {
      case 'create':
        return <FilePlus size={size} className="text-green-400" />;
      case 'delete':
        return <FileMinus size={size} className="text-red-400" />;
      case 'modify':
        return <FileEdit size={size} className="text-yellow-400" />;
      case 'rename':
        return <File size={size} className="text-blue-400" />;
    }
  };

  const getChangeLabel = (type: SandboxChange['type']) => {
    switch (type) {
      case 'create':
        return 'New';
      case 'delete':
        return 'Delete';
      case 'modify':
        return 'Modified';
      case 'rename':
        return 'Renamed';
    }
  };

  const handleSelectChange = (id: string) => {
    selectSandboxChange(id);
    if (isMobile) {
      setMobileShowFileList(false);
    }
  };

  // Mobile Layout
  if (isMobile) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-[#1e1e1e]">
        {/* Mobile Header */}
        <div className="h-12 px-3 flex items-center justify-between border-b border-white/10 bg-[#252526]/90 shrink-0 safe-area-top">
          <div className="flex items-center gap-2">
            {!mobileShowFileList && selectedChange && (
              <button
                onClick={() => setMobileShowFileList(true)}
                className="p-2 -ml-1 rounded-lg hover:bg-white/10 transition text-white/60"
              >
                <ChevronLeft size={20} />
              </button>
            )}
            <div className="w-2.5 h-2.5 rounded-full bg-yellow-500 animate-pulse" />
            <div>
              <h2 className="text-sm font-semibold text-white">Review Changes</h2>
              <p className="text-[10px] text-white/50">{changes.length} pending</p>
            </div>
          </div>
          <button
            onClick={closeSandboxReview}
            className="p-2 rounded-lg hover:bg-white/10 transition text-white/60"
          >
            <X size={20} />
          </button>
        </div>

        {/* Description */}
        {description && mobileShowFileList && (
          <div className="px-3 py-2.5 bg-blue-500/10 border-b border-white/10">
            <p className="text-xs text-blue-200">{description}</p>
          </div>
        )}

        {/* Mobile Content */}
        <div className="flex-1 overflow-hidden relative">
          {/* File List View */}
          <div
            className={clsx(
              'absolute inset-0 flex flex-col transition-transform duration-200 ease-out bg-[#1e1e1e]',
              mobileShowFileList ? 'translate-x-0' : '-translate-x-full'
            )}
          >
            <div className="flex-1 overflow-y-auto">
              {changes.map((change) => {
                const isPreviewable = canPreviewFile(change.path) && change.content;
                return (
                  <button
                    key={change.id}
                    onClick={() => handleSelectChange(change.id)}
                    className={clsx(
                      'w-full px-4 py-3 flex items-center gap-3 text-left border-b border-white/5 active:bg-white/10 transition',
                      selectedChangeId === change.id && 'bg-white/5'
                    )}
                  >
                    {getChangeIcon(change.type, 18)}
                    <div className="flex-1 min-w-0">
                      <span className="block text-sm text-white/90 truncate">
                        {change.path.split('/').pop()}
                      </span>
                      <span className="text-[10px] text-white/40 truncate block">
                        {change.path}
                      </span>
                    </div>
                    {isPreviewable && (
                      <MonitorPlay size={14} className="text-green-400/60 shrink-0" />
                    )}
                    <span
                      className={clsx(
                        'px-2 py-0.5 rounded text-[10px] font-medium shrink-0',
                        change.type === 'create' && 'bg-green-500/20 text-green-400',
                        change.type === 'delete' && 'bg-red-500/20 text-red-400',
                        change.type === 'modify' && 'bg-yellow-500/20 text-yellow-400',
                        change.type === 'rename' && 'bg-blue-500/20 text-blue-400'
                      )}
                    >
                      {getChangeLabel(change.type)}
                    </span>
                    <ChevronRight size={16} className="text-white/30 shrink-0" />
                  </button>
                );
              })}
            </div>

            {/* Mobile File List Footer */}
            <div className="p-3 border-t border-white/10 bg-[#252526]/80 flex gap-2 safe-area-bottom">
              <button
                onClick={rejectAllChanges}
                className="flex-1 py-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm font-medium transition active:bg-red-500/20"
              >
                Reject All
              </button>
              <button
                onClick={approveAllChanges}
                className="flex-1 py-2.5 rounded-lg bg-green-500/20 border border-green-500/30 text-green-400 text-sm font-medium transition active:bg-green-500/30"
              >
                Apply All
              </button>
            </div>
          </div>

          {/* Detail View */}
          <div
            className={clsx(
              'absolute inset-0 flex flex-col transition-transform duration-200 ease-out bg-[#1e1e1e]',
              !mobileShowFileList ? 'translate-x-0' : 'translate-x-full'
            )}
          >
            {selectedChange && (
              <>
                {/* View Mode Toggle (if previewable) */}
                {selectedCanPreview && (
                  <div className="px-3 py-2 border-b border-white/10 bg-[#252526]/60 flex items-center justify-center">
                    <div className="flex items-center bg-white/5 rounded-lg p-0.5 w-full max-w-xs">
                      <button
                        onClick={() => setViewMode('code')}
                        className={clsx(
                          'flex-1 py-2 rounded-md text-sm font-medium transition flex items-center justify-center gap-1.5',
                          viewMode === 'code'
                            ? 'bg-white/10 text-white'
                            : 'text-white/50'
                        )}
                      >
                        <Code size={14} />
                        Code
                      </button>
                      <button
                        onClick={() => setViewMode('preview')}
                        className={clsx(
                          'flex-1 py-2 rounded-md text-sm font-medium transition flex items-center justify-center gap-1.5',
                          viewMode === 'preview'
                            ? 'bg-green-500/20 text-green-400'
                            : 'text-white/50'
                        )}
                      >
                        <Play size={14} />
                        Preview
                      </button>
                    </div>
                  </div>
                )}

                {/* Content */}
                <div className="flex-1 overflow-auto bg-[#1a1a1a]">
                  {effectiveViewMode === 'preview' && selectedCanPreview ? (
                    <PreviewPanel change={selectedChange} allChanges={changes} />
                  ) : (
                    <DiffViewer change={selectedChange} />
                  )}
                </div>

                {/* Mobile Detail Footer */}
                <div className="p-3 border-t border-white/10 bg-[#252526]/80 flex gap-2 safe-area-bottom">
                  <button
                    onClick={() => rejectChange(selectedChange.id)}
                    className="flex-1 py-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm font-medium transition flex items-center justify-center gap-1.5 active:bg-red-500/20"
                  >
                    <XCircle size={16} />
                    Reject
                  </button>
                  <button
                    onClick={() => approveChange(selectedChange.id)}
                    className="flex-1 py-2.5 rounded-lg bg-green-500/20 border border-green-500/30 text-green-400 text-sm font-medium transition flex items-center justify-center gap-1.5 active:bg-green-500/30"
                  >
                    <Check size={16} />
                    Apply
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Desktop Layout (original)
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="w-[90vw] max-w-5xl h-[85vh] bg-[#1e1e1e] rounded-lg border border-white/10 flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="h-14 px-4 flex items-center justify-between border-b border-white/10 bg-[#252526]/80 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 rounded-full bg-yellow-500 animate-pulse" />
            <div>
              <h2 className="text-sm font-semibold text-white">Review Sandbox Changes</h2>
              <p className="text-xs text-white/50">{changes.length} changes pending review</p>
            </div>
          </div>
          <button
            onClick={closeSandboxReview}
            className="p-2 rounded hover:bg-white/10 transition text-white/60 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        {/* Description */}
        {description && (
          <div className="px-4 py-3 bg-blue-500/10 border-b border-white/10">
            <p className="text-sm text-blue-200">{description}</p>
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 flex overflow-hidden">
          {/* File List */}
          <div className="w-64 border-r border-white/10 flex flex-col shrink-0 bg-[#252526]/40">
            <div className="p-2 border-b border-white/10">
              <span className="text-xs font-medium text-white/50 uppercase tracking-wider">
                Changed Files
              </span>
            </div>
            <div className="flex-1 overflow-y-auto">
              {changes.map((change) => {
                const isPreviewable = canPreviewFile(change.path) && change.content;
                return (
                  <button
                    key={change.id}
                    onClick={() => selectSandboxChange(change.id)}
                    className={clsx(
                      'w-full px-3 py-2 flex items-center gap-2 text-left hover:bg-white/5 transition text-sm',
                      selectedChangeId === change.id && 'bg-white/10'
                    )}
                  >
                    {getChangeIcon(change.type)}
                    <span className="flex-1 truncate text-white/80">
                      {change.path.split('/').pop()}
                    </span>
                    {isPreviewable && (
                      <MonitorPlay
                        size={12}
                        className="text-green-400/60 shrink-0"
                      />
                    )}
                    <ChevronRight
                      size={14}
                      className={clsx(
                        'text-white/30 transition-transform shrink-0',
                        selectedChangeId === change.id && 'rotate-90'
                      )}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Diff View */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {selectedChange ? (
              <>
                {/* Change Header */}
                <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between bg-[#252526]/40">
                  <div className="flex items-center gap-2">
                    {getChangeIcon(selectedChange.type)}
                    <span className="text-sm font-mono text-white/80">{selectedChange.path}</span>
                    <span
                      className={clsx(
                        'px-2 py-0.5 rounded text-xs font-medium',
                        selectedChange.type === 'create' && 'bg-green-500/20 text-green-400',
                        selectedChange.type === 'delete' && 'bg-red-500/20 text-red-400',
                        selectedChange.type === 'modify' && 'bg-yellow-500/20 text-yellow-400',
                        selectedChange.type === 'rename' && 'bg-blue-500/20 text-blue-400'
                      )}
                    >
                      {getChangeLabel(selectedChange.type)}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    {/* View Mode Toggle */}
                    {selectedCanPreview && (
                      <div className="flex items-center bg-white/5 rounded-lg p-0.5">
                        <button
                          onClick={() => setViewMode('code')}
                          className={clsx(
                            'px-3 py-1 rounded-md text-xs font-medium transition flex items-center gap-1.5',
                            viewMode === 'code'
                              ? 'bg-white/10 text-white'
                              : 'text-white/50 hover:text-white/80'
                          )}
                        >
                          <Code size={12} />
                          Code
                        </button>
                        <button
                          onClick={() => setViewMode('preview')}
                          className={clsx(
                            'px-3 py-1 rounded-md text-xs font-medium transition flex items-center gap-1.5',
                            viewMode === 'preview'
                              ? 'bg-green-500/20 text-green-400'
                              : 'text-white/50 hover:text-white/80'
                          )}
                        >
                          <Play size={12} />
                          Preview
                        </button>
                      </div>
                    )}

                    <div className="flex gap-2">
                      <button
                        onClick={() => rejectChange(selectedChange.id)}
                        className="px-3 py-1.5 rounded bg-red-500/20 hover:bg-red-500/30 text-red-400 text-sm font-medium transition flex items-center gap-1.5"
                      >
                        <XCircle size={14} />
                        Reject
                      </button>
                      <button
                        onClick={() => approveChange(selectedChange.id)}
                        className="px-3 py-1.5 rounded bg-green-500/20 hover:bg-green-500/30 text-green-400 text-sm font-medium transition flex items-center gap-1.5"
                      >
                        <Check size={14} />
                        Apply
                      </button>
                    </div>
                  </div>
                </div>

                {/* Content Area - Code or Preview */}
                <div className="flex-1 overflow-auto bg-[#1a1a1a]">
                  {effectiveViewMode === 'preview' && selectedCanPreview ? (
                    <PreviewPanel change={selectedChange} allChanges={changes} />
                  ) : (
                    <DiffViewer change={selectedChange} />
                  )}
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-white/40">
                <p>Select a file to review</p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="h-14 px-4 flex items-center justify-between border-t border-white/10 bg-[#252526]/80 shrink-0">
          <p className="text-xs text-white/40">
            Review each change carefully before applying to your workspace
          </p>
          <div className="flex gap-3">
            <button
              onClick={rejectAllChanges}
              className="px-4 py-2 rounded bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 text-sm font-medium transition"
            >
              Reject All
            </button>
            <button
              onClick={approveAllChanges}
              className="px-4 py-2 rounded bg-green-500/20 hover:bg-green-500/30 border border-green-500/30 text-green-400 text-sm font-medium transition"
            >
              Apply All Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
