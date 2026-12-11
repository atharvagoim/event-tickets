export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface CompletionRequest {
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  /** Ask the model for a single JSON object. */
  json?: boolean;
}

/** The one LLM operation this application needs. Production uses Groq; tests use a fake. */
export interface LlmProvider {
  complete(request: CompletionRequest): Promise<string>;
}
