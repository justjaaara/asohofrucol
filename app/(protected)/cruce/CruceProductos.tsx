'use client'

import { useMemo, useState } from 'react'
import catalogo from '@/lib/cruce/catalogo.json'
import { crearIndice, cruzar, normalizar, DEFINICIONES, MARCAS, type Marca } from '@/lib/cruce/motor'
import type { Plantilla } from '@/lib/cruce/plantilla'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Field, Input, Select } from '@/components/ui/Field'
import { tableWrap, theadRow, th, tr, td } from '@/components/ui/table'

type Fila = { texto: string; numero: number; evaluar: string; marca?: Marca }
type Archivo = { plantilla: Plantilla; filas: Fila[] }

const GUARDADAS = 'asohofrucol.homologaciones'
const VISIBLES = 200

function leerGuardadas(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(GUARDADAS) ?? '{}')
  } catch {
    return {}
  }
}

export function CruceProductos() {
  const [archivo, setArchivo] = useState<Archivo | null>(null)
  // Por defecto el mes actual: aplica la clasificación posterior a la fecha de corte.
  const [periodo, setPeriodo] = useState(() => new Date().toISOString().slice(0, 7))
  const [filtro, setFiltro] = useState('')
  const [aviso, setAviso] = useState('')
  const [homologaciones, setHomologaciones] = useState<Record<string, number>>({})

  const indice = useMemo(() => crearIndice(catalogo, homologaciones), [homologaciones])

  const cruce = useMemo(() => {
    // Los textos repetidos se buscan una sola vez.
    const memo = new Map<string, ReturnType<typeof cruzar>>()
    return (archivo?.filas ?? []).map((fila) => {
      const reportado = fila.texto
      const clave = [reportado, fila.evaluar, fila.marca ?? ''].join('\u0001')
      let resultado = memo.get(clave)
      if (!resultado) {
        resultado = cruzar(reportado, fila.evaluar, periodo, indice, fila.marca)
        memo.set(clave, resultado)
      }
      return { fila, reportado, resultado }
    })
  }, [archivo, periodo, indice])

  const conteo = new Map<string, number>()
  for (const { resultado } of cruce) conteo.set(resultado.clasificacion, (conteo.get(resultado.clasificacion) ?? 0) + 1)
  const pendientes = cruce.filter((c) => !(MARCAS as readonly string[]).includes(c.resultado.clasificacion)).length
  const filtradas = cruce.map((c, i) => ({ ...c, i })).filter((c) => !filtro ||
    (filtro === 'PENDIENTES' ? !(MARCAS as readonly string[]).includes(c.resultado.clasificacion) : c.resultado.clasificacion === filtro))

  async function abrir(file: File) {
    setAviso('')
    try {
      const { leerPlantilla } = await import('@/lib/cruce/plantilla')
      const plantilla = leerPlantilla(new Uint8Array(await file.arrayBuffer()))
      setArchivo({ plantilla, filas: plantilla.productos.map((p) => ({ texto: p.texto, numero: p.fila, evaluar: '' })) })
      setHomologaciones(leerGuardadas())
      setFiltro('')
    } catch (error) {
      setArchivo(null)
      setAviso(error instanceof Error ? error.message : 'No se pudo leer el archivo.')
    }
  }

  function cambiar(i: number, cambio: Partial<Fila>, aIguales = false) {
    setArchivo((a) => {
      if (!a) return a
      const texto = normalizar(a.filas[i].texto)
      return { ...a, filas: a.filas.map((f, j) => (j === i || (aIguales && normalizar(f.texto) === texto) ? { ...f, ...cambio } : f)) }
    })
  }

  function guardarHomologaciones() {
    const nuevas = { ...leerGuardadas() }
    let total = 0
    for (const { fila, reportado, resultado } of cruce) {
      if (fila.evaluar && resultado.producto && normalizar(fila.evaluar) !== normalizar(reportado)) {
        nuevas[normalizar(reportado)] = resultado.producto.codigo
        total++
      }
    }
    localStorage.setItem(GUARDADAS, JSON.stringify(nuevas))
    setHomologaciones(nuevas)
    setAviso(total ? `Se guardaron las homologaciones de ${total} fila(s) en este navegador.` : 'No hay correcciones reconocidas para guardar.')
  }

  async function descargar() {
    if (!archivo) return
    try {
      const { completarPlantilla, NOMBRE_ARCHIVO } = await import('@/lib/cruce/plantilla')
      // Las filas sin resolver (REVISAR o INCORRECTO) quedan vacías.
      const valores = new Map(
        cruce
          .filter((c) => (MARCAS as readonly string[]).includes(c.resultado.clasificacion))
          .map((c) => [c.fila.numero, c.resultado.clasificacion])
      )
      const contenido = completarPlantilla(archivo.plantilla, valores)
      const url = URL.createObjectURL(new Blob([contenido as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
      const enlace = document.createElement('a')
      enlace.href = url
      enlace.download = NOMBRE_ARCHIVO
      enlace.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      setAviso(error instanceof Error ? error.message : 'No se pudo generar el archivo.')
    }
  }

  return (
    <div className="space-y-4">
      <Card className="grid gap-4 p-4 sm:grid-cols-3">
        <Field label="Listado de productos (.xlsx)" htmlFor="archivo" required>
          <input id="archivo" type="file" accept=".xlsx" className="text-sm text-fg" onChange={(e) => e.target.files?.[0] && abrir(e.target.files[0])} />
        </Field>
        <Field label="Periodo a evaluar" htmlFor="periodo" required>
          <Input id="periodo" type="month" value={periodo} onChange={(e) => setPeriodo(e.target.value)} />
        </Field>
      </Card>

      {aviso && <p className="rounded-md bg-aviso-bg px-3 py-2 text-sm text-aviso-fg">{aviso}</p>}

      {archivo && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <Select aria-label="Filtrar por clasificación" value={filtro} onChange={(e) => setFiltro(e.target.value)} className="max-w-60">
              <option value="">Todas ({cruce.length})</option>
              <option value="PENDIENTES">Sin resolver ({pendientes})</option>
              {[...conteo].filter(([c]) => c).map(([c, n]) => (
                <option key={c} value={c}>{c} ({n})</option>
              ))}
            </Select>
            <Button type="button" variant="secondary" onClick={guardarHomologaciones}>Guardar homologaciones</Button>
            <Button type="button" onClick={descargar} disabled={!periodo}>Descargar Excel</Button>
            {!periodo && <span className="text-sm text-muted">Indique el periodo para clasificar y descargar.</span>}
          </div>

          {periodo && pendientes > 0 && (
            <p className="rounded-md bg-aviso-bg px-3 py-2 text-sm text-aviso-fg">
              {pendientes} de {cruce.length} filas están sin resolver y saldrán vacías en el archivo. Fíltrelas con «Sin resolver» y márquelas o corrija el producto a evaluar.
            </p>
          )}

          <div className={tableWrap}>
            <table className="min-w-full text-sm">
              <thead className={theadRow}>
                <tr>
                  {['Producto reportado', 'Producto a evaluar', 'Se toma como', 'Código', 'Clasificación', 'Marcar', 'Observación'].map((t) => (
                    <th key={t} className={th}>{t}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtradas.slice(0, VISIBLES).map(({ fila, reportado, resultado, i }) => (
                  <tr key={i} className={tr}>
                    <td className={td}>{reportado}</td>
                    <td className={td}>
                      <Input aria-label="Producto a evaluar" className="min-w-52" value={fila.evaluar} placeholder={reportado} onChange={(e) => cambiar(i, { evaluar: e.target.value })} />
                    </td>
                    <td className={td}>{resultado.producto?.nombre ?? '-'}</td>
                    <td className={`${td} tabular-nums`}>{resultado.codigo}</td>
                    <td className={`${td} whitespace-nowrap font-medium`}>{resultado.clasificacion || '-'}</td>
                    <td className={td}>
                      <Select aria-label="Marcar a mano" className="min-w-40" value={fila.marca ?? ''} onChange={(e) => cambiar(i, { marca: (e.target.value || undefined) as Marca | undefined }, true)}>
                        <option value="">Automático</option>
                        {MARCAS.map((m) => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </Select>
                    </td>
                    <td className={`${td} text-xs text-muted`}>{resultado.observacion}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted">
            {filtradas.length > VISIBLES ? `Se muestran ${VISIBLES} de ${filtradas.length} filas; la descarga incluye todas. ` : ''}
            Una marca se aplica a todas las filas con el mismo producto reportado.
          </p>
        </>
      )}

      <Card className="p-4">
        <h2 className="mb-2 text-sm font-semibold text-fg">Clasificación de productos</h2>
        <dl className="space-y-2 text-sm">
          {DEFINICIONES.map(([nombre, texto]) => (
            <div key={nombre}>
              <dt className="font-medium text-fg">{nombre}</dt>
              <dd className="text-muted">{texto}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </div>
  )
}
