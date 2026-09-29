"use client";

import { useMutation } from "@tanstack/react-query";
import type {
  AiQueryRequestPayload,
  AiQueryResponsePayload,
} from "../types/ai-query.types";

export function useAiQuery() {
  return useMutation<AiQueryResponsePayload, Error, AiQueryRequestPayload>({
    mutationFn: async (
      payload: AiQueryRequestPayload,
    ): Promise<AiQueryResponsePayload> => {
      const res = await fetch("/api/ai/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to process query.");
      }
      return json.data as AiQueryResponsePayload;
    },
  });
}
