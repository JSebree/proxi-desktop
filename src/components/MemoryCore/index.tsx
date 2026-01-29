import React from 'react';
import { useStore } from '../../store';
import { HistoryTab } from './HistoryTab';
import { FilesTab } from './FilesTab';
import { ScratchpadTab } from './ScratchpadTab';
import { History, FolderOpen, FileText } from 'lucide-react';
import clsx from 'clsx';

export const MemoryCore: React.FC = () => {
  const { activeMemoryTab, setActiveMemoryTab, isMobile } = useStore();

  const tabs = [
    { id: 'history' as const, label: 'History', icon: History },
    { id: 'files' as const, label: 'Files', icon: FolderOpen },
    { id: 'scratchpad' as const, label: 'Notes', icon: FileText },
  ];

  return (
    <div className="flex flex-col h-full">
      {/* Header - Hidden on mobile as the panel has its own header */}
      {!isMobile && (
        <div className="p-3 border-b border-white/10 shrink-0">
          <h2 className="text-sm font-semibold text-white/80">Memory Core</h2>
        </div>
      )}

      {/* Tab Buttons */}
      <div
        className={clsx(
          'flex border-b border-white/10 shrink-0',
          isMobile && 'bg-[#252526]/60'
        )}
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveMemoryTab(tab.id)}
            className={clsx(
              'flex-1 flex items-center justify-center gap-1.5 transition',
              isMobile ? 'py-3 text-sm' : 'py-2.5 text-xs',
              'font-medium',
              activeMemoryTab === tab.id
                ? 'text-blue-400 border-b-2 border-blue-400 bg-blue-500/5'
                : 'text-white/50 hover:text-white/70 hover:bg-white/5 active:bg-white/10'
            )}
          >
            <tab.icon size={isMobile ? 18 : 14} />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-hidden">
        {activeMemoryTab === 'history' && <HistoryTab />}
        {activeMemoryTab === 'files' && <FilesTab />}
        {activeMemoryTab === 'scratchpad' && <ScratchpadTab />}
      </div>
    </div>
  );
};

export default MemoryCore;
