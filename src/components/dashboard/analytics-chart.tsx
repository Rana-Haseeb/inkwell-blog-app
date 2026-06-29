"use client";

import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { DailyPoint } from "@/lib/analytics";

/**
 * Views/likes/comments over time. The platform theme is monochrome, so the
 * three series get explicit, color-blind-friendly hues that read on both light
 * and dark backgrounds; axes and grid use theme tokens to stay in step.
 */

const SERIES = {
  views: { label: "Views", color: "#6366f1" }, // indigo-500
  likes: { label: "Likes", color: "#f43f5e" }, // rose-500
  comments: { label: "Comments", color: "#10b981" }, // emerald-500
} as const;

interface TooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
}

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md">
      <p className="mb-1 font-medium text-popover-foreground">{label}</p>
      <ul className="space-y-0.5">
        {payload.map((item) => (
          <li key={item.name} className="flex items-center gap-2">
            <span
              className="inline-block size-2 rounded-full"
              style={{ background: item.color }}
            />
            <span className="capitalize text-muted-foreground">{item.name}</span>
            <span className="ml-auto font-medium tabular-nums text-popover-foreground">
              {item.value}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function AnalyticsChart({ data }: { data: DailyPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
        <defs>
          <linearGradient id="viewsFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={SERIES.views.color} stopOpacity={0.25} />
            <stop offset="100%" stopColor={SERIES.views.color} stopOpacity={0} />
          </linearGradient>
        </defs>

        <CartesianGrid
          strokeDasharray="3 3"
          stroke="var(--color-border)"
          vertical={false}
        />
        <XAxis
          dataKey="label"
          tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
          tickLine={false}
          axisLine={{ stroke: "var(--color-border)" }}
          minTickGap={24}
        />
        <YAxis
          allowDecimals={false}
          tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
          tickLine={false}
          axisLine={false}
          width={40}
        />
        <Tooltip
          content={<ChartTooltip />}
          cursor={{ stroke: "var(--color-border)" }}
        />
        <Legend
          iconType="circle"
          wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
        />

        <Area
          type="monotone"
          dataKey="views"
          name="Views"
          stroke={SERIES.views.color}
          strokeWidth={2}
          fill="url(#viewsFill)"
          dot={false}
          activeDot={{ r: 4 }}
        />
        <Line
          type="monotone"
          dataKey="likes"
          name="Likes"
          stroke={SERIES.likes.color}
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 4 }}
        />
        <Line
          type="monotone"
          dataKey="comments"
          name="Comments"
          stroke={SERIES.comments.color}
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 4 }}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
