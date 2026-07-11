// Clasificación de los 25 departamentos del Perú (+Callao) a los 7 "ámbitos geográficos"
// que usa INEI en sus informes de Pobreza Monetaria / ENAHO (Costa/Sierra/Selva x urbano/rural,
// más Lima Metropolitana como ámbito propio).
//
// La asignación de región natural (Costa/Sierra/Selva) es una simplificación: varios
// departamentos (Cajamarca, Amazonas, Huánuco, Junín, Cusco, Puno, Ancash, Arequipa) tienen
// territorio en más de una región natural. Se asigna la región PREDOMINANTE según superficie/
// población. Esto es una limitación metodológica documentada, no un dato ENAHO exacto por
// departamento (ENAHO publica el cruce decil x dominio, no decil x departamento).
//
// `shareUrbano` = proporción de población urbana del departamento (Censo INEI 2017, aproximado,
// redondeado). Se usa para ponderar el promedio dominio-urbano / dominio-rural dentro de cada
// departamento.

export type Dominio =
  | "limaMetropolitana"
  | "costaUrbana"
  | "costaRural"
  | "sierraUrbana"
  | "sierraRural"
  | "selvaUrbana"
  | "selvaRural";

export interface DepartamentoInfo {
  /** Debe matchear NOMBDEP del geojson (mayúsculas) */
  nombreGeo: string;
  nombre: string;
  regionNatural: "costa" | "sierra" | "selva" | "lima";
  shareUrbano: number; // 0-1
}

export const DEPARTAMENTOS: DepartamentoInfo[] = [
  { nombreGeo: "AMAZONAS", nombre: "Amazonas", regionNatural: "selva", shareUrbano: 0.45 },
  { nombreGeo: "ANCASH", nombre: "Áncash", regionNatural: "sierra", shareUrbano: 0.65 },
  { nombreGeo: "APURIMAC", nombre: "Apurímac", regionNatural: "sierra", shareUrbano: 0.55 },
  { nombreGeo: "AREQUIPA", nombre: "Arequipa", regionNatural: "costa", shareUrbano: 0.91 },
  { nombreGeo: "AYACUCHO", nombre: "Ayacucho", regionNatural: "sierra", shareUrbano: 0.63 },
  { nombreGeo: "CAJAMARCA", nombre: "Cajamarca", regionNatural: "sierra", shareUrbano: 0.35 },
  { nombreGeo: "CALLAO", nombre: "Callao", regionNatural: "lima", shareUrbano: 1.0 },
  { nombreGeo: "CUSCO", nombre: "Cusco", regionNatural: "sierra", shareUrbano: 0.6 },
  { nombreGeo: "HUANCAVELICA", nombre: "Huancavelica", regionNatural: "sierra", shareUrbano: 0.35 },
  { nombreGeo: "HUANUCO", nombre: "Huánuco", regionNatural: "sierra", shareUrbano: 0.48 },
  { nombreGeo: "ICA", nombre: "Ica", regionNatural: "costa", shareUrbano: 0.92 },
  { nombreGeo: "JUNIN", nombre: "Junín", regionNatural: "sierra", shareUrbano: 0.68 },
  { nombreGeo: "LA LIBERTAD", nombre: "La Libertad", regionNatural: "costa", shareUrbano: 0.81 },
  { nombreGeo: "LAMBAYEQUE", nombre: "Lambayeque", regionNatural: "costa", shareUrbano: 0.85 },
  { nombreGeo: "LIMA", nombre: "Lima", regionNatural: "lima", shareUrbano: 0.98 },
  { nombreGeo: "LORETO", nombre: "Loreto", regionNatural: "selva", shareUrbano: 0.65 },
  { nombreGeo: "MADRE DE DIOS", nombre: "Madre de Dios", regionNatural: "selva", shareUrbano: 0.79 },
  { nombreGeo: "MOQUEGUA", nombre: "Moquegua", regionNatural: "costa", shareUrbano: 0.85 },
  { nombreGeo: "PASCO", nombre: "Pasco", regionNatural: "sierra", shareUrbano: 0.65 },
  { nombreGeo: "PIURA", nombre: "Piura", regionNatural: "costa", shareUrbano: 0.78 },
  { nombreGeo: "PUNO", nombre: "Puno", regionNatural: "sierra", shareUrbano: 0.51 },
  { nombreGeo: "SAN MARTIN", nombre: "San Martín", regionNatural: "selva", shareUrbano: 0.7 },
  { nombreGeo: "TACNA", nombre: "Tacna", regionNatural: "costa", shareUrbano: 0.92 },
  { nombreGeo: "TUMBES", nombre: "Tumbes", regionNatural: "costa", shareUrbano: 0.89 },
  { nombreGeo: "UCAYALI", nombre: "Ucayali", regionNatural: "selva", shareUrbano: 0.76 },
];

/**
 * Devuelve la mezcla de dominios (peso 0-1 por dominio) para un departamento,
 * usando su región natural predominante y su share urbano/rural.
 */
export function dominiosDe(dep: DepartamentoInfo): Partial<Record<Dominio, number>> {
  if (dep.regionNatural === "lima") {
    return { limaMetropolitana: 1 };
  }
  const urbano = `${dep.regionNatural}Urbana` as Dominio;
  const rural = `${dep.regionNatural}Rural` as Dominio;
  return {
    [urbano]: dep.shareUrbano,
    [rural]: 1 - dep.shareUrbano,
  };
}
