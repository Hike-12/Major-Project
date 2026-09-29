export interface AiQueryMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  toolsUsed?: string[];
}

export interface AiQueryRequestPayload {
  question: string;
  ngoId?: string;
  conversationHistory?: Array<{
    role: "user" | "assistant";
    content: string;
  }>;
}

export interface AiQueryResponsePayload {
  answer: string;
  toolsUsed: string[];
  groundedSources: string[];
  generatedAt: string;
}
