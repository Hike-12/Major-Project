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

const icons: Record<
  ToastType,
  React.ComponentType<{ size?: number; className?: string }>
> = {
  success: IconCheck,
  error: IconAlertCircle,
  info: IconInfoCircle,
  warning: IconAlertTriangle,
};

const styles: Record<
  ToastType,
  { iconColor: string; iconBg: string; borderAccent: string }
> = {
  success: {
    iconColor: "text-primary",
    iconBg: "bg-primary/10",
    borderAccent: "border-l-primary",
  },
  error: {
    iconColor: "text-destructive",
    iconBg: "bg-destructive/10",
    borderAccent: "border-l-destructive",
  },
  info: {
    iconColor: "text-foreground",
    iconBg: "bg-muted",
    borderAccent: "border-l-foreground",
  },
  warning: {
    iconColor: "text-chart-2",
    iconBg: "bg-chart-2/10",
    borderAccent: "border-l-chart-2",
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
      className="fixed bottom-4 right-4 z-50 flex max-w-md w-full flex-col gap-2 pointer-events-none px-4 sm:px-0"
    >
      {toasts.map((item) => {
        const IconComponent = icons[item.type];
        const style = styles[item.type];

        return (
          <div
            key={item.id}
            role="status"
            aria-live="polite"
            className={`pointer-events-auto flex items-start gap-3 rounded-md border border-border border-l-4 ${style.borderAccent} bg-card p-4 shadow-md transition-all duration-200 ease-out`}
          >
            <div
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${style.iconBg} ${style.iconColor}`}
            >
              <IconComponent size={16} aria-hidden />
            </div>

            <div className="flex flex-1 flex-col gap-0.5 pt-0.5">
              {item.title ? (
                <span className="font-heading text-sm font-semibold leading-tight text-foreground">
                  {item.title}
                </span>
              ) : null}
              <p className="text-[13px] leading-relaxed text-muted-foreground">
                {item.message}
              </p>
            </div>

            <button
              type="button"
              onClick={() => toast.dismiss(item.id)}
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              aria-label="Dismiss notification"
            >
              <IconX size={14} aria-hidden />
            </button>
          </div>
        );
      })}
    </div>
  );
}
