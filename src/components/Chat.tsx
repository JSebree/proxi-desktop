import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useStore, Message, Attachment } from '../store';
import { Send, Loader2, Maximize2, X, Download, Copy, Check, Paperclip, File, Image, FileText, FileCode } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import clsx from 'clsx';

// Media lightbox state
type MediaLightboxState = {
  isOpen: boolean;
  type: 'image' | 'video';
  src: string;
  alt?: string;
};

// Helper to detect if a URL is a video
const isVideoUrl = (url: string): boolean => {
  const videoExtensions = ['.mp4', '.webm', '.ogg', '.mov', '.avi', '.mkv'];
  const lowered = url.toLowerCase();
  return videoExtensions.some((ext) => lowered.includes(ext)) || lowered.includes('video');
};

// Convert local paths to file:// protocol for Electron
const normalizeMediaUrl = (url: string): string => {
  if (url.startsWith('/') && !url.startsWith('//')) {
    return `file://${url}`;
  }
  return url;
};

interface ChatProps {
  onSendMessage: (message: string, attachments?: Attachment[]) => void;
  isProcessing: boolean;
}

// Helper to determine file type from extension/mime
const getFileType = (name: string, mimeType?: string): Attachment['type'] => {
  const lower = name.toLowerCase();
  if (mimeType?.startsWith('image/') || /\.(png|jpg|jpeg|gif|webp|svg|bmp)$/i.test(lower)) {
    return 'image';
  }
  if (/\.(ts|tsx|js|jsx|py|rs|go|java|c|cpp|h|hpp|rb|php|swift|kt)$/i.test(lower)) {
    return 'code';
  }
  if (/\.(md|txt|pdf|doc|docx|rtf)$/i.test(lower)) {
    return 'document';
  }
  return 'other';
};

