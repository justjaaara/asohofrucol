import { getCurrentUser } from '@/lib/session'
import { esAdmin } from '@/lib/permisos'
import { ETAPAS, NOMBRES_MES, anio, mes, trimestre, unicos, contar, leerMatriz, leerMaraton, filtrarMatriz, filtrarMaraton } from '@/lib/analitica'
import { PageHeader } from '@/components/ui/PageHeader'
import { Filtros } from '@/components/graficas/Filtros'
import { Indicador } from '@/components/graficas/Indicador'
import { Grafica } from '@/components/graficas/Grafica'
import { Seccion } from '@/components/ui/Seccion'
import { Cruce } from '@/components/graficas/CruceProfesionales'
import { Select } from '@/components/ui/Field'
import { buttonClass } from '@/components/ui/Button'
import { tableWrap, theadRow, th, tr, td } from '@/components/ui/table'

export const dynamic = 'force-dynamic'

const pesos = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })
const NOMBRE_ETAPA: Record<string, string> = {
  VERIFICACIONES: 'Verificaciones',
  'CULMINADOS Y TRASLADO AI': 'Culminados y traslado AI',
  'INACTIVACIÓN-CONCURSAL': 'Inactivación-concursal',
  DESISTIMIENTO: 'Desistimiento',
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await getCurrentUser()
  if (!user) return null
  const p = await searchParams
  const admin = esAdmin(user.rol)
  const culminacion = (fecha: Date | null, valor: (f: Date | null) => string) => (fecha ? valor(fecha) : 'Activos')

  const [matriz, maraton] = await Promise.all([leerMatriz(user), leerMaraton(user)])

  const filas = filtrarMatriz(matriz, p, admin)
  const jornadas = filtrarMaraton(maraton, p)
  // La descarga lleva los filtros de la pantalla; el año se elige junto al botón.
  const otrosFiltros = Object.entries(p).filter((e): e is [string, string] => e[0] !== 'anio' && !!e[1])
  const aniosDescarga = unicos([...matriz.map((f) => anio(f.asignacion)), ...maraton.map((m) => anio(m.fecha))]).reverse()

  const filtros = [
    { nombre: 'profesional', etiqueta: 'Profesional', opciones: unicos([...matriz.map((f) => f.verificador), ...maraton.map((m) => m.profesional)]) },
    { nombre: 'anio', etiqueta: 'Año asignación', opciones: unicos([...matriz.map((f) => anio(f.asignacion)), ...maraton.map((m) => anio(m.fecha))]) },
    { nombre: 'trimestre', etiqueta: 'Trimestre', opciones: unicos(matriz.map((f) => trimestre(f.asignacion))) },
    { nombre: 'mes', etiqueta: 'Mes', opciones: NOMBRES_MES },
    { nombre: 'edad', etiqueta: 'Antigüedad', opciones: unicos(matriz.map((f) => f.edad)) },
    ...(admin
      ? [
          { nombre: 'etapa', etiqueta: 'Etapa', opciones: unicos(matriz.map((f) => f.etapa)) },
          { nombre: 'anioCulminacion', etiqueta: 'Año culminación', opciones: unicos(matriz.map((f) => culminacion(f.culminacion, anio))) },
          { nombre: 'trimestreCulminacion', etiqueta: 'Trimestre culminación', opciones: unicos(matriz.map((f) => culminacion(f.culminacion, trimestre))) },
        ]
      : []),
  ]

  const verificadores = unicos(filas.map((f) => f.verificador))
  const aniosAsignacion = unicos(filas.map((f) => anio(f.asignacion)))

  const total = (etapa: string) => filas.filter((f) => f.etapa === etapa).length
  const sumar = (campo: 'capital' | 'intereses' | 'saldoFavor') => pesos.format(filas.reduce((s, f) => s + f[campo], 0))
  const porEtapa = (categorias: string[], clave: (f: (typeof filas)[number]) => string) =>
    ETAPAS.map((etapa) => {
      const c = contar(filas.filter((f) => f.etapa === etapa), clave)
      return { nombre: NOMBRE_ETAPA[etapa], datos: categorias.map((k) => c.get(k) ?? 0) }
    })

  // Meses en orden cronológico.
  const periodo = (f: (typeof filas)[number]) => (f.asignacion ? `${mes(f.asignacion)} ${anio(f.asignacion)}` : 'Sin fecha')
  const periodos = [...new Set([...filas].sort((a, b) => (a.asignacion?.getTime() ?? 0) - (b.asignacion?.getTime() ?? 0)).map(periodo))]

  const porZona = [...contar(filas, (f) => f.zona)].sort((a, b) => b[1] - a[1])
  const recaudadores = [...contar(filas, (f) => f.recaudador)].sort((a, b) => b[1] - a[1]).map(([n]) => n)

  const detalle = [...contar(filas, (f) => [f.etapa, f.verificador, f.recaudador, f.tipo].join('|'))]
    .map(([k, n]) => ({ clave: k, partes: k.split('|'), n }))
    .sort((a, b) => a.clave.localeCompare(b.clave, 'es'))

  const profesionales = unicos(jornadas.map((m) => m.profesional))
  const sumaPor = (nombre: string, valor: (m: (typeof jornadas)[number]) => number) =>
    jornadas.filter((m) => m.profesional === nombre).reduce((s, m) => s + valor(m), 0)
  const si = jornadas.filter((m) => m.culminado === 'SI').length
  const no = jornadas.filter((m) => m.culminado === 'NO').length
  const efectividad = jornadas.length ? `${((si / jornadas.length) * 100).toFixed(1)} %` : '—'

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inicio"
        description={admin ? 'Todos los profesionales' : 'Casos asignados a su cargo'}
        actions={
          <form key={p.anio ?? ''} action="/api/exportar" className="flex items-center gap-2">
            {otrosFiltros.map(([nombre, valor]) => (
              <input key={nombre} type="hidden" name={nombre} value={valor} />
            ))}
            <Select name="anio" aria-label="Año a descargar" defaultValue={p.anio ?? aniosDescarga.find((a) => a !== 'Sin fecha') ?? ''}>
              {aniosDescarga.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
              <option value="">Todos los años</option>
            </Select>
            <button type="submit" className={`${buttonClass('primary')} whitespace-nowrap`}>
              Descargar Excel
            </button>
          </form>
        }
      />
      <Filtros ruta="/dashboard" filtros={filtros} valores={p} />

      <Seccion titulo="Análisis de matriz contable">
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <Indicador titulo="Total requerimientos" valor={filas.length} detalle={`de ${matriz.length} en total`} />
          {ETAPAS.map((e) => (
            <Indicador key={e} titulo={NOMBRE_ETAPA[e]} valor={total(e)} detalle={`de ${matriz.filter((f) => f.etapa === e).length} en total`} />
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Indicador titulo="Valor pendiente capital" valor={sumar('capital')} />
          <Indicador titulo="Valor pendiente intereses" valor={sumar('intereses')} />
          <Indicador titulo="Saldo a favor" valor={sumar('saldoFavor')} />
        </div>

        <Grafica titulo="Requerimientos por mes" tipo="barras" apilada etiquetas={periodos} series={porEtapa(periodos, periodo)} />
        <div className="grid gap-4 lg:grid-cols-2">
          <Grafica titulo="Requerimientos por etapa" tipo="dona" etiquetas={filas.length ? ETAPAS.map((e) => NOMBRE_ETAPA[e]) : []} series={[{ nombre: 'Cantidad', datos: ETAPAS.map(total) }]} />
          <Grafica titulo="Requerimientos por zona" tipo="barras" horizontal etiquetas={porZona.map(([z]) => z)} series={[{ nombre: 'Cantidad', datos: porZona.map(([, n]) => n) }]} />
        </div>
        <Grafica titulo="Profesionales a cargo del recaudador" tipo="barras" horizontal apilada etiquetas={recaudadores} series={porEtapa(recaudadores, (f) => f.recaudador)} />

        <div className={tableWrap}>
          <table className="w-full text-sm">
            <thead className={theadRow}>
              <tr>
                <th className={th}>Etapa</th>
                <th className={th}>Verificador</th>
                <th className={th}>Recaudador</th>
                <th className={th}>Tipo de información</th>
                <th className={th}>Cantidad</th>
              </tr>
            </thead>
            <tbody>
              {detalle.map((d) => (
                <tr key={d.clave} className={tr}>
                  {d.partes.map((parte, i) => (
                    <td key={i} className={td}>{parte}</td>
                  ))}
                  <td className={`${td} tabular-nums`}>{d.n}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Seccion>

      <Seccion titulo="Análisis de maratón contable">
        <div className="grid gap-3 sm:grid-cols-3">
          <Indicador titulo="Culminadas: sí" valor={si} />
          <Indicador titulo="Culminadas: no" valor={no} />
          <Indicador titulo="Efectividad de culminación" valor={efectividad} detalle={`${jornadas.length} casos programados`} />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Grafica titulo="Requerimientos por profesional" tipo="barras" etiquetas={profesionales} series={[
            { nombre: 'Total casos', datos: profesionales.map((n) => sumaPor(n, () => 1)) },
            { nombre: 'Total vigencias', datos: profesionales.map((n) => sumaPor(n, (m) => m.vigencias)) },
          ]} />
          <Grafica titulo="Estado de las verificaciones culminadas" tipo="barras" apilada etiquetas={profesionales} series={[
            { nombre: 'Sí', datos: profesionales.map((n) => sumaPor(n, (m) => (m.culminado === 'SI' ? 1 : 0))) },
            { nombre: 'No', datos: profesionales.map((n) => sumaPor(n, (m) => (m.culminado === 'NO' ? 1 : 0))) },
          ]} />
        </div>
        <Grafica titulo="Avance de la verificación (%) por recaudado" tipo="barras" horizontal sufijo=" %" etiquetas={jornadas.map((m, i) => `${i + 1}. ${m.empresa.slice(0, 40)}`)} series={[
          { nombre: '% estado verificación (programación)', datos: jornadas.map((m) => m.estado) },
          { nombre: '% avance (ejecución)', datos: jornadas.map((m) => m.avance) },
        ]} />
      </Seccion>

      {admin && (
        <Seccion titulo="Análisis de profesionales N1">
          <Grafica titulo="Casos y vigencias por profesional" tipo="barras" horizontal etiquetas={verificadores} series={[
            { nombre: 'Casos', datos: verificadores.map((n) => filas.filter((f) => f.verificador === n).length) },
            { nombre: 'Vigencias', datos: verificadores.map((n) => filas.filter((f) => f.verificador === n).reduce((s, f) => s + f.vigencias, 0)) },
          ]} />
          <Cruce titulo="Por profesional y etapa" filas={filas} anios={aniosAsignacion} claves={[(f) => f.verificador, (f) => f.etapa]} />
          <Cruce titulo="Por profesional" filas={filas} anios={aniosAsignacion} claves={[(f) => f.verificador]} />
        </Seccion>
      )}
    </div>
  )
}
