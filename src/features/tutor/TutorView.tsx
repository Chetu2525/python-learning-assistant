import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import {
  Bot,
  Loader2,
  MessageSquare,
  Plus,
  RefreshCw,
  Send,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { MessageContent } from './MessageContent';
import { checkTutorHealth, sendTutorMessage } from './tutorClient';
import { SUGGESTED_PROMPTS } from './tutorPrompts';
import {
  createConversation,
  createMessageId,
  deriveConversationTitle,
  loadTutorConversations,
  saveTutorConversations,
} from './tutorStorage';
import type { TutorConversation, TutorHealthStatus, TutorMessage } from './types';

function formatShortTimestamp(isoString: string): string {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  return `${days}d ago`;
}

export function TutorView() {
  const [conversations, setConversations] = useState<TutorConversation[]>(() =>
    loadTutorConversations(),
  );
  const [activeId, setActiveId] = useState<string>(
    () => loadTutorConversations()[0]?.id ?? '',
  );
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [showMobileList, setShowMobileList] = useState(false);
  const [health, setHealth] = useState<TutorHealthStatus>({
    mode: 'checking',
    model: 'qwen2.5-coder:3b',
    message: 'Checking local Ollama connection...',
    ollamaReachable: false,
    modelInstalled: false,
  });

  const feedRef = useRef<HTMLDivElement | null>(null);

  // Sync activeId if conversations list was recreated
  const activeConversation = useMemo(
    () => conversations.find((conv) => conv.id === activeId) ?? conversations[0],
    [conversations, activeId],
  );

  // Persist conversations in dedicated localStorage key: pypilot:tutor-chats:v1
  useEffect(() => {
    saveTutorConversations(conversations);
  }, [conversations]);

  // Check Ollama proxy status on mount
  const refreshHealth = async () => {
    setHealth((prev) => ({ ...prev, mode: 'checking' }));
    const next = await checkTutorHealth();
    setHealth(next);
  };

  useEffect(() => {
    void refreshHealth();
  }, []);

  // Scroll feed to latest message
  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [activeConversation?.messages.length, isSending]);

  const handleNewChat = () => {
    const fresh = createConversation();
    setConversations((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
    setInput('');
    setShowMobileList(false);
  };

  const handleSelectConversation = (convId: string) => {
    setActiveId(convId);
    setShowMobileList(false);
  };

  const handleDeleteConversation = (convId: string) => {
    setConversations((prev) => {
      const remaining = prev.filter((conv) => conv.id !== convId);
      if (remaining.length === 0) {
        const replacement = createConversation();
        setActiveId(replacement.id);
        return [replacement];
      }
      if (activeId === convId) {
        setActiveId(remaining[0].id);
      }
      return remaining;
    });
  };

  const submitPrompt = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isSending || !activeConversation) return;

    const targetId = activeConversation.id;
    const now = new Date().toISOString();
    const userMessage: TutorMessage = {
      id: createMessageId('user'),
      role: 'user',
      content: trimmed,
      createdAt: now,
    };

    const isFirstUserMessage = !activeConversation.messages.some(
      (msg) => msg.role === 'user',
    );
    const updatedHistory = [...activeConversation.messages, userMessage];

    setInput('');
    setIsSending(true);
    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === targetId
          ? {
              ...conv,
              title: isFirstUserMessage ? deriveConversationTitle(trimmed) : conv.title,
              messages: updatedHistory,
              updatedAt: now,
            }
          : conv,
      ),
    );

    const reply = await sendTutorMessage(updatedHistory);

    const assistantMessage: TutorMessage = {
      id: createMessageId('assistant'),
      role: 'assistant',
      content: reply.content,
      createdAt: new Date().toISOString(),
      source: reply.source,
      model: reply.model,
    };

    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === targetId
          ? {
              ...conv,
              messages: [...conv.messages, assistantMessage],
              updatedAt: assistantMessage.createdAt,
            }
          : conv,
      ),
    );

    if (reply.fellBackOffline && health.mode === 'ollama') {
      setHealth((prev) => ({
        ...prev,
        mode: 'offline',
        ollamaReachable: false,
        modelInstalled: false,
        message: 'Lost connection to local Ollama. Using Offline Helper Mode.',
      }));
    }

    setIsSending(false);
  };

  const handleComposerKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      void submitPrompt(input);
    }
  };

  const statusLabel =
    health.mode === 'ollama'
      ? `Ollama Local • ${health.model}`
      : health.mode === 'checking'
        ? 'Checking Ollama...'
        : 'Offline Helper Mode';

  const statusColor =
    health.mode === 'ollama'
      ? 'text-success'
      : health.mode === 'checking'
        ? 'text-secondary'
        : 'text-warning';

  return (
    <div className="flex flex-col gap-6">
      {/* Header matching Stitch */}
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-[28px] leading-9 font-bold tracking-[-0.25px] text-on-surface">
            AI Python Tutor
          </h1>
          <p className="font-body text-sm leading-[21px] text-on-surface-variant">
            Friendly, step-by-step explanations with syntax-highlighted Python examples.
          </p>
        </div>

        {/* Mobile/Tablet Conversation Toggle */}
        <button
          type="button"
          onClick={() => setShowMobileList((prev) => !prev)}
          className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-lg border border-outline-variant/40 bg-surface-container-high px-3.5 py-2 font-label text-xs font-medium text-on-surface lg:hidden"
        >
          <MessageSquare className="h-4 w-4 text-primary" aria-hidden="true" />
          <span>
            {showMobileList
              ? 'Hide Conversations'
              : `Conversations (${conversations.length})`}
          </span>
        </button>
      </header>

      {/* Split Layout matching Stitch */}
      <section className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
        {/* Conversation History Sidebar */}
        <aside
          className={`${
            showMobileList ? 'flex' : 'hidden'
          } flex-col gap-4 rounded-lg border border-outline-variant/40 bg-surface-container-low/80 p-4 backdrop-blur-md lg:col-span-4 lg:flex`}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-title text-base leading-6 font-semibold text-on-surface">
              Conversations
            </h2>
            <button
              type="button"
              onClick={handleNewChat}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-primary-container px-2.5 py-1.5 font-label text-xs font-medium text-on-primary-container transition-colors hover:bg-primary hover:text-on-primary"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New Chat</span>
            </button>
          </div>

          <div className="flex max-h-[420px] flex-col gap-1.5 overflow-y-auto pr-0.5">
            {conversations.map((conv) => {
              const isActive = conv.id === activeConversation?.id;
              const messageCount = conv.messages.length;

              return (
                <div
                  key={conv.id}
                  className={`group flex items-start justify-between gap-2 rounded-md border p-3 transition-colors duration-120 ease-out ${
                    isActive
                      ? 'border-primary/40 bg-surface-container'
                      : 'border-transparent hover:bg-surface-container'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectConversation(conv.id)}
                    className="flex min-w-0 flex-1 cursor-pointer flex-col gap-0.5 text-left"
                  >
                    <span className="truncate font-title text-sm leading-5 font-semibold text-on-surface">
                      {conv.title}
                    </span>
                    <span className="font-body text-xs leading-[18px] text-on-surface-variant tabular-nums">
                      {isActive ? 'Active • ' : ''}
                      {messageCount} {messageCount === 1 ? 'msg' : 'msgs'} •{' '}
                      {formatShortTimestamp(conv.updatedAt)}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteConversation(conv.id)}
                    aria-label={`Delete conversation ${conv.title}`}
                    title="Delete conversation"
                    className="shrink-0 cursor-pointer rounded p-1 text-outline opacity-70 transition hover:bg-error-container/30 hover:text-error hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Local Setup Hint (honest status) */}
          <div className="mt-auto rounded-md border border-outline-variant/30 bg-surface-container-lowest/70 p-3 text-xs leading-[18px] text-on-surface-variant">
            <div className="flex items-center justify-between gap-2">
              <span className={`font-label font-medium ${statusColor}`}>{statusLabel}</span>
              <button
                type="button"
                onClick={() => void refreshHealth()}
                className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 font-label text-[11px] text-secondary hover:bg-surface-container-high"
                title="Re-check local Ollama connection"
              >
                <RefreshCw
                  className={`h-3 w-3 ${health.mode === 'checking' ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>Check</span>
              </button>
            </div>
            <p className="mt-1 text-[11px] text-outline">{health.message}</p>
          </div>
        </aside>

        {/* Chat Panel */}
        <div className="flex min-h-[560px] flex-col justify-between overflow-hidden rounded-lg border border-outline-variant/40 bg-surface-container-low/80 backdrop-blur-md lg:col-span-8">
          {/* Chat Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant/30 px-5 py-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-container text-on-primary-container">
                <Bot className="h-[18px] w-[18px]" aria-hidden="true" />
              </div>
              <div>
                <p className="font-title text-sm leading-5 font-semibold text-on-surface">
                  PyLearn Tutor
                </p>
                <p
                  className={`inline-flex items-center gap-1 font-body text-xs leading-[18px] ${statusColor}`}
                >
                  {health.mode === 'offline' && (
                    <WifiOff className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>{statusLabel}</span>
                </p>
              </div>
            </div>

            <span className="rounded-full border border-outline-variant/40 bg-surface-container-lowest px-2.5 py-0.5 font-code text-[11px] text-on-surface-variant">
              Model: {health.model}
            </span>
          </div>

          {/* Messages Feed */}
          <div
            ref={feedRef}
            className="flex flex-1 flex-col gap-4 overflow-y-auto p-5 sm:max-h-[460px] sm:p-6"
          >
            {activeConversation?.messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={
                    isUser
                      ? 'max-w-[90%] self-end rounded-lg bg-primary-container px-4 py-3 sm:max-w-lg'
                      : 'flex max-w-[95%] flex-col gap-2 self-start rounded-lg border border-outline-variant/40 bg-surface-container p-4 sm:max-w-2xl'
                  }
                >
                  <MessageContent content={msg.content} isUser={isUser} />
                  {!isUser && msg.source && (
                    <span className="font-label text-[10px] tracking-wide text-outline uppercase">
                      {msg.source === 'ollama'
                        ? `Ollama Local • ${msg.model ?? health.model}`
                        : 'Offline Helper Mode'}
                    </span>
                  )}
                </div>
              );
            })}

            {isSending && (
              <div className="inline-flex w-fit items-center gap-2 self-start rounded-lg border border-outline-variant/40 bg-surface-container px-4 py-3 font-body text-sm text-secondary">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Thinking...</span>
              </div>
            )}
          </div>

          {/* Suggested Prompts + Multiline Code Composer */}
          <div className="flex flex-col gap-3 border-t border-outline-variant/30 bg-surface-container-lowest/60 p-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {SUGGESTED_PROMPTS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={isSending}
                  onClick={() => void submitPrompt(item.prompt)}
                  className="cursor-pointer rounded-full border border-outline-variant/40 bg-surface-container-high px-3 py-1 font-label text-xs leading-3.5 font-medium text-on-surface-variant transition-colors hover:border-primary/50 hover:text-on-surface disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {item.label}
                </button>
              ))}
            </div>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                void submitPrompt(input);
              }}
              className="flex flex-col gap-2 sm:flex-row sm:items-end"
            >
              <label className="sr-only" htmlFor="tutor-input">
                Ask a Python question or paste code
              </label>
              <textarea
                id="tutor-input"
                rows={3}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleComposerKeyDown}
                placeholder="Ask a Python question, paste code to explain, or share an error message... (Ctrl+Enter to send)"
                className="min-h-[76px] flex-1 resize-y rounded-lg border border-outline-variant/60 bg-surface-container-lowest px-3.5 py-2.5 font-code text-xs leading-[19px] text-on-surface placeholder:font-body placeholder:text-outline focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              />
              <button
                type="submit"
                disabled={isSending || !input.trim()}
                className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-primary-container px-4 font-label text-sm leading-5 font-medium text-on-primary-container transition-colors duration-120 ease-out hover:bg-primary hover:text-on-primary disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send className="h-[18px] w-[18px]" aria-hidden="true" />
                <span>Send</span>
              </button>
            </form>

            <p className="font-body text-[11px] text-outline">
              Press <code className="font-code text-on-surface-variant">Ctrl+Enter</code> to send •{' '}
              <code className="font-code text-on-surface-variant">Enter</code> for a new line •
              Saved in <code className="font-code text-on-surface-variant">localStorage</code>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
