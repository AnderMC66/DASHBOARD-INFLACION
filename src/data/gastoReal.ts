import type { Dominio } from "./departamentos";

/**
 * DATO OFICIAL CONFIRMADO: Gasto real promedio per cápita mensual (soles, precios
 * constantes 2024), según dominio geográfico y decil del gasto. Año 2024.
 *
 * Fuente: INEI, "Perú: Evolución de la Pobreza Monetaria, 2015-2024" (mayo 2025),
 * Anexo Estadístico, Cuadro N° I.3.
 * https://cdn.www.gob.pe/uploads/document/file/8037677/6749463-evolucion-de-la-pobreza-monetaria-2015-2024.pdf
 *
 * Este es el nivel de desagregación más fino que INEI publica: decil x dominio
 * geográfico (7 dominios). NO publica el cruce decil x departamento — por eso este
 * dashboard aproxima cada departamento como una mezcla de dominios (ver
 * `departamentos.ts`, `dominiosDe`).
 */
export const GASTO_REAL_DOMINIO_DECIL: Record<Dominio, Record<number, number>> = {
  costaUrbana: { 1: 368, 2: 504, 3: 601, 4: 700, 5: 809, 6: 919, 7: 1053, 8: 1219, 9: 1496, 10: 2313 },
  costaRural: { 1: 247, 2: 362, 3: 443, 4: 523, 5: 598, 6: 688, 7: 797, 8: 922, 9: 1116, 10: 1616 },
  sierraUrbana: { 1: 303, 2: 434, 3: 522, 4: 617, 5: 740, 6: 854, 7: 993, 8: 1169, 9: 1450, 10: 2364 },
  sierraRural: { 1: 194, 2: 274, 3: 328, 4: 393, 5: 471, 6: 546, 7: 626, 8: 727, 9: 869, 10: 1326 },
  selvaUrbana: { 1: 263, 2: 376, 3: 458, 4: 536, 5: 634, 6: 741, 7: 863, 8: 1017, 9: 1279, 10: 2016 },
  selvaRural: { 1: 171, 2: 252, 3: 305, 4: 363, 5: 431, 6: 506, 7: 577, 8: 669, 9: 818, 10: 1265 },
  limaMetropolitana: { 1: 318, 2: 434, 3: 529, 4: 636, 5: 751, 6: 868, 7: 1008, 8: 1210, 9: 1536, 10: 2611 },
};

/** Gasto real promedio per cápita mensual (soles) para un dominio+decil dado. */
export function gastoReal(dominio: Dominio, decil: number): number {
  return GASTO_REAL_DOMINIO_DECIL[dominio][decil];
}
