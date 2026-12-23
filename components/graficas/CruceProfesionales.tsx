import { anio, unicos, type FilaMatriz as Fila } from '@/lib/analitica'
import { tableWrap, theadRow, th, tr, td } from '@/components/ui/table'

export function Cruce({ titulo, filas, anios, claves }: { titulo: string; filas: Fila[]; anios: string[]; claves: ((f: Fila) => string)[] }) {
  const grupos = unicos(filas.map((f) => claves.map((c) => c(f)).join('|')))
  const columnas = [...anios, 'Total']
  const celdas = (subconjunto: Fila[]) =>
    columnas.flatMap((a) => {
      const delAnio = a === 'Total' ? subconjunto : subconjunto.filter((f) => anio(f.asignacion) === a)
      return [
        <td key={a + 'c'} className={`${td} border-l border-line text-right tabular-nums`}>{delAnio.length || ''}</td>,
        <td key={a + 'v'} className={`${td} text-right tabular-nums text-muted`}>{delAnio.reduce((s, f) => s + f.vigencias, 0) || ''}</td>,
      ]
    })

  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold text-fg">{titulo}</h2>
      <div className={tableWrap}>
        <table className="min-w-full text-sm">
          <thead className={theadRow}>
            <tr>
              <th className={th} rowSpan={2}>Profesional a cargo de la verificación</th>
              {claves.length > 1 && <th className={th} rowSpan={2}>Etapa</th>}
              {columnas.map((a) => (
                <th key={a} className={`${th} text-center`} colSpan={2}>{a}</th>
              ))}
            </tr>
            <tr>
              {columnas.flatMap((a) => [
                <th key={a + 'c'} className={th}>Casos</th>,
                <th key={a + 'v'} className={th}>Vigencias</th>,
              ])}
            </tr>
          </thead>
          <tbody>
            {grupos.map((g) => (
              <tr key={g} className={tr}>
                {g.split('|').map((parte, i) => (
                  <td key={i} className={td}>{parte}</td>
                ))}
                {celdas(filas.filter((f) => claves.map((c) => c(f)).join('|') === g))}
              </tr>
            ))}
            <tr className="bg-surface-1 font-semibold">
              <td className={td} colSpan={claves.length}>Total</td>
              {celdas(filas)}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  )
}
