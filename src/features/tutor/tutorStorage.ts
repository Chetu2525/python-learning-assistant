import type { TutorConversation, TutorMessage } from './types';

export const TUTOR_STORAGE_KEY = 'pypilot:tutor-chats:v1';

const WELCOME_CONTENT = `Hi! I am your **PyLearn Tutor**. Ask me any beginner Python question, paste code you want explained, or share an error message so we can debug it step by step.

Try one of the suggested prompts below, or paste a snippet directly into the box.`;

export function createMessageId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function createWelcomeMessage(): TutorMessage {
  return {
    id: createMessageId('assistant'),
    role: 'assistant',
    content: WELCOME_CONTENT,
    createdAt: new Date().toISOString(),
  };
}

export function createConversation(title = 'New Chat'): TutorConversation {
  const now = new Date().toISOString();
  return {
    id: createMessageId('chat'),
    title,
    messages: [createWelcomeMessage()],
    createdAt: now,
    updatedAt: now,
  };
}

export function deriveConversationTitle(prompt: string): string {
  const firstLine = prompt
    .split('\n')
    .map((line) => line.trim())
    .find((line) => line.length > 0);
  if (!firstLine) return 'New Chat';
  const cleaned = firstLine.replace(/\s+/g, ' ');
  return cleaned.length > 42 ? `${cleaned.slice(0, 39)}...` : cleaned;
}

function isValidMessage(value: unknown): value is TutorMessage {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<TutorMessage>;
  return (
    typeof candidate.id === 'string' &&
    (candidate.role === 'user' || candidate.role === 'assistant') &&
    typeof candidate.content === 'string' &&
    typeof candidate.createdAt === 'string'
  );
}

function isValidConversation(value: unknown): value is TutorConversation {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<TutorConversation>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.title === 'string' &&
    typeof candidate.createdAt === 'string' &&
    typeof candidate.updatedAt === 'string' &&
    Array.isArray(candidate.messages)
  );
}

export function loadTutorConversations(): TutorConversation[] {
  if (typeof window === 'undefined') {
    return [createConversation()];
  }

  try {
    const raw = window.localStorage.getItem(TUTOR_STORAGE_KEY);
    if (!raw) return [createConversation()];

    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [createConversation()];

    const valid = parsed
      .filter(isValidConversation)
      .map((conv) => ({
        ...conv,
        messages: conv.messages.filter(isValidMessage),
      }));

    return valid.length > 0 ? valid : [createConversation()];
  } catch {
    return [createConversation()];
  }
}

export function saveTutorConversations(conversations: TutorConversation[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TUTOR_STORAGE_KEY, JSON.stringify(conversations));
  } catch {
    // Ignore storage quota or private-mode errors gracefully.
  }
}
