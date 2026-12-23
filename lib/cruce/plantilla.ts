// Lee y completa el archivo del cliente sin reconstruirlo: solo se tocan las celdas de la columna de clasificación.
import * as XLSX from 'xlsx'
import { normalizar } from './motor'

export const NOMBRE_HOJA = 'CLASIFICACION PROD'
export const NOMBRE_ARCHIVO = 'Listado productos consolidado.xlsx'

export type Plantilla = {
  bytes: Uint8Array
  hoja: string
  /** Letra de la columna que se completa. */
  columna: string
  productos: { fila: number; texto: string }[]
}

export function leerPlantilla(bytes: Uint8Array): Plantilla {
  const libro = XLSX.read(bytes, { type: 'array' })
  const hoja = libro.SheetNames.find((n) => normalizar(n) === NOMBRE_HOJA)
  if (!hoja) throw new Error(`El archivo debe tener una hoja llamada ${NOMBRE_HOJA}.`)
  const celdas = libro.Sheets[hoja]
  const rango = XLSX.utils.decode_range(celdas['!ref'] ?? 'A1')
  const texto = (r: number, c: number) => String(celdas[XLSX.utils.encode_cell({ r, c })]?.v ?? '')

  for (let r = rango.s.r; r <= Math.min(rango.e.r, rango.s.r + 20); r++) {
    for (let c = rango.s.c; c <= rango.e.c; c++) {
      if (normalizar(texto(r, c)) !== 'PRODUCTO') continue
      const productos = []
      for (let f = r + 1; f <= rango.e.r; f++) {
        if (texto(f, c).trim()) productos.push({ fila: f + 1, texto: texto(f, c) })
      }
      if (!productos.length) throw new Error('La columna PRODUCTO está vacía.')
      return { bytes, hoja, columna: XLSX.utils.encode_col(c + 1), productos }
    }
  }
  throw new Error('No se encontró la columna PRODUCTO.')
}

const escapar = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const atributo = (etiqueta: string, nombre: string) => etiqueta.match(new RegExp(`\\s${nombre}="([^"]*)"`))?.[1]

/** Devuelve una copia del archivo con los valores escritos en la columna de clasificación. */
export function completarPlantilla({ bytes, hoja, columna }: Plantilla, valores: Map<number, string>): Uint8Array {
  const zip = XLSX.CFB.read(bytes, { type: 'array' })
  const entrada = (ruta: string) => {
    const e = XLSX.CFB.find(zip, ruta)
    if (!e) throw new Error('El archivo no tiene el formato esperado.')
    return e
  }
  const leer = (ruta: string) => new TextDecoder().decode(new Uint8Array(entrada(ruta).content as ArrayLike<number>))

  const rid = [...leer('/xl/workbook.xml').matchAll(/<sheet\s[^>]*>/g)]
    .map((m) => m[0])
    .find((s) => atributo(s, 'name') === escapar(hoja))
  const destino = [...leer('/xl/_rels/workbook.xml.rels').matchAll(/<Relationship\s[^>]*>/g)]
    .map((m) => m[0])
    .find((r) => rid && atributo(r, 'Id') === atributo(rid, 'r:id'))
  if (!destino) throw new Error('El archivo no tiene el formato esperado.')
  const ruta = '/xl/' + atributo(destino, 'Target')!.replace(/^\/?(xl\/)?/, '')

  const numero = XLSX.utils.decode_col(columna)
  const xml = leer(ruta).replace(/(<row\s[^>]*?(?<!\/)>)([\s\S]*?)<\/row>/g, (fila, apertura: string, celdas: string) => {
    const n = Number(atributo(apertura, 'r'))
    const valor = valores.get(n)
    if (!valor) return fila
    const lista = celdas.match(/<c\s[^>]*?(\/>|>[\s\S]*?<\/c>)/g) ?? []
    const columnaDe = (c: string) => XLSX.utils.decode_col(atributo(c, 'r')!.replace(/\d+$/, ''))
    const actual = lista.findIndex((c) => columnaDe(c) === numero)
    // Se conserva el estilo de la celda; si no existe, el de la celda anterior.
    const estilo = atributo(lista[actual >= 0 ? actual : lista.length - 1] ?? '', 's')
    const celda = `<c r="${columna}${n}"${estilo ? ` s="${estilo}"` : ''} t="inlineStr"><is><t>${escapar(valor)}</t></is></c>`
    const posterior = lista.findIndex((c) => columnaDe(c) > numero)
    if (actual >= 0) lista[actual] = celda
    else lista.splice(posterior >= 0 ? posterior : lista.length, 0, celda)
    return apertura + lista.join('') + '</row>'
  })

  const e = entrada(ruta)
  e.content = new TextEncoder().encode(xml)
  e.size = e.content.length
  return new Uint8Array(XLSX.CFB.write(zip, { fileType: 'zip', type: 'array', compression: true }) as ArrayLike<number>)
}
