"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { RUBRO_COLOR } from "@/lib/colors";

export interface ComposicionPunto {
  decil: number;
  alimentos: number;
  vivienda: number;
  transporte: number;
  otros: number;
}

const RUBRO_LABEL: Record<keyof typeof RUBRO_COLOR, string> = {
  alimentos: "Alimentos y bebidas",
  vivienda: "Vivienda y alquiler",
  transporte: "Transporte",
  otros: "Salud, educación y otros",
};

export default function ComposicionGastoChart({ datos }: { datos: ComposicionPunto[] }) {
  return (
    <div className="w-full">
      <div className="mb-2 flex items-baseline justify-between">
        <h3 className="text-sm font-medium text-[var(--text-primary)]">
          Estructura del gasto por decil
        </h3>
        <span className="text-xs text-[var(--text-muted)]">% del gasto total</span>
      </div>
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={datos} margin={{ top: 8, right: 12, left: 0, bottom: 0 }} stackOffset="expand">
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
            tickFormatter={(v) => `${Math.round(v * 100)}%`}
            width={40}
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
            formatter={(value, name) => [`${Number(value).toFixed(1)}%`, RUBRO_LABEL[name as keyof typeof RUBRO_LABEL]]}
            labelFormatter={(d) => `Decil ${d}`}
          />
          <Legend
            verticalAlign="top"
            align="right"
            iconType="circle"
            wrapperStyle={{ fontSize: 12, color: "var(--text-secondary)" }}
            formatter={(value) => RUBRO_LABEL[value as keyof typeof RUBRO_LABEL]}
          />
          <Bar dataKey="alimentos" stackId="a" fill={RUBRO_COLOR.alimentos} />
          <Bar dataKey="vivienda" stackId="a" fill={RUBRO_COLOR.vivienda} />
          <Bar dataKey="transporte" stackId="a" fill={RUBRO_COLOR.transporte} />
          <Bar dataKey="otros" stackId="a" fill={RUBRO_COLOR.otros} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
