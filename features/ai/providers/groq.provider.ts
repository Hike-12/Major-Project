import Groq from "groq-sdk";
import { AI_CONFIG } from "../config/ai.config";
import type {
  IAiProvider,
  StructuredCompletionOptions,
  ToolCompletionOptions,
  ToolCompletionResult,
} from "../types/ai-provider.types";

export class GroqProvider implements IAiProvider {
  readonly providerName = "groq";
  private client: Groq | null = null;
  private readonly apiKey: string | undefined;

  constructor(apiKey?: string) {
    this.apiKey = apiKey || process.env.GROQ_API_KEY;
    if (this.apiKey) {
      this.client = new Groq({ apiKey: this.apiKey });
    }
  }

  get isAvailable(): boolean {
    return Boolean(this.client && this.apiKey);
  }

  private getClient(): Groq {
    if (!this.client) {
      throw new Error(
        "Groq AI provider is not configured. GROQ_API_KEY environment variable is missing.",
      );
    }
    return this.client;
  }

  /**
   * Generates a strict structured JSON output using Groq Structured Outputs.
   */
  async generateStructured<T>(options: StructuredCompletionOptions): Promise<T> {
    const client = this.getClient();
    const timeoutMs = options.timeoutMs ?? AI_CONFIG.TIMEOUT_MS;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const groqStructuredMessages = options.messages.map((m) => {
        if (m.role === "system") {
          return { role: "system" as const, content: m.content };
        }
        if (m.role === "assistant") {
          return { role: "assistant" as const, content: m.content };
        }
        return { role: "user" as const, content: m.content };
      });

      const response = await client.chat.completions.create(
        {
          model: AI_CONFIG.MODEL,
          messages: groqStructuredMessages,
          response_format: {
            type: "json_schema",
            json_schema: {
              name: options.jsonSchema.name,
              strict: options.jsonSchema.strict,
              schema: options.jsonSchema.schema,
            },
          },
          temperature: options.temperature ?? AI_CONFIG.TEMPERATURE.STRUCTURED,
          max_completion_tokens: options.maxTokens ?? AI_CONFIG.MAX_OUTPUT_TOKENS.SUMMARY,
        },
        { signal: controller.signal },
      );

      const rawContent = response.choices[0]?.message?.content;
      if (!rawContent) {
        throw new Error("Empty structured response returned from Groq model.");
      }

      return JSON.parse(rawContent) as T;
    } catch (error: unknown) {
      if (error instanceof Error && error.name === "AbortError") {
        throw new Error(`Groq request timed out after ${timeoutMs}ms.`);
      }
      throw error;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Generates an assistant response supporting allowlisted read-only tool calling.
   */
  async generateWithTools(options: ToolCompletionOptions): Promise<ToolCompletionResult> {
    const client = this.getClient();
    const timeoutMs = options.timeoutMs ?? AI_CONFIG.TIMEOUT_MS;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const groqMessages = options.messages.map((m) => {
        if (m.role === "tool") {
          return {
            role: "tool" as const,
            content: m.content,
            tool_call_id: m.tool_call_id || "tool_call_unknown",
          };
        }
        if (m.role === "assistant" && m.tool_calls && m.tool_calls.length > 0) {
          return {
            role: "assistant" as const,
            content: m.content || "",
            tool_calls: m.tool_calls.map((tc) => ({
              id: tc.id,
              type: "function" as const,
              function: {
                name: tc.function.name,
                arguments: tc.function.arguments,
              },
            })),
          };
        }
        return {
          role: m.role,
          content: m.content,
        };
      });

      const response = await client.chat.completions.create(
        {
          model: AI_CONFIG.MODEL,
          messages: groqMessages,
          tools: options.tools.map((t) => ({
            type: "function",
            function: {
              name: t.function.name,
              description: t.function.description,
              parameters: t.function.parameters,
            },
          })),
          tool_choice: "auto",
          temperature: options.temperature ?? AI_CONFIG.TEMPERATURE.CONVERSATIONAL,
          max_completion_tokens: options.maxTokens ?? AI_CONFIG.MAX_OUTPUT_TOKENS.QUERY,
        },
        { signal: controller.signal },
      );

      const choice = response.choices[0];
      if (!choice) {
        throw new Error("No completion choice returned from Groq.");
      }

      return {
        content: choice.message?.content || null,
        toolCalls: choice.message?.tool_calls?.map((tc) => ({
          id: tc.id,
          type: "function" as const,
          function: {
            name: tc.function.name,
            arguments: tc.function.arguments,
          },
        })),
        finishReason: choice.finish_reason || "stop",
        usage: response.usage
          ? {
              promptTokens: response.usage.prompt_tokens,
              completionTokens: response.usage.completion_tokens,
              totalTokens: response.usage.total_tokens,
            }
          : undefined,
      };
    } catch (error: unknown) {
      if (error instanceof Error && error.name === "AbortError") {
        throw new Error(`Groq tool query timed out after ${timeoutMs}ms.`);
      }
      throw error;
    } finally {
      clearTimeout(timeoutId);
    }
  }
}
