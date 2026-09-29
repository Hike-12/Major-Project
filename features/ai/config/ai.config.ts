/**
 * Centralized configuration for AI & LLM Intelligence.
 * Strictly bound to Groq with qwen/qwen3.8-27b.
 */

export const AI_CONFIG = {
  PROVIDER: "groq",
  MODEL: "qwen/qwen3.8-27b",
  TIMEOUT_MS: 30000, // 30 second timeout
  MAX_OUTPUT_TOKENS: {
    SUMMARY: 1024,
    QUERY: 1536,
    EXTRACTION: 512,
  },
  TEMPERATURE: {
    STRUCTURED: 0.1, // High determinism for structured summaries
    CONVERSATIONAL: 0.2, // Low variance for grounded analytics Q&A
  },
  REASONING_EFFORT: "low" as const, // Minimal reasoning overhead for fast operational summaries
  RATE_LIMIT: {
    MAX_REQUESTS_PER_MINUTE: 15,
    WINDOW_MS: 60000,
  },
} as const;
