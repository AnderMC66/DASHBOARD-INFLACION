// Cliente para la API pública del BCRP (Banco Central de Reserva del Perú).
// Docs: https://estadisticas.bcrp.gob.pe/estadisticas/series/ayuda/api
// Sin autenticación. Máx. 10 códigos por request, misma frecuencia.
//
// NOTA: se usa el módulo `https` de Node directamente en vez de `fetch` global.
// El fetch instrumentado de Next.js (data cache) devolvía de forma intermitente
// respuestas corruptas/truncadas para este dominio específico en desarrollo; con
// `https.get` directo el problema no se reproduce.
import https from "node:https";

const BCRP_BASE = "https://estadisticas.bcrp.gob.pe/estadisticas/series/api";

// Códigos de series IPC Lima Metropolitana (variación % mensual), verificados contra la API real.
export const BCRP_SERIES = {
  general: "PN01271PM",
  alimentosBebidas: "PN01313PM",
  sinAlimentosBebidas: "PN01314PM",
  alquileres: "PN01305PM",
  transportes: "PN01310PM",
} as const;

export type RubroKey = keyof typeof BCRP_SERIES;

interface BcrpApiResponse {
  config: {
    title: string;
    series: { name: string; dec: string }[];
  };
  periods: {
    name: string; // ej. "Ene.2024"
    values: string[];
  }[];
}

export interface SerieMensual {
  periodo: string; // "YYYY-MM"
  varPorcentual: number;
}

export interface SeriesBcrpResult {
  rubro: RubroKey;
  codigo: string;
  nombre: string;
  datos: SerieMensual[];
}

const MESES: Record<string, string> = {
  Ene: "01", Feb: "02", Mar: "03", Abr: "04", May: "05", Jun: "06",
  Jul: "07", Ago: "08", Sep: "09", Oct: "10", Nov: "11", Dic: "12",
};

function parsePeriodo(nombre: string): string {
  const [mes, anio] = nombre.split(".");
  return `${anio}-${MESES[mes] ?? "01"}`;
}

/**
 * Trae las series de IPC por rubro desde la API del BCRP para un rango de fechas.
 * fechaIni/fechaFin en formato "YYYY-M" (ej. "2023-1").
 */
// La API del BCRP a veces devuelve, pegado al JSON válido, un warning de PHP o una
// página HTML (WAF/rate-limit). Se reintenta y se recorta el texto al primer objeto
// JSON balanceado antes de parsear.
function extraerJsonBalanceado(texto: string): string {
  const inicio = texto.indexOf("{");
  if (inicio === -1) throw new Error("La respuesta del BCRP no contiene JSON");

  let profundidad = 0;
  for (let i = inicio; i < texto.length; i++) {
    if (texto[i] === "{") profundidad++;
    else if (texto[i] === "}") {
      profundidad--;
      if (profundidad === 0) return texto.slice(inicio, i + 1);
    }
  }
  throw new Error("JSON del BCRP truncado o desbalanceado");
}

function getTexto(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    https
      .get(
        url,
        {
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
            Accept: "application/json,text/plain,*/*",
          },
        },
        (res) => {
          if (res.statusCode && res.statusCode >= 400) {
            res.resume();
            reject(new Error(`BCRP API respondió ${res.statusCode} para ${url}`));
            return;
          }
          const chunks: Buffer[] = [];
          res.on("data", (c) => chunks.push(c));
          res.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
          res.on("error", reject);
        },
      )
      .on("error", reject);
  });
}

async function fetchConReintentos(url: string, intentos = 4): Promise<BcrpApiResponse> {
  let ultimoError: unknown;
  for (let i = 0; i < intentos; i++) {
    try {
      const texto = await getTexto(url);
      return JSON.parse(extraerJsonBalanceado(texto));
    } catch (err) {
      ultimoError = err;
      if (i < intentos - 1) await new Promise((r) => setTimeout(r, 500 * (i + 1)));
    }
  }
  throw ultimoError instanceof Error ? ultimoError : new Error("Fallo desconocido consultando BCRP");
}

/**
 * Trae las series de IPC por rubro desde la API del BCRP para un rango de fechas.
 * fechaIni/fechaFin en formato "YYYY-M" (ej. "2023-1").
 *
 * IMPORTANTE: se pide UN código por request (en vez de los 5 juntos en una sola
 * llamada). La API del BCRP no respeta el orden de los códigos pedidos cuando se
 * consultan varios a la vez (reordena la respuesta por su propio criterio interno),
 * lo que rompía el mapeo posicional código->serie. Pedir de a uno evita esa
 * ambigüedad por completo.
 */
export async function fetchSeriesIPC(
  fechaIni: string,
  fechaFin: string,
): Promise<SeriesBcrpResult[]> {
  const rubros = Object.keys(BCRP_SERIES) as RubroKey[];

  const resultados = await Promise.all(
    rubros.map(async (rubro, idx) => {
      // Pequeño escalonamiento entre requests: el WAF del BCRP bloquea ráfagas
      // simultáneas con más frecuencia que requests levemente espaciados.
      await new Promise((r) => setTimeout(r, idx * 150));
      const codigo = BCRP_SERIES[rubro];
      const url = `${BCRP_BASE}/${codigo}/json/${fechaIni}/${fechaFin}`;
      const data = await fetchConReintentos(url);

      return {
        rubro,
        codigo,
        nombre: data.config.series[0]?.name ?? rubro,
        datos: data.periods.map((p) => ({
          periodo: parsePeriodo(p.name),
          varPorcentual: parseFloat(p.values[0]) || 0,
        })),
      };
    }),
  );

  return resultados;
}

/** Compone el índice acumulado (base 100 al primer periodo) a partir de variaciones % mensuales. */
export function toIndiceAcumulado(datos: SerieMensual[]): { periodo: string; indice: number }[] {
  let indice = 100;
  return datos.map((d) => {
    indice = indice * (1 + d.varPorcentual / 100);
    return { periodo: d.periodo, indice };
  });
}

/** Inflación acumulada % entre el primer y último periodo de una serie de variaciones mensuales. */
export function inflacionAcumulada(datos: SerieMensual[]): number {
  const factor = datos.reduce((acc, d) => acc * (1 + d.varPorcentual / 100), 1);
  return (factor - 1) * 100;
}

/** Inflación interanual (12 meses) a partir de las últimas variaciones mensuales disponibles. */
export function inflacionInteranual(datos: SerieMensual[]): number {
  const ultimos12 = datos.slice(-12);
  return inflacionAcumulada(ultimos12);
}
