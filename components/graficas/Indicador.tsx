export function Indicador({ titulo, valor, detalle }: { titulo: string; valor: string | number; detalle?: string }) {
  return (
    <div className="rounded-xl border border-line bg-card p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">{titulo}</p>
      <p className="mt-2 text-2xl font-semibold text-fg">{valor}</p>
      {detalle && <p className="mt-1 text-xs text-muted">{detalle}</p>}
    </div>
  )
}
