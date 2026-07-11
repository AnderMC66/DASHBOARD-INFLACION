import { NextResponse } from "next/server";
import { fetchSeriesIPC } from "@/lib/bcrp";

export const revalidate = 43200; // 12h

/**
 * GET /api/ipc?desde=2023-1&hasta=2026-6
 * Proxy cacheado a la API del BCRP: series de IPC Lima Metropolitana por rubro.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const desde = searchParams.get("desde") ?? "2023-1";
  const hasta = searchParams.get("hasta") ?? defaultHasta();

  try {
    const series = await fetchSeriesIPC(desde, hasta);
    return NextResponse.json({ desde, hasta, series });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error desconocido consultando BCRP" },
      { status: 502 },
    );
  }
}

function defaultHasta(): string {
  const now = new Date();
  return `${now.getFullYear()}-${now.getMonth() + 1}`;
}
