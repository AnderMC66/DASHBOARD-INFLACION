import Dashboard from "@/components/Dashboard";
import { construirDatosDashboard, type DatosDashboard } from "@/lib/modelo";

export const revalidate = 43200; // 12h

async function cargarDatos(): Promise<{ datos: DatosDashboard | null; error: string | null }> {
  try {
    const datos = await construirDatosDashboard();
    return { datos, error: null };
  } catch (err) {
    return { datos: null, error: err instanceof Error ? err.message : "Error desconocido" };
  }
}

export default async function Home() {
  const { datos, error } = await cargarDatos();

  if (!datos) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-16 text-center">
        <h1 className="text-xl font-semibold text-[var(--text-primary)]">
          No se pudo cargar la data del BCRP
        </h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">{error}</p>
      </div>
    );
  }

  return <Dashboard datos={datos} />;
}
