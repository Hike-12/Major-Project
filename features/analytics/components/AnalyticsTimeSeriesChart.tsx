"use client";

import React from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { IconChartLine, IconAlertCircle, IconRefresh } from "@tabler/icons-react";
import type { DailyTrendPoint } from "../types/analytics.types";

export interface AnalyticsTimeSeriesChartProps {
  title: string;
  description?: string;
  data: DailyTrendPoint[];
  series: {
    key: keyof DailyTrendPoint;
    label: string;
    color: string;
  }[];
  isLoading?: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  isUpdating?: boolean;
}

export function AnalyticsTimeSeriesChart({
  title,
  description,
  data,
  series,
  isLoading = false,
  isError = false,
  errorMessage,
  onRetry,
  isUpdating = false,
}: AnalyticsTimeSeriesChartProps): React.JSX.Element {
  if (isLoading) {
    return (
      <div className="p-6 rounded-xl bg-card border border-border shadow-xs flex flex-col h-[380px] animate-pulse justify-between">
        <div className="space-y-2">
          <div className="h-4 w-40 bg-muted rounded-md" />
          <div className="h-3 w-64 bg-muted rounded-md" />
        </div>
        <div className="h-56 w-full bg-muted/40 rounded-lg" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-6 rounded-xl bg-card border border-destructive/20 bg-destructive/5 shadow-xs flex flex-col items-center justify-center h-[380px] text-center space-y-3">
        <IconAlertCircle className="w-10 h-10 text-destructive stroke-1" />
        <h4 className="text-sm font-semibold text-destructive">
          Failed to Load Trend Data
        </h4>
        <p className="text-xs text-muted-foreground max-w-sm">
          {errorMessage || "Unable to fetch historical activity series."}
        </p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-destructive text-destructive-foreground text-xs font-semibold hover:bg-destructive/90 transition-colors shadow-2xs"
          >
            <IconRefresh size={14} />
            <span>Retry</span>
          </button>
        )}
      </div>
    );
  }

  const hasData =
    data &&
    data.length > 0 &&
    data.some((d) => series.some((s) => Number(d[s.key] || 0) > 0));

  return (
    <div
      className={`p-6 rounded-xl bg-card border border-border shadow-xs flex flex-col justify-between transition-all ${
        isUpdating ? "opacity-75" : "opacity-100"
      }`}
    >
      <div className="mb-4">
        <h3 className="text-base font-semibold text-foreground tracking-tight">
          {title}
        </h3>
        {description && (
          <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
        )}
      </div>

      {!hasData ? (
        <div className="flex flex-col items-center justify-center h-[280px] text-center p-6 space-y-2">
          <IconChartLine className="w-10 h-10 text-muted-foreground/40 stroke-1" />
          <p className="text-sm font-medium text-foreground">
            No trend activity in this window
          </p>
          <p className="text-xs text-muted-foreground max-w-xs">
            Operational activity will plot here as donations, claims, and distributions
            occur.
          </p>
        </div>
      ) : (
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                {series.map((s) => (
                  <linearGradient
                    key={String(s.key)}
                    id={`grad-${String(s.key)}`}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="5%" stopColor={s.color} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={s.color} stopOpacity={0.0} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#E2E8F0"
                opacity={0.6}
              />
              <XAxis
                dataKey="date"
                stroke="#64748B"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={(str: string) => {
                  const parts = str.split("-");
                  return parts.length === 3 ? `${parts[1]}/${parts[2]}` : str;
                }}
              />
              <YAxis
                stroke="#64748B"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#FFFFFF",
                  borderColor: "#E2E8F0",
                  borderRadius: "8px",
                  boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1)",
                  fontSize: "12px",
                }}
                labelStyle={{ fontWeight: 600, color: "#0F172A", marginBottom: "4px" }}
              />
              <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
              {series.map((s) => (
                <Area
                  key={String(s.key)}
                  type="monotone"
                  dataKey={String(s.key)}
                  name={s.label}
                  stroke={s.color}
                  strokeWidth={2}
                  fillOpacity={1}
                  fill={`url(#grad-${String(s.key)})`}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
