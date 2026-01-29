import React from 'react';
import { useStore } from '../../store';
import { File, FileCode, FileText, Settings, FolderOpen } from 'lucide-react';
import clsx from 'clsx';

const getFileIcon = (type: string) => {
  switch (type) {
    case 'code':
      return FileCode;
    case 'config':
      return Settings;
    case 'document':
      return FileText;
    default:
      return File;
  }
};

export const FilesTab: React.FC = () => {
  const { activeFiles } = useStore();

  if (activeFiles.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-white/40 p-4">
        <FolderOpen size={32} className="mb-2 opacity-50" />
        <p className="text-sm text-center">No active files</p>
        <p className="text-xs mt-1 text-center">Files you work with will appear here</p>
      </div>
    );
  }

  return (
    <div className="overflow-y-auto p-2 space-y-1">
      {activeFiles.map((file) => {
        const Icon = getFileIcon(file.type);
        return (
          <div
            key={file.path}
            className="flex items-center gap-2 p-2.5 rounded-lg hover:bg-white/10 transition cursor-pointer group"
          >
            <Icon
              size={16}
              className={clsx(
                'shrink-0',
                file.type === 'code' && 'text-blue-400',
                file.type === 'config' && 'text-yellow-400',
                file.type === 'document' && 'text-green-400',
                file.type === 'other' && 'text-white/50'
              )}
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm text-white/80 truncate">{file.name}</p>
              <p className="text-xs text-white/40 truncate font-mono">{file.path}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
};
