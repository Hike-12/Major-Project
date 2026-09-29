import type {
  IAiProvider,
  StructuredCompletionOptions,
  ToolCompletionOptions,
  ToolCompletionResult,
} from "../types/ai-provider.types";

export class MockAiProvider implements IAiProvider {
  readonly providerName = "mock";
  readonly isAvailable = true;

  async generateStructured<T>(options: StructuredCompletionOptions): Promise<T> {
    const schemaName = options.jsonSchema.name;

    if (schemaName === "executive_summary_response") {
      const mockSummary = {
        overview:
          "Operational activity remains stable across donation intake and distribution channels. Active inventory buffers provide adequate coverage for registered relief programs.",
        highlights: [
          "Consistent donation receipt turnaround across primary food categories.",
          "High beneficiary assistance coverage in active relief clusters.",
        ],
        operationalBottlenecks: [
          "Identified low stock runway in perishable produce batches requiring replenishment.",
        ],
        recommendedActions: [
          "Claim nearby active food donations within the 10km radius.",
          "Coordinate upcoming weekend volunteer drives for relief distributions.",
        ],
        limitations: [
          "Summary generated based on deterministic 30-day transactional snapshot.",
        ],
      };
      return mockSummary as T;
    }

    if (schemaName === "donation_text_extraction") {
      const mockExtraction = {
        suggestedTitle: "Assorted Food Supplies",
        suggestedCategory: "FOOD",
        extractedQuantity: 25,
        extractedUnit: "kg",
        estimatedExpiryHours: 48,
        specialInstructions: "Keep refrigerated until distribution",
        confidence: "HIGH",
        extractedNotes: ["Fresh items", "Suitable for immediate relief intake"],
      };
      return mockExtraction as T;
    }

    throw new Error(`MockAiProvider has no fixture for schema: ${schemaName}`);
  }

  async generateWithTools(options: ToolCompletionOptions): Promise<ToolCompletionResult> {
    const lastUserMessage =
      [...options.messages].reverse().find((m) => m.role === "user")?.content || "";

    // If last message was a tool response, produce a grounded final answer
    const toolMsg = options.messages.find((m) => m.role === "tool");
    if (toolMsg) {
      return {
        content: `Based on your organization's analytics records, total recorded distributions in the selected window stand at verified operational levels.`,
        finishReason: "stop",
        usage: { promptTokens: 100, completionTokens: 40, totalTokens: 140 },
      };
    }

    // Simulate tool call for analytics inquiries
    if (
      lastUserMessage.toLowerCase().includes("beneficiar") ||
      lastUserMessage.toLowerCase().includes("help") ||
      lastUserMessage.toLowerCase().includes("how many")
    ) {
      return {
        content: null,
        toolCalls: [
          {
            id: "call_mock_ngo_summary",
            type: "function",
            function: {
              name: "get_ngo_summary",
              arguments: JSON.stringify({ windowDays: 30 }),
            },
          },
        ],
        finishReason: "tool_calls",
      };
    }

    return {
      content:
        "ResourceBridge deterministic analytics show normal operational throughput. You can ask specific questions about donations, stockout runways, or beneficiary assistance.",
      finishReason: "stop",
      usage: { promptTokens: 50, completionTokens: 30, totalTokens: 80 },
    };
  }
}
