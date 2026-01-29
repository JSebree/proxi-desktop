import React, { ReactNode, useEffect, useRef, useCallback } from 'react';
import { useStore, MobilePanel } from '../store';
import clsx from 'clsx';
import { Terminal, Settings, Menu, X, Wifi, WifiOff } from 'lucide-react';
import { MobileNav } from './MobileNav';

interface LayoutProps {
  sidebar: ReactNode;
  chat: ReactNode;
  inspector: ReactNode;
  header: ReactNode;
}

// Breakpoint for mobile detection (matches Tailwind's md breakpoint)
const MOBILE_BREAKPOINT = 768;

export const Layout: React.FC<LayoutProps> = ({ sidebar, chat, inspector, header }) => {
  const {
    isInspectorOpen,
    toggleInspector,
    openSettings,
    isMobile,
    setIsMobile,
    activeMobilePanel,
    isMobileSidebarOpen,
    setMobileSidebarOpen,
    isConnected,
  } = useStore();

  // Handle responsive detection
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, [setIsMobile]);

  // Close mobile sidebar on panel change
  useEffect(() => {
    if (isMobile) {
      setMobileSidebarOpen(false);
    }
  }, [activeMobilePanel, isMobile, setMobileSidebarOpen]);

  // Swipe gesture handling
  const touchStartX = useRef<number>(0);
  const touchStartY = useRef<number>(0);
  const isSwiping = useRef<boolean>(false);
  const { setActiveMobilePanel } = useStore();

  const panelOrder: MobilePanel[] = ['memory', 'chat', 'inspector'];

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    isSwiping.current = true;
  }, []);

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    if (!isSwiping.current) return;
    isSwiping.current = false;

    const touchEndX = e.changedTouches[0].clientX;
    const touchEndY = e.changedTouches[0].clientY;
    const deltaX = touchEndX - touchStartX.current;
    const deltaY = touchEndY - touchStartY.current;

    // Only trigger swipe if horizontal movement is greater than vertical (prevent conflict with scrolling)
    const minSwipeDistance = 50;
    if (Math.abs(deltaX) < minSwipeDistance || Math.abs(deltaX) < Math.abs(deltaY)) {
      return;
    }

    const currentIndex = panelOrder.indexOf(activeMobilePanel);

    if (deltaX > 0 && currentIndex > 0) {
      // Swipe right - go to previous panel
      setActiveMobilePanel(panelOrder[currentIndex - 1]);
    } else if (deltaX < 0 && currentIndex < panelOrder.length - 1) {
      // Swipe left - go to next panel
      setActiveMobilePanel(panelOrder[currentIndex + 1]);
    }
  }, [activeMobilePanel, setActiveMobilePanel]);

  // Mobile Layout
  if (isMobile) {
    return (
      <div className="h-screen w-screen bg-[#1e1e1e] text-white flex flex-col overflow-hidden">
        {/* Animated Background Mesh */}
        <div className="bg-mesh" />

        {/* Mobile Header */}
        <header className="h-12 flex items-center justify-between px-3 border-b border-white/10 bg-[#252526]/90 backdrop-blur-xl shrink-0 safe-area-top">
          <div className="flex items-center gap-2">
            {activeMobilePanel === 'memory' && (
              <button
                onClick={() => setMobileSidebarOpen(!isMobileSidebarOpen)}
                className="p-2 -ml-1 rounded-lg hover:bg-white/10 transition text-white/60"
              >
                {isMobileSidebarOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            )}
            <div className="scale-90 origin-left">{header}</div>
          </div>

          <div className="flex items-center gap-1">
            {/* Connection status indicator */}
            <div
              className={clsx(
                'flex items-center gap-1.5 px-2 py-1 rounded-full text-xs transition-colors',
                isConnected
                  ? 'text-green-400 bg-green-500/10'
                  : 'text-orange-400 bg-orange-500/10'
              )}
            >
              {isConnected ? <Wifi size={14} /> : <WifiOff size={14} className="animate-pulse" />}
              <span className="sr-only">{isConnected ? 'Connected' : 'Connecting'}</span>
            </div>
            <button
              onClick={openSettings}
              className="p-2 rounded-lg hover:bg-white/10 transition text-white/60"
            >
              <Settings size={18} />
            </button>
          </div>
        </header>

        {/* Mobile Content Area with swipe gestures */}
        <main
          className="flex-1 overflow-hidden relative"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Chat Panel - Always rendered but conditionally visible */}
          <div
            className={clsx(
              'absolute inset-0 transition-transform duration-300 ease-out',
              activeMobilePanel === 'chat'
                ? 'translate-x-0'
                : activeMobilePanel === 'memory'
                  ? 'translate-x-full'
                  : '-translate-x-full'
            )}
          >
            {chat}
          </div>

          {/* Memory Panel */}
          <div
            className={clsx(
              'absolute inset-0 bg-[#252526]/95 backdrop-blur-xl transition-transform duration-300 ease-out',
              activeMobilePanel === 'memory' ? 'translate-x-0' : '-translate-x-full'
            )}
          >
            {sidebar}
          </div>

          {/* Inspector Panel */}
          <div
            className={clsx(
              'absolute inset-0 bg-[#1e1e1e]/95 backdrop-blur-xl transition-transform duration-300 ease-out',
              activeMobilePanel === 'inspector' ? 'translate-x-0' : 'translate-x-full'
            )}
          >
            {inspector}
          </div>
        </main>

        {/* Mobile Bottom Navigation */}
        <MobileNav />

        {/* Disconnected overlay */}
        {!isConnected && (
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 safe-area-top safe-area-bottom">
            <div className="bg-[#252526] border border-white/10 rounded-2xl p-6 mx-6 text-center max-w-sm">
              <WifiOff size={40} className="mx-auto mb-4 text-orange-400 animate-pulse" />
              <h3 className="text-white font-semibold text-lg mb-2">Connecting...</h3>
              <p className="text-white/60 text-sm">
                Establishing connection to Proxi gateway. Make sure your server is running.
              </p>
              <button
                onClick={openSettings}
                className="mt-4 px-4 py-2 bg-white/10 rounded-lg text-white/80 text-sm active:bg-white/20 transition-colors"
              >
                Check Settings
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Desktop Layout (original)
  return (
    <div className="h-screen w-screen bg-[#1e1e1e] text-white flex flex-col overflow-hidden">
      {/* Animated Background Mesh */}
      <div className="bg-mesh" />

      {/* Custom Titlebar / Header Region */}
      <header
        className="h-14 flex items-center border-b border-white/10 shrink-0 pl-20 pr-4 bg-[#252526]/80 backdrop-blur-xl relative"
      >
        {/* Drag region background - covers the entire header for window dragging */}
        <div
          className="absolute inset-0 draggable"
          data-tauri-drag-region
        />

        {/* Header content - positioned above drag region */}
        <div className="relative z-10 non-draggable">
          {header}
        </div>

        <div className="ml-auto flex gap-2 relative z-10 non-draggable">
          <button
            onClick={openSettings}
            className="p-2 rounded hover:bg-white/10 transition text-white/60 hover:text-white"
            title="Settings"
          >
            <Settings size={18} />
          </button>
          <button
            onClick={toggleInspector}
            className={clsx(
              'p-2 rounded hover:bg-white/10 transition',
              isInspectorOpen && 'bg-blue-500/20 text-blue-400'
            )}
            title="Inspector"
          >
            <Terminal size={18} />
          </button>
        </div>
      </header>

      {/* Main Grid */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar - Memory Core */}
        <aside className="w-[260px] bg-[#252526]/60 border-r border-white/10 flex flex-col shrink-0 backdrop-blur-xl">
          {sidebar}
        </aside>

        {/* Center Chat */}
        <main className="flex-1 flex flex-col bg-[#1e1e1e]/80 relative min-w-0">
          {chat}
        </main>

        {/* Right Inspector */}
        {isInspectorOpen && (
          <aside className="w-[350px] bg-[#1e1e1e]/90 border-l border-white/10 flex flex-col shrink-0 overflow-hidden backdrop-blur-xl">
            {inspector}
          </aside>
        )}
      </div>
    </div>
  );
};
