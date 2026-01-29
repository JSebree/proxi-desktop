import React from 'react';
import { useStore } from '../store';
import { Trash2 } from 'lucide-react';
import clsx from 'clsx';

export const Inspector: React.FC = () => {
  const { logs, clearLogs, isConnected, gatewayUrl, isMobile } = useStore();

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div
        className={clsx(
          'border-b border-white/10 flex items-center justify-between shrink-0',
          isMobile ? 'p-4' : 'p-3'
        )}
      >
        <div className="flex items-center gap-2">
          <span className={clsx('font-medium text-white/80', isMobile ? 'text-base' : 'text-sm')}>
            Inspector
          </span>
          <span
            className={clsx(
              'w-2 h-2 rounded-full',
              isConnected ? 'bg-green-500' : 'bg-red-500'
            )}
            title={isConnected ? 'Connected' : 'Disconnected'}
          />
        </div>
        <button
          onClick={clearLogs}
          className={clsx(
            'rounded hover:bg-white/10 transition text-white/40 hover:text-white/60',
            isMobile ? 'p-2' : 'p-1.5'
          )}
          title="Clear logs"
        >
          <Trash2 size={isMobile ? 18 : 14} />
        </button>
      </div>

      {/* Connection Info */}
      <div
        className={clsx(
          'border-b border-white/5 text-white/40 font-mono truncate',
          isMobile ? 'px-4 py-3 text-sm' : 'px-3 py-2 text-xs'
        )}
      >
        {gatewayUrl}
      </div>

      {/* Logs */}
      <div
        className={clsx(
          'flex-1 overflow-y-auto space-y-1 font-mono',
          isMobile ? 'p-3 text-sm' : 'p-2 text-xs'
        )}
      >
        {logs.length === 0 && (
          <div className={clsx('text-white/30 text-center', isMobile ? 'py-8' : 'py-4')}>
            No events yet
          </div>
        )}

        {logs.map((log) => (
          <div
            key={log.id}
            className={clsx(
              'rounded bg-white/5 hover:bg-white/10 transition',
              isMobile ? 'p-3' : 'p-2'
            )}
          >
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span
                className={clsx(
                  'px-1.5 py-0.5 rounded uppercase font-bold',
                  isMobile ? 'text-xs' : 'text-[10px]',
                  log.source === 'gateway' && 'bg-blue-500/20 text-blue-400',
                  log.source === 'tool' && 'bg-green-500/20 text-green-400',
                  log.source === 'system' && 'bg-purple-500/20 text-purple-400'
                )}
              >
                {log.source}
              </span>
              <span className="text-white/60 flex-1 min-w-0 truncate">{log.event}</span>
              <span className="text-white/30 text-[10px] shrink-0">
                {new Date(log.timestamp).toLocaleTimeString()}
              </span>
            </div>
            {log.payload != null && (
              <pre
                className={clsx(
                  'text-white/50 overflow-x-auto whitespace-pre-wrap',
                  isMobile ? 'text-xs' : 'text-[11px]'
                )}
              >
                {typeof log.payload === 'string'
                  ? log.payload
                  : JSON.stringify(log.payload, null, 2)}
              </pre>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
