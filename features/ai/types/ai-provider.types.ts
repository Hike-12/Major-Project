export interface AiMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
  name?: string;
  tool_call_id?: string;
  tool_calls?: AiToolCall[];
}

export interface AiToolFunctionParameterProperty {
  type: string;
  description?: string;
  enum?: string[];
}

export interface AiToolDefinition {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: {
      type: "object";
      properties: Record<string, AiToolFunctionParameterProperty>;
      required?: string[];
      additionalProperties?: boolean;
    };
  };
}

export interface AiToolCall {
  id: string;
  type: "function";
  function: {
    name: string;
    arguments: string; // JSON string
  };
}

export interface StructuredCompletionOptions {
  messages: AiMessage[];
  jsonSchema: {
    name: string;
    strict: boolean;
    schema: Record<string, unknown>;
  };
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
}

export interface ToolCompletionOptions {
  messages: AiMessage[];
  tools: AiToolDefinition[];
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
}

export interface ToolCompletionResult {
  content: string | null;
  toolCalls?: AiToolCall[];
  finishReason: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

export interface IAiProvider {
  readonly providerName: string;
  readonly isAvailable: boolean;

  generateStructured<T>(options: StructuredCompletionOptions): Promise<T>;
  generateWithTools(options: ToolCompletionOptions): Promise<ToolCompletionResult>;
}
