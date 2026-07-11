import type { RubroKey, SerieMensual } from "./bcrp";
import { inflacionAcumulada, inflacionInteranual } from "./bcrp";

/** Rubros de gasto de la canasta ponderada (agregación usada para cruzar con ENAHO). */
export type RubroGasto = "alimentos" | "vivienda" | "transporte" | "otros";

/** A qué serie de precios del BCRP se asocia cada rubro de gasto. */
export const RUBRO_A_SERIE_PRECIO: Record<RubroGasto, RubroKey> = {
  alimentos: "alimentosBebidas",
  vivienda: "alquileres",
  transporte: "transportes",
  // No hay serie BCRP pública para salud/educación/otros por separado;
  // se usa el IPC general como proxy neutral para el resto de la canasta.
  otros: "general",
};

export type PesosCanasta = Record<RubroGasto, number>; // suman ~1

export interface GrupoCalculo {
  id: string;
  etiqueta: string;
  pesos: PesosCanasta;
}

export interface ResultadoInflacionGrupo {
  id: string;
  etiqueta: string;
  inflacionInteranual: number;
  inflacionAcumulada: number;
  pesos: PesosCanasta;
}

/**
 * Calcula la inflación efectiva de un grupo (decil x región, o dominio, etc.)
 * ponderando las series de precios por rubro con los pesos de su canasta de consumo.
 */
export function calcularInflacionGrupo(
  grupo: GrupoCalculo,
  seriesPorRubro: Record<RubroGasto, SerieMensual[]>,
): ResultadoInflacionGrupo {
  const rubros = Object.keys(grupo.pesos) as RubroGasto[];
  const nPeriodos = Math.min(...rubros.map((r) => seriesPorRubro[r]?.length ?? 0));

  const serieCombinada: SerieMensual[] = [];
  for (let i = 0; i < nPeriodos; i++) {
    let varPonderada = 0;
    for (const rubro of rubros) {
      const peso = grupo.pesos[rubro];
      const varRubro = seriesPorRubro[rubro][i].varPorcentual;
      varPonderada += peso * varRubro;
    }
    serieCombinada.push({
      periodo: seriesPorRubro[rubros[0]][i].periodo,
      varPorcentual: varPonderada,
    });
  }

  return {
    id: grupo.id,
    etiqueta: grupo.etiqueta,
    inflacionInteranual: inflacionInteranual(serieCombinada),
    inflacionAcumulada: inflacionAcumulada(serieCombinada),
    pesos: grupo.pesos,
  };
}

export function brechaVsOficial(inflacionGrupo: number, inflacionOficial: number): number {
  return inflacionGrupo - inflacionOficial;
}
