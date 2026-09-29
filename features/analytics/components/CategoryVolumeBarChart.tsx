"use client";

import React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { IconPackage, IconAlertCircle, IconRefresh } from "@tabler/icons-react";
import type { CategoryVolumeItem } from "../types/analytics.types";

export interface CategoryVolumeBarChartProps {
  title: string;
  description?: string;
  data: CategoryVolumeItem[];
  isLoading?: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  isUpdating?: boolean;
}

export function CategoryVolumeBarChart({
  title,
  description,
  data,
  isLoading = false,
  isError = false,
  errorMessage,
  onRetry,
  isUpdating = false,
}: CategoryVolumeBarChartProps): React.JSX.Element {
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
          Failed to Load Category Data
        </h4>
        <p className="text-xs text-muted-foreground max-w-sm">
          {errorMessage || "Unable to fetch inventory volume breakdown."}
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

  const chartData = (data || []).map((item) => ({
    label: `${item.category} (${item.unit})`,
    remaining: Number(item.remainingQuantity || 0),
    allocated: Number(item.allocatedQuantity || 0),
    total: Number(item.totalQuantity || 0),
    count: item.resourceCount,
  }));

  const hasData = chartData.length > 0 && chartData.some((d) => d.total > 0);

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
          <IconPackage className="w-10 h-10 text-muted-foreground/40 stroke-1" />
          <p className="text-sm font-medium text-foreground">
            No inventory stock available
          </p>
          <p className="text-xs text-muted-foreground max-w-xs">
            Resources received from verified donations will appear here grouped by
            category and unit.
          </p>
        </div>
      ) : (
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 10, right: 10, left: -20, bottom: 25 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#E2E8F0"
                opacity={0.6}
              />
              <XAxis
                dataKey="label"
                stroke="#64748B"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                angle={-15}
                textAnchor="end"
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
              <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "12px" }} />
              <Bar
                dataKey="remaining"
                name="Available (Remaining)"
                fill="#10B981"
                stackId="a"
                radius={[0, 0, 4, 4]}
              />
              <Bar
                dataKey="allocated"
                name="Allocated to Beneficiaries"
                fill="#6366F1"
                stackId="a"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
