"use client";

import { useMemo, useState } from "react";
import { ComposableMap, Geographies, Geography } from "react-simple-maps";
import { interpolateRamp, SEQ_BLUE } from "@/lib/colors";

const GEO_URL = "/geo/peru_departamental.geojson";

export interface DepartamentoValor {
  nombreGeo: string;
  nombre: string;
  valor: number; // inflación efectiva %
  oficial: number; // inflación oficial % (referencia)
}

interface PeruMapProps {
  datos: DepartamentoValor[];
  min: number;
  max: number;
  seleccionado: string | null;
  onSelect: (nombreGeo: string) => void;
}

export default function PeruMap({ datos, min, max, seleccionado, onSelect }: PeruMapProps) {
  const [hover, setHover] = useState<DepartamentoValor | null>(null);

  const byGeo = useMemo(() => {
    const m = new Map<string, DepartamentoValor>();
    for (const d of datos) m.set(d.nombreGeo, d);
    return m;
  }, [datos]);

  return (
    <div className="relative w-full">
      <ComposableMap
        projection="geoMercator"
        projectionConfig={{ center: [-75.0, -9.2], scale: 1500 }}
        width={420}
        height={520}
        style={{ width: "100%", height: "auto" }}
      >
        <Geographies geography={GEO_URL}>
          {({ geographies }) =>
            geographies.map((geo) => {
              const nombreGeo = geo.properties.NOMBDEP as string;
              const d = byGeo.get(nombreGeo);
              const t = d ? (d.valor - min) / (max - min || 1) : 0;
              const fill = d ? interpolateRamp(SEQ_BLUE, t) : "var(--gridline)";
              const isSelected = seleccionado === nombreGeo;
              return (
                <Geography
                  key={geo.rsmKey}
                  geography={geo}
                  onMouseEnter={() => setHover(d ?? null)}
                  onMouseLeave={() => setHover(null)}
                  onClick={() => onSelect(nombreGeo)}
                  style={{
                    default: {
                      fill,
                      stroke: "var(--page-plane)",
                      strokeWidth: isSelected ? 1.75 : 0.75,
                      outline: "none",
                      cursor: "pointer",
                    },
                    hover: {
                      fill,
                      stroke: "var(--text-primary)",
                      strokeWidth: 1.25,
                      outline: "none",
                      cursor: "pointer",
                    },
                    pressed: {
                      fill,
                      stroke: "var(--text-primary)",
                      strokeWidth: 1.5,
                      outline: "none",
                    },
                  }}
                />
              );
            })
          }
        </Geographies>
      </ComposableMap>

      {hover && (
        <div className="pointer-events-none absolute left-2 top-2 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-1)] px-3 py-2 text-sm shadow-lg">
          <div className="font-medium text-[var(--text-primary)]">{hover.nombre}</div>
          <div className="text-[var(--text-secondary)]">
            Inflación efectiva: <span className="tabular-nums">{hover.valor.toFixed(1)}%</span>
          </div>
          <div className="text-xs text-[var(--text-muted)]">
            Oficial (nacional): <span className="tabular-nums">{hover.oficial.toFixed(1)}%</span>
          </div>
        </div>
      )}
    </div>
  );
}
