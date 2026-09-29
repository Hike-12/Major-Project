import type { IAiProvider } from "../types/ai-provider.types";
import { GroqProvider } from "./groq.provider";
import { MockAiProvider } from "./mock.provider";

export * from "./ai-provider.interface";
export * from "./groq.provider";
export * from "./mock.provider";

let defaultProvider: IAiProvider | null = null;

export function getAiProvider(forceMock = false): IAiProvider {
  if (
    forceMock ||
    process.env.NODE_ENV === "test" ||
    process.env.USE_MOCK_AI === "true"
  ) {
    return new MockAiProvider();
  }

  if (process.env.GROQ_API_KEY) {
    if (!defaultProvider || defaultProvider.providerName !== "groq") {
      defaultProvider = new GroqProvider();
    }
    return defaultProvider;
  }

  // Fallback to mock provider in development if no API key is set, or return mock
  return new MockAiProvider();
}
