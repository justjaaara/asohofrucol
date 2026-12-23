import Link from 'next/link'
import { Field, Select } from '@/components/ui/Field'
import { buttonClass } from '@/components/ui/Button'

export type Filtro = { nombre: string; etiqueta: string; opciones: string[] }

export function Filtros({ ruta, filtros, valores }: { ruta: string; filtros: Filtro[]; valores: Record<string, string | undefined> }) {
  return (
    <form key={JSON.stringify(valores)} action={ruta} className="grid gap-4 rounded-xl border border-line bg-card p-4 sm:grid-cols-3 lg:grid-cols-6">
      {filtros.map((f) => (
        <Field key={f.nombre} label={f.etiqueta} htmlFor={f.nombre}>
          <Select id={f.nombre} name={f.nombre} defaultValue={valores[f.nombre] ?? ''}>
            <option value="">Todos</option>
            {f.opciones.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </Select>
        </Field>
      ))}
      <div className="flex items-end gap-2">
        <button type="submit" className={buttonClass('primary')}>Filtrar</button>
        <Link href={ruta} className={buttonClass('ghost')}>Limpiar</Link>
      </div>
    </form>
  )
}
