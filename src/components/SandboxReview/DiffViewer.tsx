import React from 'react';
import { SandboxChange } from '../../store';
import clsx from 'clsx';

interface DiffViewerProps {
  change: SandboxChange;
}

export const DiffViewer: React.FC<DiffViewerProps> = ({ change }) => {
  // For new files, show full content
  if (change.type === 'create' && change.content) {
    return (
      <div className="p-4 font-mono text-sm">
        <div className="text-green-400/60 text-xs mb-2">+ New file</div>
        <pre className="whitespace-pre-wrap">
          {change.content.split('\n').map((line, i) => (
            <div key={i} className="flex">
              <span className="w-12 text-right pr-4 text-white/20 select-none shrink-0">
                {i + 1}
              </span>
              <span className="text-green-300/80 bg-green-500/5 flex-1 pl-2 -ml-2">
                {line || ' '}
              </span>
            </div>
          ))}
        </pre>
      </div>
    );
  }

  // For deleted files, show warning
  if (change.type === 'delete') {
    return (
      <div className="p-8 flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mb-4">
          <svg
            className="w-8 h-8 text-red-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
            />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-white mb-2">File will be deleted</h3>
        <p className="text-white/50 text-sm max-w-md">
          This action will permanently remove <code className="text-red-400">{change.path}</code>{' '}
          from your workspace.
        </p>
      </div>
    );
  }

  // For renames, show both paths
  if (change.type === 'rename') {
    return (
      <div className="p-8 flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 rounded-full bg-blue-500/10 flex items-center justify-center mb-4">
          <svg
            className="w-8 h-8 text-blue-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"
            />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-white mb-4">File will be renamed</h3>
        <div className="flex items-center gap-3 text-sm">
          <code className="px-3 py-1.5 bg-white/5 rounded text-white/60">
            {change.originalPath}
          </code>
          <span className="text-white/30">→</span>
          <code className="px-3 py-1.5 bg-blue-500/10 rounded text-blue-400">{change.path}</code>
        </div>
      </div>
    );
  }

  // For modifications, show unified diff
  if (change.type === 'modify' && change.diff) {
    return (
      <div className="p-4 font-mono text-sm">
        <pre className="whitespace-pre-wrap">
          {change.diff.split('\n').map((line, i) => {
            const isAddition = line.startsWith('+') && !line.startsWith('+++');
            const isDeletion = line.startsWith('-') && !line.startsWith('---');
            const isHeader = line.startsWith('@@') || line.startsWith('---') || line.startsWith('+++');
            const isContext = !isAddition && !isDeletion && !isHeader;

            return (
              <div
                key={i}
                className={clsx(
                  'flex',
                  isAddition && 'bg-green-500/10',
                  isDeletion && 'bg-red-500/10',
                  isHeader && 'bg-blue-500/10'
                )}
              >
                <span className="w-12 text-right pr-4 text-white/20 select-none shrink-0">
                  {i + 1}
                </span>
                <span
                  className={clsx(
                    'flex-1 pl-2 -ml-2',
                    isAddition && 'text-green-300',
                    isDeletion && 'text-red-300',
                    isHeader && 'text-blue-300 font-medium',
                    isContext && 'text-white/60'
                  )}
                >
                  {line || ' '}
                </span>
              </div>
            );
          })}
        </pre>
      </div>
    );
  }

  // Fallback for modifications without diff
  return (
    <div className="p-8 flex flex-col items-center justify-center text-center">
      <div className="w-16 h-16 rounded-full bg-yellow-500/10 flex items-center justify-center mb-4">
        <svg
          className="w-8 h-8 text-yellow-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
          />
        </svg>
      </div>
      <h3 className="text-lg font-medium text-white mb-2">File modified</h3>
      <p className="text-white/50 text-sm">
        Changes were made to <code className="text-yellow-400">{change.path}</code>
      </p>
    </div>
  );
};
