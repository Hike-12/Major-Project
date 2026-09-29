"use client";

import React, { useState, useRef } from "react";
import {
  IconSparkles,
  IconSend,
  IconLoader2,
  IconDatabase,
  IconTrash,
  IconBulb,
} from "@tabler/icons-react";
import { useAiQuery } from "../hooks/useAiQuery";
import type { AiQueryMessage } from "../types/ai-query.types";

const PRESET_QUESTIONS = [
  "How many beneficiaries were assisted this month?",
  "Which resources have low stock runway?",
  "Are there nearby donations recommended for us?",
  "Summarize our recent distribution activity",
];

interface AskResourceBridgeWidgetProps {
  ngoId?: string;
  defaultExpanded?: boolean;
}

export function AskResourceBridgeWidget({
  ngoId,
  defaultExpanded = false,
}: AskResourceBridgeWidgetProps): React.JSX.Element {
  const [isOpen, setIsOpen] = useState(defaultExpanded);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<AiQueryMessage[]>([]);
  const messageCounter = useRef(0);

  const aiQuery = useAiQuery();

  const handleSend = async (queryText?: string) => {
    const textToSend = queryText || question;
    if (!textToSend.trim() || aiQuery.isPending) return;

    messageCounter.current += 1;
    const userMsg: AiQueryMessage = {
      id: `user-msg-${messageCounter.current}`,
      role: "user",
      content: textToSend.trim(),
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setQuestion("");

    const conversationHistory = messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    try {
      const response = await aiQuery.mutateAsync({
        question: textToSend.trim(),
        ngoId,
        conversationHistory,
      });

      messageCounter.current += 1;
      const assistantMsg: AiQueryMessage = {
        id: `assistant-msg-${messageCounter.current}`,
        role: "assistant",
        content: response.answer,
        createdAt: response.generatedAt,
        toolsUsed: response.toolsUsed,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: unknown) {
      messageCounter.current += 1;
      const errorMsg: AiQueryMessage = {
        id: `err-msg-${messageCounter.current}`,
        role: "assistant",
        content:
          err instanceof Error
            ? err.message
            : "Failed to answer query. Please check your network connection.",
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    }
  };

  const handleClear = () => {
    setMessages([]);
  };

  return (
    <section
      aria-label="Ask ResourceBridge Assistant"
      className="rounded-xl border border-primary/20 bg-card shadow-xs overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-linear-to-r from-primary/10 via-primary/5 to-transparent border-b border-border/60">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-primary text-primary-foreground shadow-2xs">
            <IconSparkles size={16} />
          </div>
          <div>
            <h3 className="font-heading text-sm font-bold text-foreground">
              Ask ResourceBridge
            </h3>
            <p className="text-xs text-muted-foreground">
              Conversational analytics grounded in verified platform data.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              className="p-1.5 rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground text-xs hover:bg-muted transition-colors"
              title="Clear conversation"
            >
              <IconTrash size={14} />
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className="rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-semibold text-foreground hover:bg-muted transition-colors"
          >
            {isOpen ? "Collapse" : "Open Assistant"}
          </button>
        </div>
      </div>

      {/* Expanded Chat Body */}
      {isOpen && (
        <div className="p-4 space-y-4">
          {/* Preset Prompts (if chat is empty) */}
          {messages.length === 0 && (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground flex items-center gap-1 font-medium">
                <IconBulb size={13} className="text-primary" />
                Quick suggestions:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {PRESET_QUESTIONS.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => void handleSend(preset)}
                    className="text-left text-xs bg-muted/60 hover:bg-muted text-foreground/90 border border-border/70 rounded-lg px-2.5 py-1.5 transition-colors"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Messages Thread */}
          {messages.length > 0 && (
            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col space-y-1 ${
                    msg.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`rounded-xl px-3.5 py-2.5 text-xs max-w-[85%] leading-relaxed ${
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground font-medium rounded-tr-none shadow-2xs"
                        : "bg-muted/70 text-foreground border border-border/80 rounded-tl-none shadow-2xs"
                    }`}
                  >
                    {msg.content}
                  </div>

                  {msg.toolsUsed && msg.toolsUsed.length > 0 && (
                    <div className="flex items-center gap-1 text-[10px] text-muted-foreground pl-1">
                      <IconDatabase size={11} className="text-primary" />
                      <span>Grounded via: {msg.toolsUsed.join(", ")}</span>
                    </div>
                  )}
                </div>
              ))}

              {aiQuery.isPending && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground italic pl-1 animate-pulse">
                  <IconLoader2 size={14} className="animate-spin text-primary" />
                  <span>Querying verified analytics engine...</span>
                </div>
              )}
            </div>
          )}

          {/* Input Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
            className="flex items-center gap-2 pt-2 border-t border-border/50"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask a question about distributions, inventory, or donations..."
              disabled={aiQuery.isPending}
              className="flex-1 rounded-lg border border-border bg-card px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-1 focus:ring-primary shadow-2xs disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!question.trim() || aiQuery.isPending}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50 shadow-2xs"
            >
              {aiQuery.isPending ? (
                <IconLoader2 size={14} className="animate-spin" />
              ) : (
                <IconSend size={14} />
              )}
              <span>Ask</span>
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
