import React, { useMemo } from 'react';
import { useStore } from '../../store';
import { Clock, User, Bot } from 'lucide-react';
import clsx from 'clsx';

type ConversationPair = {
  id: string;
  userMessage: string;
  assistantMessage: string;
  timestamp: number;
};

export const HistoryTab: React.FC = () => {
  const { messages, isMobile } = useStore();

  // Group messages into conversation pairs (user + assistant response)
  const conversationPairs = useMemo(() => {
    const pairs: ConversationPair[] = [];

    for (let i = 0; i < messages.length; i++) {
      const msg = messages[i];
      if (msg.role === 'user') {
        // Find the next assistant message
        const nextMsg = messages[i + 1];
        if (nextMsg && nextMsg.role === 'assistant') {
          pairs.push({
            id: msg.id,
            userMessage: msg.content,
            assistantMessage: nextMsg.content,
            timestamp: msg.timestamp,
          });
        } else {
          // User message without response yet
          pairs.push({
            id: msg.id,
            userMessage: msg.content,
            assistantMessage: '',
            timestamp: msg.timestamp,
          });
        }
      }
    }

    // Return in reverse chronological order
    return pairs.reverse();
  }, [messages]);

  if (conversationPairs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-white/40 p-4">
        <Clock size={32} className="mb-2 opacity-50" />
        <p className="text-sm text-center">No conversation history yet</p>
        <p className="text-xs text-center mt-1 opacity-60">Your chats will appear here</p>
      </div>
    );
  }

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    const isYesterday = new Date(now.getTime() - 86400000).toDateString() === date.toDateString();

    if (isToday) {
      return `Today at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    } else if (isYesterday) {
      return `Yesterday at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    } else {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' }) +
        ` at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    }
  };

  // Truncate text with ellipsis
  const truncate = (text: string, maxLength: number) => {
    if (text.length <= maxLength) return text;
    return text.slice(0, maxLength).trim() + '...';
  };

  return (
    <div className={clsx('overflow-y-auto h-full', isMobile ? 'p-3 space-y-3' : 'p-2 space-y-2')}>
      {conversationPairs.map((pair) => (
        <div
          key={pair.id}
          className={clsx(
            'rounded-lg bg-white/5 hover:bg-white/8 transition cursor-pointer border border-transparent hover:border-white/10',
            isMobile ? 'p-3' : 'p-3'
          )}
        >
          {/* User Query */}
          <div className="flex items-start gap-2 mb-2">
            <div className="w-5 h-5 rounded-full bg-blue-500/20 flex items-center justify-center shrink-0">
              <User size={12} className="text-blue-400" />
            </div>
            <p className={clsx(
              'text-white/90 font-medium',
              isMobile ? 'text-sm' : 'text-sm',
              'line-clamp-2'
            )}>
              {truncate(pair.userMessage, 100)}
            </p>
          </div>

          {/* Assistant Response */}
          {pair.assistantMessage && (
            <div className="flex items-start gap-2 mb-2">
              <div className="w-5 h-5 rounded-full bg-green-500/20 flex items-center justify-center shrink-0">
                <Bot size={12} className="text-green-400" />
              </div>
              <p className={clsx(
                'text-white/60',
                isMobile ? 'text-xs' : 'text-xs',
                'line-clamp-2'
              )}>
                {truncate(pair.assistantMessage.replace(/```[\s\S]*?```/g, '[code]'), 120)}
              </p>
            </div>
          )}

          {/* Timestamp */}
          <div className="flex items-center gap-2 mt-2 text-[10px] text-white/30 pl-7">
            <Clock size={10} />
            <span>{formatTime(pair.timestamp)}</span>
          </div>
        </div>
      ))}
    </div>
  );
};
