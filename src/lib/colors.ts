// Rampas de color del dashboard, alineadas al formato de la skill dataviz
// (secuencial de un solo hue para magnitud, divergente azul<->rojo para polaridad).

/** Rampa secuencial (azul, claro->oscuro) para el choropleth de inflación efectiva. */
export const SEQ_BLUE = [
  "#cde2fb", // 100
  "#b7d3f6", // 150
  "#9ec5f4", // 200
  "#86b6ef", // 250
  "#6da7ec", // 300
  "#5598e7", // 350
  "#3987e5", // 400
  "#2a78d6", // 450
  "#256abf", // 500
  "#1c5cab", // 550
  "#184f95", // 600
  "#104281", // 650
  "#0d366b", // 700
] as const;

/** Divergente azul (menos que oficial) <-> rojo (más que oficial), con gris neutro al medio. */
export const DIVERGING_BLUE_RED = {
  negPole: "#184f95",
  neutral: "#c3c2b7",
  posPole: "#d03b3b",
};

export const RUBRO_COLOR: Record<"alimentos" | "vivienda" | "transporte" | "otros", string> = {
  alimentos: "var(--series-1)",
  vivienda: "var(--series-2)",
  transporte: "var(--series-3)",
  otros: "var(--series-6)",
};

/** Interpola linealmente sobre una rampa de hex colors dado t en [0,1]. */
export function interpolateRamp(ramp: readonly string[], t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const idx = clamped * (ramp.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return ramp[lo];
  const frac = idx - lo;
  return mixHex(ramp[lo], ramp[hi], frac);
}

function mixHex(a: string, b: string, t: number): string {
  const pa = hexToRgb(a);
  const pb = hexToRgb(b);
  const r = Math.round(pa.r + (pb.r - pa.r) * t);
  const g = Math.round(pa.g + (pb.g - pa.g) * t);
  const bl = Math.round(pa.b + (pb.b - pa.b) * t);
  return `rgb(${r}, ${g}, ${bl})`;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace("#", "");
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

/** Color para la brecha (inflación grupo - inflación oficial) sobre la rampa divergente. */
export function colorBrecha(brecha: number, maxAbs: number): string {
  const t = Math.max(-1, Math.min(1, brecha / (maxAbs || 1)));
  if (t >= 0) return mixHex(DIVERGING_BLUE_RED.neutral, DIVERGING_BLUE_RED.posPole, t);
  return mixHex(DIVERGING_BLUE_RED.neutral, DIVERGING_BLUE_RED.negPole, -t);
}
