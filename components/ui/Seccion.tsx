import type { ReactNode } from 'react'

/** Bloque de un informe: deja claro dónde empieza y termina cada uno. */
export function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-line shadow-sm">
      <h2 className="border-b border-line border-l-8 border-l-brand bg-card px-4 py-3 text-xl font-semibold text-fg">{titulo}</h2>
      <div className="space-y-4 bg-surface-1 p-4">{children}</div>
    </section>
  )
}
