"use client";

import { useMemo, useState } from "react";
import PeruMap, { type DepartamentoValor } from "./PeruMap";
import DecilChart from "./DecilChart";
import ComposicionGastoChart from "./ComposicionGastoChart";
import type { DatosDashboard } from "@/lib/modelo";

function fmtPct(v: number, withSign = true): string {
  const sign = withSign && v > 0 ? "+" : "";
  return `${sign}${v.toFixed(1)}%`;
}

export default function Dashboard({ datos }: { datos: DatosDashboard }) {
  const [seleccionado, setSeleccionado] = useState<string>(datos.departamentos[0]?.nombreGeo ?? "");

  const valoresMapa: DepartamentoValor[] = useMemo(
    () =>
      datos.departamentos.map((d) => ({
        nombreGeo: d.nombreGeo,
        nombre: d.nombre,
        valor: d.inflacionDecilMasBajo,
        oficial: datos.inflacionOficial,
      })),
    [datos],
  );

  const min = Math.min(...valoresMapa.map((d) => d.valor));
  const max = Math.max(...valoresMapa.map((d) => d.valor));

  const dep = datos.departamentos.find((d) => d.nombreGeo === seleccionado) ?? datos.departamentos[0];
  const decil1 = dep.deciles[0];
  const decil10 = dep.deciles[9];

  const rankingBrecha = [...datos.departamentos].sort(
    (a, b) => b.brechaDecilMasBajoVsOficial - a.brechaDecilMasBajoVsOficial,
  );

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
          Mapa de Inflación Desigual del Perú
        </h1>
        <p className="max-w-3xl text-sm text-[var(--text-secondary)]">
          La inflación oficial del BCRP es un promedio nacional. Pero cada hogar consume una
          canasta distinta: los deciles más pobres gastan una proporción mucho mayor en
          alimentos, que suele subir más rápido que el promedio. Este dashboard recalcula una
          &quot;inflación efectiva&quot; cruzando el IPC por rubro del BCRP con la estructura de
          gasto por decil y dominio geográfico de ENAHO/INEI.
        </p>
      </header>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatTile
          label="Inflación oficial (interanual)"
          value={fmtPct(datos.inflacionOficial)}
          sub={`IPC Lima Metropolitana · último dato ${datos.ultimoPeriodo}`}
        />
        <StatTile
          label={`Inflación efectiva — Decil 1 (${dep.nombre})`}
          value={fmtPct(decil1.inflacionEfectiva)}
          sub={`Brecha vs. oficial: ${fmtPct(decil1.inflacionEfectiva - datos.inflacionOficial)}`}
          tono={decil1.inflacionEfectiva > datos.inflacionOficial ? "critical" : "good"}
        />
        <StatTile
          label={`Inflación efectiva — Decil 10 (${dep.nombre})`}
          value={fmtPct(decil10.inflacionEfectiva)}
          sub={`Brecha vs. oficial: ${fmtPct(decil10.inflacionEfectiva - datos.inflacionOficial)}`}
          tono={decil10.inflacionEfectiva > datos.inflacionOficial ? "critical" : "good"}
        />
      </section>

      <section className="grid grid-cols-1 gap-8 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <div className="mb-2 flex items-baseline justify-between">
            <h2 className="text-sm font-medium text-[var(--text-primary)]">
              Inflación efectiva del decil más pobre, por departamento
            </h2>
          </div>
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-1)] p-3">
            <PeruMap
              datos={valoresMapa}
              min={min}
              max={max}
              seleccionado={seleccionado}
              onSelect={setSeleccionado}
            />
            <Leyenda min={min} max={max} />
          </div>
          <p className="mt-2 text-xs text-[var(--text-muted)]">
            Click en un departamento para ver el detalle por decil. Color = inflación efectiva
            interanual del decil 1 (más pobre) de ese departamento.
          </p>
        </div>

        <div className="flex flex-col gap-8 lg:col-span-3">
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-1)] p-4">
            <DecilChart
              datos={dep.deciles.map((d) => ({ decil: d.decil, inflacionEfectiva: d.inflacionEfectiva }))}
              inflacionOficial={datos.inflacionOficial}
              etiquetaRegion={dep.nombre}
            />
          </div>
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-1)] p-4">
            <ComposicionGastoChart
              datos={dep.deciles.map((d) => ({
                decil: d.decil,
                alimentos: d.pesos.alimentos * 100,
                vivienda: d.pesos.vivienda * 100,
                transporte: d.pesos.transporte * 100,
                otros: d.pesos.otros * 100,
              }))}
            />
          </div>
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-medium text-[var(--text-primary)]">
          Ranking: dónde la inflación golpea más al decil más pobre
        </h2>
        <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-hairline)] text-xs text-[var(--text-muted)]">
              <tr>
                <th className="px-3 py-2 font-medium">#</th>
                <th className="px-3 py-2 font-medium">Departamento</th>
                <th className="px-3 py-2 font-medium text-right">Inflación decil 1</th>
                <th className="px-3 py-2 font-medium text-right">Brecha vs. oficial</th>
                <th className="px-3 py-2 font-medium text-right">Gasto real decil 1 (S/ mes)</th>
              </tr>
            </thead>
            <tbody>
              {rankingBrecha.slice(0, 8).map((d, i) => (
                <tr
                  key={d.nombreGeo}
                  onClick={() => setSeleccionado(d.nombreGeo)}
                  className="cursor-pointer border-b border-[var(--border-hairline)] tabular-nums last:border-0 hover:bg-[var(--gridline)]/40"
                >
                  <td className="px-3 py-2 text-[var(--text-muted)]">{i + 1}</td>
                  <td className="px-3 py-2 text-[var(--text-primary)]">{d.nombre}</td>
                  <td className="px-3 py-2 text-right">{fmtPct(d.inflacionDecilMasBajo)}</td>
                  <td
                    className="px-3 py-2 text-right"
                    style={{ color: d.brechaDecilMasBajoVsOficial > 0 ? "var(--status-critical)" : "var(--status-good)" }}
                  >
                    {fmtPct(d.brechaDecilMasBajoVsOficial)}
                  </td>
                  <td className="px-3 py-2 text-right text-[var(--text-secondary)]">
                    S/ {Math.round(d.deciles[0].gastoRealAprox)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <footer className="border-t border-[var(--border-hairline)] pt-6 text-xs leading-relaxed text-[var(--text-muted)]">
        <p className="mb-2 font-medium text-[var(--text-secondary)]">Metodología y fuentes</p>
        <p className="mb-2">
          <strong>Precios (BCRP):</strong> IPC Lima Metropolitana por rubro, API pública del BCRP
          (estadisticas.bcrp.gob.pe). Alimentos: PN01313PM · Alquileres/vivienda: PN01305PM ·
          Transporte: PN01310PM · General: PN01271PM. &quot;Otros&quot; (salud, educación,
          vestido, etc.) se aproxima con el IPC general por no existir serie pública separada.
        </p>
        <p className="mb-2">
          <strong>Gasto (INEI/ENAHO):</strong> estructura de gasto nacional por rubro y gasto real
          per cápita por decil x dominio geográfico, INEI &quot;Perú: Evolución de la Pobreza
          Monetaria, 2015-2024&quot; (2025). INEI publica el cruce decil x dominio (7 dominios:
          Costa/Sierra/Selva urbano-rural + Lima Metropolitana) pero NO publica el cruce rubro x
          decil ni decil x departamento — por eso el gradiente de gasto por rubro dentro de cada
          decil, y la mezcla de dominios por departamento, son aproximaciones metodológicas
          documentadas en el código fuente, calibradas para reproducir los promedios nacionales
          oficiales.
        </p>
        <p className="mb-2">
          Este dashboard es una herramienta exploratoria/educativa, no una estadística oficial.
        </p>
        <p className="text-[var(--text-secondary)]">Creado por Rodrigo Capia CM.</p>
      </footer>
    </div>
  );
}

function StatTile({
  label,
  value,
  sub,
  tono,
}: {
  label: string;
  value: string;
  sub: string;
  tono?: "good" | "critical";
}) {
  const color = tono === "critical" ? "var(--status-critical)" : tono === "good" ? "var(--status-good)" : "var(--text-primary)";
  return (
    <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-1)] p-4">
      <div className="text-xs text-[var(--text-muted)]">{label}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums" style={{ color }}>
        {value}
      </div>
      <div className="mt-1 text-xs text-[var(--text-secondary)]">{sub}</div>
    </div>
  );
}

function Leyenda({ min, max }: { min: number; max: number }) {
  return (
    <div className="mt-2 flex items-center gap-2">
      <span className="text-xs tabular-nums text-[var(--text-muted)]">{min.toFixed(1)}%</span>
      <div
        className="h-2 flex-1 rounded-full"
        style={{
          background:
            "linear-gradient(to right, #cde2fb, #86b6ef, #3987e5, #256abf, #104281)",
        }}
      />
      <span className="text-xs tabular-nums text-[var(--text-muted)]">{max.toFixed(1)}%</span>
    </div>
  );
}
