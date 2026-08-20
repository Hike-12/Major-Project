"use client";

import React, { useEffect, useState } from "react";
import {
  IconCheck,
  IconAlertCircle,
  IconInfoCircle,
  IconAlertTriangle,
  IconX,
} from "@tabler/icons-react";
import { toast } from "@/lib/toast";
import type { ToastItem, ToastType } from "@/lib/toast";

interface ToastBadgeConfig {
  icon: React.ComponentType<{ size?: number; stroke?: number; className?: string }>;
  badgeClass: string;
}

const toastConfigs: Record<ToastType, ToastBadgeConfig> = {
  success: {
    icon: IconCheck,
    badgeClass:
      "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-500/20 dark:bg-emerald-950/60 dark:text-emerald-400 dark:ring-emerald-400/30",
  },
  error: {
    icon: IconAlertCircle,
    badgeClass:
      "bg-rose-50 text-rose-600 ring-1 ring-rose-500/20 dark:bg-rose-950/60 dark:text-rose-400 dark:ring-rose-400/30",
  },
  info: {
    icon: IconInfoCircle,
    badgeClass:
      "bg-sky-50 text-sky-600 ring-1 ring-sky-500/20 dark:bg-sky-950/60 dark:text-sky-400 dark:ring-sky-400/30",
  },
  warning: {
    icon: IconAlertTriangle,
    badgeClass:
      "bg-amber-50 text-amber-600 ring-1 ring-amber-500/20 dark:bg-amber-950/60 dark:text-amber-400 dark:ring-amber-400/30",
  },
};

export function Toaster(): React.JSX.Element {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    return toast.subscribe(setToasts);
  }, []);

  if (toasts.length === 0) return <></>;

  return (
    <div
      role="region"
      aria-label="Notifications"
      className="fixed bottom-5 right-5 z-[10002] flex max-w-sm w-full flex-col gap-2.5 pointer-events-none px-4 sm:px-0"
    >
      {toasts.map((item) => {
        const config = toastConfigs[item.type];
        const IconComponent = config.icon;

        return (
          <div
            key={item.id}
            role="status"
            aria-live="polite"
            className="pointer-events-auto group relative flex items-start gap-3 w-full rounded-xl border border-border/80 bg-card/95 p-3.5 pl-3.5 backdrop-blur-xl shadow-[0_8px_30px_rgb(0,0,0,0.08),0_1px_3px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.3)] transition-all duration-200 animate-toast-in hover:border-border hover:shadow-[0_12px_36px_rgb(0,0,0,0.12)]"
          >
            {/* Status glyph badge */}
            <div
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${config.badgeClass} mt-0.5`}
            >
              <IconComponent size={13} stroke={2.4} aria-hidden />
            </div>

            {/* Message content */}
            <div className="flex flex-1 flex-col gap-0.5 min-w-0 pr-1">
              {item.title ? (
                <>
                  <span className="font-heading text-[13px] font-semibold leading-tight tracking-tight text-foreground">
                    {item.title}
                  </span>
                  <p className="text-[12.5px] leading-relaxed text-muted-foreground break-words">
                    {item.message}
                  </p>
                </>
              ) : (
                <p className="text-[13px] font-medium leading-snug text-foreground tracking-[-0.01em] break-words">
                  {item.message}
                </p>
              )}
            </div>

            {/* Subtle dismiss button */}
            <button
              type="button"
              onClick={() => toast.dismiss(item.id)}
              className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-muted-foreground/50 transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              aria-label="Dismiss notification"
            >
              <IconX size={12} stroke={2.2} aria-hidden />
            </button>
          </div>
        );
      })}
    </div>
  );
}
