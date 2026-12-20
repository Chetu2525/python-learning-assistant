export type TutorRole = 'user' | 'assistant';

export type TutorSource = 'ollama' | 'offline';

export interface TutorMessage {
  id: string;
  role: TutorRole;
  content: string;
  createdAt: string;
  source?: TutorSource;
  model?: string;
}

export interface TutorConversation {
  id: string;
  title: string;
  messages: TutorMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface TutorHealthStatus {
  mode: 'checking' | 'ollama' | 'offline';
  model: string;
  message: string;
  ollamaReachable: boolean;
  modelInstalled: boolean;
}
