import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { getAiProvider } from "../providers";
import {
  AI_SYSTEM_PROMPT,
  sanitizeTextForAi,
  wrapUntrustedData,
} from "./ai-redaction.service";
import {
  ANALYTICS_TOOL_DEFINITIONS,
  executeAnalyticsTool,
  type ToolExecutionContext,
} from "../tools/analytics-tool-registry";
import type { AiMessage, ToolCompletionResult } from "../types/ai-provider.types";
import type {
  AiQueryRequestPayload,
  AiQueryResponsePayload,
} from "../types/ai-query.types";

const MAX_TOOL_TURNS = 3;

/**
 * Natural language analytics assistant ("Ask ResourceBridge") powered by Qwen 3.8 and read-only tools.
 */
export async function executeAiAnalyticsQuery(
  supabase: SupabaseClient<Database>,
  request: AiQueryRequestPayload,
  userContext: {
    userId: string;
    ngoId?: string;
    isPlatformAdmin: boolean;
  },
): Promise<AiQueryResponsePayload> {
  const { question, conversationHistory } = request;
  const { ngoId, isPlatformAdmin } = userContext;

  const toolContext: ToolExecutionContext = {
    supabase,
    ngoId,
    isPlatformAdmin,
  };

  const provider = getAiProvider();
  if (!provider.isAvailable) {
    return {
      answer:
        "The AI assistant is temporarily unavailable. Please refer directly to the verified metrics charts and reports on your dashboard.",
      toolsUsed: [],
      groundedSources: ["Deterministic Analytics"],
      generatedAt: new Date().toISOString(),
    };
  }

  // Construct message thread
  const messages: AiMessage[] = [
    {
      role: "system",
      content: `${AI_SYSTEM_PROMPT}

You are 'Ask ResourceBridge', an operational analytics assistant.
When users ask questions about relief distribution, intake, donations, inventory, stockouts, or beneficiaries, call the appropriate analytics tool to fetch real verified data.

After calling a tool, explain the exact findings in a clear, professional, and concise tone. Mention the observation window and relevant category. Never fabricate numbers.`,
    },
  ];

  if (conversationHistory && conversationHistory.length > 0) {
    for (const msg of conversationHistory.slice(-4)) {
      messages.push({
        role: msg.role,
        content: sanitizeTextForAi(msg.content),
      });
    }
  }

  const sanitizedQuestion = sanitizeTextForAi(question);
  messages.push({
    role: "user",
    content: `User Inquiry: ${sanitizedQuestion}`,
  });

  const toolsUsed: string[] = [];
  let currentTurn = 0;
  let finalAnswer: string | null = null;

  while (currentTurn < MAX_TOOL_TURNS) {
    currentTurn += 1;

    const completion: ToolCompletionResult = await provider.generateWithTools({
      messages,
      tools: ANALYTICS_TOOL_DEFINITIONS,
    });

    if (completion.toolCalls && completion.toolCalls.length > 0) {
      for (const tc of completion.toolCalls) {
        const toolName = tc.function.name;
        toolsUsed.push(toolName);

        const execResult = await executeAnalyticsTool(
          toolName,
          tc.function.arguments,
          toolContext,
        );

        // Append assistant message calling tool
        messages.push({
          role: "assistant",
          content: completion.content || "",
          tool_calls: completion.toolCalls,
        });

        // Append tool execution result
        messages.push({
          role: "tool",
          name: toolName,
          tool_call_id: tc.id,
          content: wrapUntrustedData(
            execResult.data || { error: execResult.error },
            "TOOL_RESULT",
          ),
        });
      }
    } else {
      finalAnswer = completion.content;
      break;
    }
  }

  // If loop exhausted without terminal content, request final summarization
  if (!finalAnswer) {
    const finalComp = await provider.generateWithTools({
      messages: [
        ...messages,
        {
          role: "user",
          content:
            "Summarize the final analytics answer clearly and concisely based on the data retrieved above.",
        },
      ],
      tools: [], // No further tool calls allowed in terminal turn
    });
    finalAnswer =
      finalComp.content ||
      "Unable to retrieve a conclusive answer. Please inspect the operational dashboard for verified records.";
  }

  return {
    answer: finalAnswer,
    toolsUsed: Array.from(new Set(toolsUsed)),
    groundedSources: toolsUsed.length > 0 ? toolsUsed : ["ResourceBridge Analytics"],
    generatedAt: new Date().toISOString(),
  };
}
