"use client";

import React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./primitives";

export function ChartCard({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className="h-[260px] w-full pt-2">{children}</CardContent>
    </Card>
  );
}

export function AreaTrendChart<T extends Record<string, unknown>>({
  data,
  xKey,
  yKey,
  seriesLabel = "Value",
}: {
  data: T[];
  xKey: keyof T & string;
  yKey: keyof T & string;
  seriesLabel?: string;
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
        <defs>
          <linearGradient id="busrideOrangeFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#F97316" stopOpacity={0.32} />
            <stop offset="95%" stopColor="#F97316" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
        <XAxis
          dataKey={xKey}
          tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--surface))",
            borderColor: "hsl(var(--border))",
            borderRadius: "10px",
            fontSize: "12px",
          }}
        />
        <Area
          type="monotone"
          dataKey={yKey}
          name={seriesLabel}
          stroke="#F97316"
          strokeWidth={2.5}
          fillOpacity={1}
          fill="url(#busrideOrangeFill)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function BarMetricChart<T extends Record<string, unknown>>({
  data,
  xKey,
  yKey,
  seriesLabel = "Count",
}: {
  data: T[];
  xKey: keyof T & string;
  yKey: keyof T & string;
  seriesLabel?: string;
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
        <XAxis
          dataKey={xKey}
          tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--surface))",
            borderColor: "hsl(var(--border))",
            borderRadius: "10px",
            fontSize: "12px",
          }}
        />
        <Bar dataKey={yKey} name={seriesLabel} fill="#F97316" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
