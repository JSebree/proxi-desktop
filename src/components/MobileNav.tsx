import React from 'react';
import { useStore, MobilePanel } from '../store';
import { MessageSquare, Brain, Terminal } from 'lucide-react';
import clsx from 'clsx';

interface MobileNavProps {
  className?: string;
}

export const MobileNav: React.FC<MobileNavProps> = ({ className }) => {
  const { activeMobilePanel, setActiveMobilePanel, isInspectorOpen, toggleInspector } = useStore();

  const tabs: { id: MobilePanel; label: string; icon: typeof MessageSquare }[] = [
    { id: 'memory', label: 'Memory', icon: Brain },
    { id: 'chat', label: 'Chat', icon: MessageSquare },
    { id: 'inspector', label: 'Inspector', icon: Terminal },
  ];

  const handleTabPress = (id: MobilePanel) => {
    if (id === 'inspector') {
      // Toggle inspector visibility on desktop equivalent
      if (!isInspectorOpen) {
        toggleInspector();
      }
    }
    setActiveMobilePanel(id);
  };

  return (
    <nav
      className={clsx(
        'flex items-center justify-around bg-[#1a1a1c]/95 border-t border-white/10 backdrop-blur-xl safe-area-bottom',
        className
      )}
    >
      {tabs.map((tab) => {
        const isActive = activeMobilePanel === tab.id;
        const Icon = tab.icon;

        return (
          <button
            key={tab.id}
            onClick={() => handleTabPress(tab.id)}
            className={clsx(
              'relative flex-1 flex flex-col items-center gap-1 py-3 transition-colors',
              isActive ? 'text-blue-400' : 'text-white/50 active:text-white/70'
            )}
          >
            <Icon
              size={22}
              className={clsx(isActive && 'drop-shadow-[0_0_8px_rgba(59,130,246,0.5)]')}
            />
            <span className="text-[10px] font-medium">{tab.label}</span>
            {isActive && (
              <div className="absolute bottom-1 left-1/2 -translate-x-1/2 w-10 h-0.5 bg-blue-400 rounded-full" />
            )}
          </button>
        );
      })}
    </nav>
  );
};

export default MobileNav;
