import type { RubroGasto } from "@/lib/inflacion";
import type { Dominio } from "./departamentos";

/**
 * FUENTE CONFIRMADA (dato oficial): estructura porcentual del gasto per cápita
 * mensual según grupos de gasto (12 grupos CCIF), promedio nacional 2024.
 * INEI, "Perú: Evolución de la Pobreza Monetaria, 2015-2024" (mayo 2025), Gráfico N° 2.7.
 * https://cdn.www.gob.pe/uploads/document/file/8037677/6749463-evolucion-de-la-pobreza-monetaria-2015-2024.pdf
 *
 * Grupos originales: Alimentos dentro del hogar 28.9% | Alojamiento, agua,
 * electricidad y gas 21.3% | Alimentos fuera del hogar 12.3% | Salud 8.3% |
 * Transporte 7.7% | Bienes y servicios diversos 4.3% | Educación 3.9% |
 * Comunicaciones 3.4% | Muebles y enseres 3.3% | Vestido y calzado 3.3% |
 * Recreación y cultura 3.1% | Bebidas alcohólicas 0.1%.
 *
 * Se agrupa en 4 rubros porque el BCRP solo publica series de precios separadas
 * para alimentos (dentro del hogar), alquileres/vivienda y transporte — el resto no
 * tiene serie pública individual y se aproxima con el IPC general (ver
 * `RUBRO_A_SERIE_PRECIO` en `inflacion.ts`). "Otros" agrupa: alimentos fuera del
 * hogar + salud + bienes diversos + educación + comunicaciones + muebles + vestido +
 * recreación + bebidas alcohólicas = 42.1%.
 *
 * IMPORTANTE — confirmado explícitamente en el informe (Cuadros I.4/I.5/I.6): INEI
 * NO publica el cruce "grupos de gasto x decil" ni "x quintil". Solo publica grupos
 * de gasto x ámbito (Lima Metropolitana / Resto urbano / Rural, 3 categorías) y el
 * cruce decil x dominio para el GASTO TOTAL (ver `gastoReal.ts`), sin desagregar por
 * rubro. El gradiente por decil de abajo es, por lo tanto, un supuesto metodológico
 * — no un dato publicado — calibrado para que el promedio de los 10 deciles
 * reproduzca exactamente el share nacional oficial, siguiendo el patrón de Engel
 * (los deciles bajos gastan una proporción mucho mayor en alimentos) que sí está
 * ampliamente documentado cualitativamente en los informes de pobreza de INEI.
 */
export const NACIONAL_RUBRO_PROMEDIO: Record<RubroGasto, number> = {
  alimentos: 28.9,
  vivienda: 21.3,
  transporte: 7.7,
  otros: 42.1,
};

/**
 * SUPUESTO METODOLÓGICO (ver nota arriba): gradiente de pesos por decil, calibrado
 * para que el promedio de los 10 deciles sea exactamente igual a
 * `NACIONAL_RUBRO_PROMEDIO`. Es la pieza más "estimada" del modelo — se señala
 * explícitamente en la UI del dashboard como aproximación, no como dato ENAHO
 * exacto por decil.
 */
export const PESOS_POR_DECIL_NACIONAL: Record<number, Record<RubroGasto, number>> = {
  1: { alimentos: 45, vivienda: 15, transporte: 3, otros: 37 },
  2: { alimentos: 40, vivienda: 17, transporte: 4, otros: 39 },
  3: { alimentos: 36, vivienda: 18, transporte: 5, otros: 41 },
  4: { alimentos: 33, vivienda: 19, transporte: 6, otros: 42 },
  5: { alimentos: 30, vivienda: 20, transporte: 7, otros: 43 },
  6: { alimentos: 27, vivienda: 21, transporte: 8, otros: 44 },
  7: { alimentos: 24, vivienda: 22, transporte: 9, otros: 45 },
  8: { alimentos: 21, vivienda: 23, transporte: 10, otros: 46 },
  9: { alimentos: 18, vivienda: 25, transporte: 11, otros: 46 },
  10: { alimentos: 15, vivienda: 33, transporte: 14, otros: 38 },
};

/**
 * SUPUESTO METODOLÓGICO: ajuste regional sobre la canasta nacional por decil, según
 * el dominio geográfico ENAHO (Costa/Sierra/Selva x urbano/rural, Lima Metropolitana
 * como referencia = sin ajuste, porque las series de precios del BCRP usadas son de
 * Lima Metropolitana). Refleja patrones ampliamente documentados en los informes de
 * pobreza de INEI: los hogares rurales destinan una proporción mayor de su gasto a
 * alimentos (economía más de subsistencia, menor mercado formal de alquiler) y menor
 * a vivienda/alquiler y transporte motorizado que los urbanos. No es un dato exacto
 * por dominio — es una aproximación direccional, documentada y transparente.
 */
export const AJUSTE_DOMINIO: Record<Dominio, { alimentos: number; vivienda: number; transporte: number }> = {
  limaMetropolitana: { alimentos: 1.0, vivienda: 1.0, transporte: 1.0 },
  costaUrbana: { alimentos: 1.05, vivienda: 0.85, transporte: 0.9 },
  costaRural: { alimentos: 1.2, vivienda: 0.5, transporte: 0.7 },
  sierraUrbana: { alimentos: 1.1, vivienda: 0.8, transporte: 0.85 },
  sierraRural: { alimentos: 1.3, vivienda: 0.4, transporte: 0.55 },
  selvaUrbana: { alimentos: 1.1, vivienda: 0.8, transporte: 0.8 },
  selvaRural: { alimentos: 1.25, vivienda: 0.45, transporte: 0.5 },
};

/** Calcula los pesos de la canasta (0-1, suman 1) para un decil dentro de un dominio geográfico. */
export function pesosCanasta(decil: number, dominio: Dominio): Record<RubroGasto, number> {
  const base = PESOS_POR_DECIL_NACIONAL[decil];
  const ajuste = AJUSTE_DOMINIO[dominio];

  const alimentos = base.alimentos * ajuste.alimentos;
  const vivienda = base.vivienda * ajuste.vivienda;
  const transporte = base.transporte * ajuste.transporte;
  const otros = Math.max(0, 100 - alimentos - vivienda - transporte);

  const total = alimentos + vivienda + transporte + otros;
  return {
    alimentos: alimentos / total,
    vivienda: vivienda / total,
    transporte: transporte / total,
    otros: otros / total,
  };
}
