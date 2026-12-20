import { generateOfflineTutorReply } from './offlineHelper';
import type { TutorHealthStatus, TutorMessage, TutorSource } from './types';

const DEFAULT_MODEL = 'qwen2.5-coder:3b';
const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') ?? '';
const HEALTH_TIMEOUT_MS = 3_000;
const CHAT_TIMEOUT_MS = 45_000;

export async function checkTutorHealth(): Promise<TutorHealthStatus> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), HEALTH_TIMEOUT_MS);

  try {
    const response = await fetch(`${API_BASE}/api/health`, {
      method: 'GET',
      signal: controller.signal,
    });

    const data = (await response.json().catch(() => null)) as {
      ok?: boolean;
      model?: string;
      ollamaReachable?: boolean;
      modelInstalled?: boolean;
      message?: string;
    } | null;

    if (response.ok && data?.ok) {
      return {
        mode: 'ollama',
        model: data.model ?? DEFAULT_MODEL,
        message: data.message ?? `Connected to Ollama (${data.model ?? DEFAULT_MODEL}).`,
        ollamaReachable: true,
        modelInstalled: true,
      };
    }

    return {
      mode: 'offline',
      model: data?.model ?? DEFAULT_MODEL,
      message:
        data?.message ??
        `Ollama (${DEFAULT_MODEL}) is unavailable. Running in Offline Helper Mode.`,
      ollamaReachable: Boolean(data?.ollamaReachable),
      modelInstalled: Boolean(data?.modelInstalled),
    };
  } catch {
    return {
      mode: 'offline',
      model: DEFAULT_MODEL,
      message: `Local proxy/Ollama not detected. Running in Offline Helper Mode.`,
      ollamaReachable: false,
      modelInstalled: false,
    };
  } finally {
    window.clearTimeout(timer);
  }
}

export interface TutorReplyResult {
  content: string;
  source: TutorSource;
  model?: string;
  fellBackOffline: boolean;
}

export async function sendTutorMessage(
  messages: TutorMessage[],
): Promise<TutorReplyResult> {
  const latestUserMessage = [...messages].reverse().find((m) => m.role === 'user');
  const fallbackPrompt = latestUserMessage?.content ?? '';

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), CHAT_TIMEOUT_MS);

  try {
    const response = await fetch(`${API_BASE}/api/tutor`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        messages: messages.slice(-12).map((msg) => ({
          role: msg.role,
          content: msg.content,
        })),
      }),
    });

    if (response.ok) {
      const data = (await response.json()) as {
        reply?: string;
        model?: string;
      };
      if (typeof data.reply === 'string' && data.reply.trim().length > 0) {
        return {
          content: data.reply.trim(),
          source: 'ollama',
          model: data.model ?? DEFAULT_MODEL,
          fellBackOffline: false,
        };
      }
    }
  } catch {
    // Gracefully fall back to Offline Helper Mode below.
  } finally {
    window.clearTimeout(timer);
  }

  return {
    content: generateOfflineTutorReply(fallbackPrompt),
    source: 'offline',
    fellBackOffline: true,
  };
}
