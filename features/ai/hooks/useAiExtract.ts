"use client";

import { useMutation } from "@tanstack/react-query";
import type {
  ExtractRequestPayload,
  ExtractResponsePayload,
} from "../types/ai-extract.types";

export function useAiExtract() {
  return useMutation<ExtractResponsePayload, Error, ExtractRequestPayload>({
    mutationFn: async (
      payload: ExtractRequestPayload,
    ): Promise<ExtractResponsePayload> => {
      const res = await fetch("/api/ai/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to extract donation details.");
      }
      return json.data as ExtractResponsePayload;
    },
  });
}