// Generate unique ID
const generateId = () => `att_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

export const Chat: React.FC<ChatProps> = ({ onSendMessage, isProcessing }) => {
  const { messages, isMobile } = useStore();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [lightbox, setLightbox] = useState<MediaLightboxState>({
    isOpen: false,
    type: 'image',
    src: '',
  });

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // Handle virtual keyboard on mobile - scroll input into view
  useEffect(() => {
    if (!isMobile) return;

    const handleFocus = () => {
      // Small delay to let keyboard animate in
      setTimeout(() => {
        inputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 300);
    };

    const input = inputRef.current;
    input?.addEventListener('focus', handleFocus);
    return () => input?.removeEventListener('focus', handleFocus);
  }, [isMobile]);

  const handleFilesSelected = useCallback((files: FileList | File[]) => {
    const fileArray = Array.from(files);
    const newAttachments: Attachment[] = fileArray.map((file) => ({
      id: generateId(),
      name: file.name,
      path: (file as { path?: string }).path || file.name, // Electron adds path property
      type: getFileType(file.name, file.type),
      size: file.size,
      mimeType: file.type || undefined,
    }));
    setAttachments((prev) => [...prev, ...newAttachments]);
  }, []);

  const handleRemoveAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if ((!trimmed && attachments.length === 0) || isProcessing) return;
    onSendMessage(trimmed, attachments.length > 0 ? attachments : undefined);
    setInput('');
    setAttachments([]);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  // Drag and drop handlers
  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    // Only set false if leaving the container entirely
    if (e.currentTarget === e.target) {
      setIsDragOver(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    const files = e.dataTransfer?.files;
    if (files && files.length > 0) {
      handleFilesSelected(files);
    }
  };

  const openLightbox = (type: 'image' | 'video', src: string, alt?: string) => {
    setLightbox({ isOpen: true, type, src, alt });
  };

  const closeLightbox = () => {
    setLightbox({ isOpen: false, type: 'image', src: '' });
  };

  return (
    <div
      className={clsx(
        'flex flex-col h-full relative',
        isDragOver && 'ring-2 ring-inset ring-blue-500/50'
      )}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      {/* Drag overlay */}
      {isDragOver && (
        <div className="absolute inset-0 z-40 bg-blue-500/10 backdrop-blur-sm flex items-center justify-center pointer-events-none">
          <div className="bg-[#1e1e1e] border-2 border-dashed border-blue-500/50 rounded-2xl p-8 text-center">
            <Paperclip size={48} className="mx-auto mb-3 text-blue-400" />
            <p className="text-white text-lg">Drop files here</p>
            <p className="text-white/50 text-sm mt-1">Images, documents, or code files</p>
          </div>
        </div>
      )}

      {/* Messages Area */}
      <div className={clsx('flex-1 overflow-y-auto space-y-4', isMobile ? 'p-3' : 'p-4')}>
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-white/40 px-6">
            <div className={clsx(
              'animate-float',
              isMobile ? 'text-5xl mb-4' : 'text-6xl mb-5'
            )}>🤖</div>
            <p className={clsx(
              'font-medium text-white/70',
              isMobile ? 'text-lg' : 'text-xl'
            )}>Hey! I'm Proxi.</p>
            <p className={clsx(
              'mt-2 text-center',
              isMobile ? 'text-sm' : 'text-base'
            )}>Your intelligent desktop companion</p>

            {/* Quick action suggestions for mobile */}
            {isMobile && (
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {['What can you do?', 'Open an app', 'Set a reminder'].map((suggestion) => (
                  <button
                    key={suggestion}
                    onClick={() => {
                      setInput(suggestion);
                      inputRef.current?.focus();
                    }}
                    className="px-3 py-2 bg-white/5 border border-white/10 rounded-full text-xs text-white/60 active:bg-white/10 transition-colors"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {messages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} onMediaClick={openLightbox} isMobile={isMobile} />
        ))}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <form
        onSubmit={handleSubmit}
        className={clsx(
          'border-t border-white/10 bg-[#252526]/60 backdrop-blur-xl',
          isMobile ? 'p-3' : 'p-4'
        )}
      >
        {/* Attachment previews */}
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-3">
            {attachments.map((att) => (
              <AttachmentPreview
                key={att.id}
                attachment={att}
                onRemove={() => handleRemoveAttachment(att.id)}
                isMobile={isMobile}
              />
            ))}
          </div>
        )}

        <div className={clsx('flex items-end', isMobile ? 'gap-2' : 'gap-3')}>
          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files) {
                handleFilesSelected(e.target.files);
              }
              e.target.value = ''; // Reset to allow selecting same file again
            }}
          />

          {/* Attach button */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isProcessing}
            className={clsx(
              'rounded-xl transition-all shrink-0',
              isMobile ? 'p-2.5' : 'p-3',
              isProcessing
                ? 'bg-white/5 text-white/30 cursor-not-allowed'
                : 'bg-white/5 text-white/60 hover:bg-white/10 hover:text-white active:bg-white/15'
            )}
            title="Attach file"
          >
            <Paperclip size={isMobile ? 18 : 20} />
          </button>

          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Message Proxi..."
            disabled={isProcessing}
            rows={1}
            className={clsx(
              'flex-1 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/40 resize-none focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/30 transition-all',
              isMobile ? 'px-3 py-2.5 text-base' : 'px-4 py-3'
            )}
            style={{ minHeight: isMobile ? '44px' : '48px', maxHeight: '150px' }}
          />
          <button
            type="submit"
            disabled={isProcessing || (!input.trim() && attachments.length === 0)}
            className={clsx(
              'rounded-xl transition-all shrink-0',
              isMobile ? 'p-2.5' : 'p-3',
              isProcessing || (!input.trim() && attachments.length === 0)
                ? 'bg-white/5 text-white/30 cursor-not-allowed'
                : 'bg-blue-500 text-white hover:bg-blue-600 active:bg-blue-700 shadow-lg shadow-blue-500/30'
            )}
          >
            {isProcessing ? (
              <Loader2 size={isMobile ? 18 : 20} className="animate-spin" />
            ) : (
              <Send size={isMobile ? 18 : 20} />
            )}
          </button>
        </div>
      </form>

      {/* Media Lightbox */}
      {lightbox.isOpen && (
        <MediaLightbox
          type={lightbox.type}
          src={lightbox.src}
          alt={lightbox.alt}
          onClose={closeLightbox}
        />
      )}
    </div>
  );
};

// Attachment Preview Component
const AttachmentPreview: React.FC<{
  attachment: Attachment;
  onRemove: () => void;
  isMobile?: boolean;
}> = ({ attachment, onRemove, isMobile }) => {
  // Format file size
  const formatSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // Get icon based on file type
  const getIcon = () => {
    switch (attachment.type) {
      case 'image':
        return <Image size={16} className="text-green-400" />;
      case 'code':
        return <FileCode size={16} className="text-blue-400" />;
      case 'document':
        return <FileText size={16} className="text-yellow-400" />;
      default:
        return <File size={16} className="text-white/60" />;
    }
  };

  return (
    <div
      className={clsx(
        'flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg group',
        isMobile ? 'px-2.5 py-1.5' : 'px-3 py-2'
      )}
    >
      {getIcon()}
      <div className="flex flex-col min-w-0">
        <span
          className={clsx(
            'text-white truncate',
            isMobile ? 'text-xs max-w-[100px]' : 'text-sm max-w-[150px]'
          )}
          title={attachment.name}
        >
          {attachment.name}
        </span>
        <span className={clsx('text-white/40', isMobile ? 'text-[10px]' : 'text-xs')}>
          {formatSize(attachment.size)}
        </span>
      </div>
      <button
        onClick={onRemove}
        className={clsx(
          'rounded hover:bg-white/10 transition-opacity ml-1',
          isMobile ? 'p-1.5 opacity-100' : 'p-1 opacity-0 group-hover:opacity-100'
        )}
        title="Remove attachment"
      >
        <X size={isMobile ? 16 : 14} className="text-white/60" />
      </button>
    </div>
  );
};

// Media Lightbox Component
const MediaLightbox: React.FC<{
  type: 'image' | 'video';
  src: string;
  alt?: string;
  onClose: () => void;
}> = ({ type, src, alt, onClose }) => {
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [onClose]);

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = src;
    link.download = src.split('/').pop() || 'download';
    link.click();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm"
      onClick={onClose}
    >
      {/* Controls */}
      <div className="absolute top-4 right-4 flex gap-2 z-10">
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleDownload();
          }}
          className="p-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
          title="Download"
        >
          <Download size={20} className="text-white" />
        </button>
        <button
          onClick={onClose}
          className="p-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
          title="Close"
        >
          <X size={20} className="text-white" />
        </button>
      </div>

      {/* Media Content */}
      <div
        className="max-w-[90vw] max-h-[90vh] flex items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        {type === 'image' ? (
          <img
            src={normalizeMediaUrl(src)}
            alt={alt || 'Image'}
            className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl"
          />
        ) : (
          <video
            src={normalizeMediaUrl(src)}
            controls
            autoPlay
            className="max-w-full max-h-[90vh] rounded-lg shadow-2xl"
          />
        )}
      </div>

      {/* Caption */}
      {alt && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-2 bg-black/60 rounded-lg text-white/80 text-sm">
          {alt}
        </div>
      )}
    </div>
  );
};

// Message Bubble Component
const MessageBubble: React.FC<{
  message: Message;
  onMediaClick?: (type: 'image' | 'video', src: string, alt?: string) => void;
  isMobile?: boolean;
}> = ({ message, onMediaClick, isMobile }) => {
  const isUser = message.role === 'user';
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [activeCodeBlock, setActiveCodeBlock] = useState<string | null>(null);

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2000);
    } catch (err) {
      console.error('Failed to copy code:', err);
    }
  };

  return (
    <div className={clsx('flex', isUser ? 'justify-end' : 'justify-start')}>
      <div
        className={clsx(
          'rounded-2xl',
          isMobile ? 'max-w-[88%] px-3 py-2.5' : 'max-w-[80%] px-4 py-3',
          isUser ? 'message-user text-white' : 'message-proxi',
          message.isStreaming && 'cursor-blink'
        )}
      >
        {isUser ? (
          <div>
            {message.content && <p className="whitespace-pre-wrap">{message.content}</p>}
            {message.attachments && message.attachments.length > 0 && (
              <div className={clsx('flex flex-wrap gap-2', message.content && 'mt-2')}>
                {message.attachments.map((att) => (
                  <div
                    key={att.id}
                    className="flex items-center gap-2 bg-white/10 rounded-lg px-2 py-1 text-sm"
                  >
                    {att.type === 'image' ? (
                      <Image size={14} className="text-green-400" />
                    ) : att.type === 'code' ? (
                      <FileCode size={14} className="text-blue-400" />
                    ) : att.type === 'document' ? (
                      <FileText size={14} className="text-yellow-400" />
                    ) : (
                      <File size={14} className="text-white/60" />
                    )}
                    <span className="truncate max-w-[120px]" title={att.name}>
                      {att.name}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="prose prose-invert prose-sm max-w-none">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                code({ className, children, ...props }) {
                  const match = /language-(\w+)/.exec(className || '');
                  const isInline = !match;
                  const codeString = String(children).replace(/\n$/, '');

                  if (isInline) {
                    return (
                      <code
                        className="bg-white/10 px-1.5 py-0.5 rounded text-sm font-mono"
                        {...props}
                      >
                        {children}
                      </code>
                    );
                  }

                  // Generate a unique key for this code block
                  const codeKey = `${codeString.slice(0, 50)}_${codeString.length}`;
                  const showCopyButton = isMobile ? activeCodeBlock === codeKey : true;

                  return (
                    <div
                      className="relative group"
                      onClick={() => isMobile && setActiveCodeBlock(activeCodeBlock === codeKey ? null : codeKey)}
                    >
                      {/* Copy button - always visible on mobile when active, hover on desktop */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopyCode(codeString);
                        }}
                        className={clsx(
                          'absolute top-2 right-2 p-1.5 bg-white/10 hover:bg-white/20 rounded transition-opacity z-10',
                          isMobile
                            ? showCopyButton ? 'opacity-100' : 'opacity-0'
                            : 'opacity-0 group-hover:opacity-100'
                        )}
                        title="Copy code"
                      >
                        {copiedCode === codeString ? (
                          <Check size={14} className="text-green-400" />
                        ) : (
                          <Copy size={14} className="text-white/70" />
                        )}
                      </button>
                      <SyntaxHighlighter
                        style={vscDarkPlus}
                        language={match[1]}
                        PreTag="div"
                        customStyle={{
                          margin: 0,
                          borderRadius: '8px',
                          fontSize: '13px',
                        }}
                      >
                        {codeString}
                      </SyntaxHighlighter>
                    </div>
                  );
                },
                p({ children }) {
                  return <p className="mb-2 last:mb-0">{children}</p>;
                },
                // Image rendering
                img({ src, alt }) {
                  if (!src) return null;
                  const normalizedSrc = normalizeMediaUrl(src);

                  // Check if this might be a video
                  if (isVideoUrl(src)) {
                    return (
                      <div className="relative group my-3">
                        <video
                          src={normalizedSrc}
                          className="max-w-full rounded-lg border border-white/10 cursor-pointer hover:opacity-90 transition-opacity"
                          style={{ maxHeight: '300px' }}
                          controls
                          preload="metadata"
                        />
                        {onMediaClick && (
                          <button
                            onClick={() => onMediaClick('video', src, alt)}
                            className="absolute top-2 right-2 p-1.5 bg-black/60 hover:bg-black/80 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                            title="Fullscreen"
                          >
                            <Maximize2 size={14} className="text-white" />
                          </button>
                        )}
                      </div>
                    );
                  }

                  return (
                    <div className="relative group my-3">
                      <img
                        src={normalizedSrc}
                        alt={alt || 'Image'}
                        className="max-w-full rounded-lg border border-white/10 cursor-pointer hover:opacity-90 transition-opacity"
                        style={{ maxHeight: '300px', objectFit: 'contain' }}
                        onClick={() => onMediaClick?.('image', src, alt)}
                        onError={(e) => {
                          // Hide broken images
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                      {onMediaClick && (
                        <button
                          onClick={() => onMediaClick('image', src, alt)}
                          className="absolute top-2 right-2 p-1.5 bg-black/60 hover:bg-black/80 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                          title="Fullscreen"
                        >
                          <Maximize2 size={14} className="text-white" />
                        </button>
                      )}
                    </div>
                  );
                },
                // Video tag support (for direct video markdown)
                video({ src }) {
                  if (!src) return null;
                  return (
                    <div className="relative group my-3">
                      <video
                        src={normalizeMediaUrl(src)}
                        className="max-w-full rounded-lg border border-white/10"
                        style={{ maxHeight: '300px' }}
                        controls
                        preload="metadata"
                      />
                      {onMediaClick && (
                        <button
                          onClick={() => onMediaClick('video', src)}
                          className="absolute top-2 right-2 p-1.5 bg-black/60 hover:bg-black/80 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                          title="Fullscreen"
                        >
                          <Maximize2 size={14} className="text-white" />
                        </button>
                      )}
                    </div>
                  );
                },
                // Link handling - open external links safely
                a({ href, children }) {
                  const isExternal = href?.startsWith('http');
                  return (
                    <a
                      href={href}
                      target={isExternal ? '_blank' : undefined}
                      rel={isExternal ? 'noopener noreferrer' : undefined}
                      className="text-blue-400 hover:text-blue-300 underline underline-offset-2"
                    >
                      {children}
                    </a>
                  );
                },
              }}
            >
              {message.content}
            </ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  );
};
