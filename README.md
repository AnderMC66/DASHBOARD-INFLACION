# Mapa de Inflación Desigual del Perú

Dashboard que muestra cómo la inflación golpea de forma distinta según el nivel de
ingreso y la región del Perú. La inflación oficial que publica el BCRP es un promedio
nacional único, pero cada hogar consume una canasta distinta: los deciles más pobres
gastan una proporción mucho mayor de su ingreso en alimentos, un rubro que suele subir
más rápido que el promedio. Este proyecto recalcula una **"inflación efectiva"** por
decil de ingreso y departamento, cruzando el IPC por rubro del BCRP con la estructura
de gasto por decil y dominio geográfico de ENAHO/INEI.

> Herramienta exploratoria/educativa. No sustituye ni reproduce una estadística oficial.

## Qué muestra

- **Mapa del Perú** coroplético por departamento, coloreado según la inflación
  efectiva interanual del decil más pobre (decil 1).
- **Panel por departamento**: al hacer click en un departamento se muestra el
  detalle de inflación efectiva para sus 10 deciles de gasto, comparada contra la
  inflación oficial.
- **Composición de la canasta** por decil (alimentos, vivienda, transporte, otros),
  para visualizar por qué la inflación afecta más a unos que a otros.
- **Ranking** de los departamentos donde la brecha entre la inflación del decil más
  pobre y la inflación oficial es mayor, junto con el gasto real aproximado (S/ por
  mes) de ese decil.

## Metodología

### Precios — BCRP

Se consume la [API pública de series estadísticas del BCRP](https://estadisticas.bcrp.gob.pe/estadisticas/series/ayuda/api)
(sin autenticación), tomando el IPC de Lima Metropolitana (variación % mensual) por
rubro:

| Rubro       | Código serie  |
|-------------|---------------|
| General     | `PN01271PM`   |
| Alimentos y bebidas | `PN01313PM` |
| Alquileres / vivienda | `PN01305PM` |
| Transportes | `PN01310PM`   |

El BCRP no publica una serie separada para el resto de la canasta (salud, educación,
vestido, recreación, etc.), así que el rubro **"Otros"** se aproxima con el IPC
general como proxy neutral.

### Gasto — INEI / ENAHO

La estructura de gasto por rubro y el gasto real per cápita por decil x dominio
geográfico provienen de INEI, *"Perú: Evolución de la Pobreza Monetaria,
2015-2024"* (mayo 2025).

INEI publica el cruce decil x dominio geográfico (7 dominios: Costa/Sierra/Selva,
cada uno urbano y rural, más Lima Metropolitana) para el **gasto total**, pero **no**
publica el cruce rubro de gasto x decil ni decil x departamento. Por eso el modelo
introduce dos aproximaciones metodológicas, documentadas en el código fuente
(`src/data/canasta.ts`, `src/data/departamentos.ts`):

1. **Gradiente de pesos por rubro dentro de cada decil**: calibrado para que el
   promedio de los 10 deciles reproduzca exactamente el share nacional oficial
   (Alimentos 28.9%, Vivienda 21.3%, Transporte 7.7%, Otros 42.1%), siguiendo el
   patrón de Engel (los deciles bajos gastan proporcionalmente más en alimentos),
   ampliamente documentado de forma cualitativa por INEI.
2. **Mezcla de dominios por departamento**: cada departamento se modela como una
   combinación ponderada de dominios ENAHO según su región natural predominante
   (Costa/Sierra/Selva/Lima) y su proporción de población urbana/rural (Censo INEI
   2017, aproximado).

Ambas aproximaciones están señaladas explícitamente como tales en la UI del
dashboard, no como datos ENAHO exactos.

## Stack técnico

- [Next.js](https://nextjs.org) (App Router) + React 19 + TypeScript
- Tailwind CSS 4
- [`recharts`](https://recharts.org) para los gráficos de barras/composición
- [`react-simple-maps`](https://www.react-simple-maps.io) + `d3-geo` para el mapa
  coroplético, usando `public/geo/peru_departamental.geojson`
- Fetch de datos server-side con revalidación ISR de 12 horas (`revalidate = 43200`)

### Notas de implementación relevantes

- El cliente del BCRP (`src/lib/bcrp.ts`) usa el módulo `https` de Node directamente
  en vez de `fetch` global: el fetch instrumentado de Next.js devolvía de forma
  intermitente respuestas corruptas para este dominio en desarrollo.
- Los rubros se piden a la API del BCRP **uno por uno** (no en batch), porque el
  BCRP no respeta el orden de los códigos pedidos cuando se consultan varios a la
  vez, lo que rompía el mapeo posicional código → serie.
- Las respuestas del BCRP a veces incluyen texto extra (warning de PHP o HTML de
  WAF/rate-limit) pegado al JSON válido; se extrae el primer objeto JSON balanceado
  antes de parsear, con reintentos y backoff.

## Cómo correrlo localmente

Requiere Node.js y npm (o el gestor de paquetes de tu preferencia; el repo fija
`legacy-peer-deps=true` en `.npmrc`).

```bash
npm install
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000). La página principal
(`src/app/page.tsx`) construye los datos del dashboard en el servidor en cada
request/revalidación, consultando el BCRP en tiempo real — no requiere variables de
entorno ni credenciales.

### Scripts disponibles

| Script          | Descripción                          |
|-----------------|---------------------------------------|
| `npm run dev`   | Servidor de desarrollo (Next.js)      |
| `npm run build` | Build de producción                   |
| `npm run start` | Sirve el build de producción          |
| `npm run lint`  | Linter (ESLint)                       |

### API interna

- `GET /api/ipc?desde=YYYY-M&hasta=YYYY-M`: proxy cacheado (12h) a la API del BCRP,
  devuelve las series de IPC por rubro para el rango pedido. Ver
  `src/app/api/ipc/route.ts`.

## Estructura del proyecto

```
src/
  app/
    api/ipc/route.ts     # proxy a la API del BCRP
    page.tsx             # server component: arma DatosDashboard y renderiza
  components/
    Dashboard.tsx         # layout principal, stat tiles, ranking
    PeruMap.tsx           # mapa coroplético (react-simple-maps)
    DecilChart.tsx        # gráfico de inflación efectiva por decil
    ComposicionGastoChart.tsx  # composición de la canasta por decil
  data/
    departamentos.ts      # departamentos → dominio(s) geográfico(s) ENAHO
    canasta.ts             # pesos de canasta por decil/dominio (INEI + supuestos)
    gastoReal.ts            # gasto real per cápita por decil x dominio (INEI)
  lib/
    bcrp.ts               # cliente de la API pública del BCRP
    inflacion.ts            # cálculo de inflación efectiva ponderada por canasta
    modelo.ts                # arma DatosDashboard combinando BCRP + INEI
    colors.ts                # rampa de color para el mapa
public/
  geo/peru_departamental.geojson  # geometría de departamentos del Perú
```

## Fuentes

- BCRP — [API de Series Estadísticas](https://estadisticas.bcrp.gob.pe/estadisticas/series/ayuda/api)
- INEI — [Perú: Evolución de la Pobreza Monetaria, 2015-2024](https://cdn.www.gob.pe/uploads/document/file/8037677/6749463-evolucion-de-la-pobreza-monetaria-2015-2024.pdf) (mayo 2025)

## Autor

Rodrigo Capia CM
