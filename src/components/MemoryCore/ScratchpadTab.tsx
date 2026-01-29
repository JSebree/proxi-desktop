import React from 'react';
import { useStore } from '../../store';

export const ScratchpadTab: React.FC = () => {
  const { scratchpad, setScratchpad } = useStore();

  return (
    <div className="h-full p-2">
      <textarea
        value={scratchpad}
        onChange={(e) => setScratchpad(e.target.value)}
        placeholder="Quick notes, snippets, or ideas...&#10;&#10;Everything here is saved locally."
        className="w-full h-full bg-transparent text-sm text-white/80 placeholder-white/30 resize-none focus:outline-none font-mono leading-relaxed"
      />
    </div>
  );
};
