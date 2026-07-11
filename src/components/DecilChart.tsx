"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface DecilPunto {
  decil: number;
  inflacionEfectiva: number;
}

interface DecilChartProps {
  datos: DecilPunto[];
  inflacionOficial: number;
  etiquetaRegion: string;
}

export default function DecilChart({ datos, inflacionOficial, etiquetaRegion }: DecilChartProps) {
  return (
    <div className="w-full">
      <div className="mb-2 flex items-baseline justify-between">
        <h3 className="text-sm font-medium text-[var(--text-primary)]">
          Inflación efectiva por decil de gasto — {etiquetaRegion}
        </h3>
        <span className="text-xs text-[var(--text-muted)]">variación interanual, %</span>
      </div>
      <ResponsiveContainer width="100%" height={320}>
        <BarChart data={datos} margin={{ top: 8, right: 60, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="var(--gridline)" vertical={false} />
          <XAxis
            dataKey="decil"
            tickFormatter={(d) => `D${d}`}
            stroke="var(--baseline)"
            tick={{ fill: "var(--text-muted)", fontSize: 12 }}
            tickLine={false}
          />
          <YAxis
            stroke="var(--baseline)"
            tick={{ fill: "var(--text-muted)", fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => `${v}%`}
            width={44}
          />
          <Tooltip
            cursor={{ fill: "var(--gridline)" }}
            contentStyle={{
              background: "var(--surface-1)",
              border: "1px solid var(--border-hairline)",
              borderRadius: 8,
              color: "var(--text-primary)",
              fontSize: 13,
            }}
            formatter={(value) => [`${Number(value).toFixed(1)}%`, "Inflación efectiva"]}
            labelFormatter={(d) => `Decil ${d} (1 = más pobre, 10 = más rico)`}
          />
          <ReferenceLine
            y={inflacionOficial}
            stroke="var(--text-secondary)"
            strokeDasharray="4 4"
            label={{
              value: `Oficial ${inflacionOficial.toFixed(1)}%`,
              position: "right",
              offset: 8,
              fill: "var(--text-secondary)",
              fontSize: 11,
            }}
          />
          <Bar dataKey="inflacionEfectiva" radius={[4, 4, 0, 0]} fill="var(--series-1)" maxBarSize={40} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
