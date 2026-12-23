// Reglas de LOGICA_CRUCE_PRODUCTOS.md: buscar el texto del recaudador en el catálogo y clasificarlo.

/** [nombre, código, antes del corte, después del corte, es producto oficial] */
export type FilaCatalogo = (string | number)[]

export type Producto = { nombre: string; codigo: number; antes: string; despues: string }

export type Clasificacion = 'GRAVADO' | 'NO GRAVADO' | 'EXCLUIDO' | 'IMPORTADO' | 'REVISAR' | 'INCORRECTO' | ''

/** Lo que el usuario puede marcar a mano sobre una fila. */
export const MARCAS = ['GRAVADO', 'NO GRAVADO', 'EXCLUIDO', 'IMPORTADO'] as const
export type Marca = (typeof MARCAS)[number]

export const DEFINICIONES: [string, string][] = [
  ['GRAVADO', 'Son aquellos que están sujetos a una tarifa especifica de un tributo. (L.118/1994 y sus Modificatorios)'],
  ['NO GRAVADO', 'Un producto "no gravado" dentro del contexto de la Cuota de Fomento Hortifrutícola se refiere a aquellos que no están sujetos a la contribución parafiscal del 1% sobre su valor de venta. Esto significa que, por definición, no son frutas o hortalizas que la ley establece como sujetas a esta cuota.'],
  ['EXCLUIDO', 'Cuando el producto se encuentra gravado con la C.F.H. pero tienen alguna condición como: Cuando se adquiere el producto al proveedor que tiene la calidad de Recaudador, se encuentre al día y no se le efectuo la retención.'],
  ['IMPORTADO', 'Fruta u hortaliza que ha sido cultivada en otro país y traída al territorio nacional para su comercialización o consumo.'],
]

export type Resultado = {
  producto: Producto | null
  coincidencia: 'Exacto' | 'Aproximado' | 'No encontrado' | 'Vacío'
  clasificacion: Clasificacion
  codigo: number
  observacion: string
}

const PALABRAS_IGNORADAS = new Set(['KG', 'KGS', 'KILO', 'KILOS', 'K', 'U', 'UN', 'UND', 'UNDS', 'UNID', 'UNIDAD', 'B', 'E', 'G', 'GR', 'GRS', 'LB', 'LIBRA', 'PQT', 'PAQUETE', 'BOLSA', 'MALLA', 'GRANEL', 'X'])

const PROCESADO = /(^|[^A-ZÑ])(RALLAD[OA]S?|CORTAD[OA]S?|TROZOS?|TROZAD[OA]S?|JULIANAS?|PICAD[OA]S?|CUBOS?|CUBITOS?|LAMINAD[OA]S?)($|[^A-ZÑ])/

/** Mayúsculas, sin tildes ni diéresis (la Ñ se respeta) y con un solo espacio. */
export function normalizar(texto: unknown): string {
  return String(texto ?? '')
    .toUpperCase()
    .replace(/Ñ/g, '\u0001')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\u0001/g, 'Ñ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function crearIndice(catalogo: FilaCatalogo[], homologaciones: Record<string, number> = {}) {
  const indice = new Map<string, Producto>()
  const porCodigo = new Map<number, Producto>()
  const productoDe = (f: FilaCatalogo): Producto => ({ nombre: String(f[0]), codigo: Number(f[1]), antes: String(f[2]), despues: String(f[3]) })

  // Prioridad: producto oficial, homologación propia, equivalencia publicada.
  for (const f of catalogo.filter((f) => f[4])) {
    const p = productoDe(f)
    indice.set(normalizar(p.nombre), p)
    if (!porCodigo.has(p.codigo)) porCodigo.set(p.codigo, p)
  }
  for (const [texto, codigo] of Object.entries(homologaciones)) {
    const p = porCodigo.get(codigo)
    const clave = normalizar(texto)
    if (p && !indice.has(clave)) indice.set(clave, p)
  }
  for (const f of catalogo.filter((f) => !f[4])) {
    const clave = normalizar(f[0])
    if (indice.has(clave)) continue
    // La equivalencia hereda los datos del producto oficial.
    indice.set(clave, porCodigo.get(Number(f[1])) ?? productoDe(f))
  }
  return indice
}

export type Indice = ReturnType<typeof crearIndice>

function singulares(texto: string): string[] {
  const palabras = texto.split(' ')
  const formas = (p: string) => [p, ...(p.endsWith('S') ? [p.slice(0, -1)] : []), ...(p.endsWith('ES') ? [p.slice(0, -2)] : [])]
  const ultima = formas(palabras[palabras.length - 1]).map((u) => [...palabras.slice(0, -1), u].join(' '))
  const primera = formas(palabras[0]).map((u) => [u, ...palabras.slice(1)].join(' '))
  return [...new Set([...ultima, ...primera])]
}

/** Quita códigos al inicio, cantidades al final y palabras de unidad o empaque. */
export function limpiar(texto: string): string {
  let palabras = texto.replace(/[*()/,;:]+/g, ' ').replace(/\.(?!\d)/g, ' ').split(/\s+/).filter(Boolean)
  const quitarInicio = (p: string) => /\d/.test(p) || /^[A-Z]{1,4}-[A-Z]{1,4}$/.test(p) || PALABRAS_IGNORADAS.has(p)
  const quitarFinal = (p: string) => /^X?\d+([.,]\d+)?(KG|KGS|G|GR|GRS|LB|U|UND|ML|L)?$/.test(p) || PALABRAS_IGNORADAS.has(p)
  while (palabras.length > 1 && quitarInicio(palabras[0])) palabras = palabras.slice(1)
  while (palabras.length > 1 && quitarFinal(palabras[palabras.length - 1])) palabras = palabras.slice(0, -1)
  return palabras.join(' ')
}

/** Distancia de edición contando el intercambio de dos letras como un solo cambio. */
function distancia(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 0; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
    }
  }
  return d[a.length][b.length]
}

function parecido(texto: string, indice: Indice): Producto | null {
  if (texto.length < 5) return null
  const maximo = texto.length >= 8 ? 2 : 1
  let mejor = maximo + 1
  let candidatos: Producto[] = []
  for (const [nombre, p] of indice) {
    if (nombre[0] !== texto[0] || Math.abs(nombre.length - texto.length) > maximo) continue
    const d = distancia(texto, nombre)
    if (d < mejor) {
      mejor = d
      candidatos = [p]
    } else if (d === mejor) candidatos.push(p)
  }
  // Si dos productos distintos quedan igual de cerca, no se elige ninguno.
  return candidatos.length && new Set(candidatos.map((p) => p.codigo)).size === 1 ? candidatos[0] : null
}

export function buscar(texto: string, indice: Indice, editadoPorUsuario = false): Pick<Resultado, 'producto' | 'coincidencia'> {
  const base = normalizar(texto)
  if (!base) return { producto: null, coincidencia: 'Vacío' }
  const exacto = indice.get(base)
  if (exacto) return { producto: exacto, coincidencia: 'Exacto' }
  const no = { producto: null, coincidencia: 'No encontrado' as const }
  if (editadoPorUsuario) return no
  const si = (producto: Producto) => ({ producto, coincidencia: 'Aproximado' as const })

  const limpio = limpiar(base)
  const palabras = limpio.split(' ')
  for (let n = palabras.length; n > 0; n--) {
    for (const forma of singulares(palabras.slice(0, n).join(' '))) {
      const p = indice.get(forma)
      if (p) return si(p)
    }
  }
  const similar = parecido(limpio, indice) ?? parecido(palabras[0], indice)
  if (similar) return si(similar)
  const primera = indice.get(base.split(' ')[0])
  return primera ? si(primera) : no
}

const CLASIFICACION_CATALOGO: Record<string, Clasificacion> = {
  SUJETOS: 'GRAVADO',
  'PNSR NO SUJETOS': 'NO GRAVADO',
  REVISAR: 'REVISAR',
}

/** periodo en formato AAAA-MM; sin periodo no se clasifica. */
export function cruzar(reportado: string, evaluar: string, periodo: string, indice: Indice, marca?: Marca): Resultado {
  const editado = normalizar(evaluar) !== '' && normalizar(evaluar) !== normalizar(reportado)
  const texto = editado ? evaluar : reportado
  const { producto, coincidencia } = buscar(texto, indice, editado)
  const notas: string[] = []
  if (coincidencia === 'Aproximado') notas.push('Producto aproximado')
  const fin = (clasificacion: Clasificacion, codigo: number): Resultado => ({ producto, coincidencia, clasificacion, codigo, observacion: notas.join('. ') })

  if (marca === 'NO GRAVADO') return fin(marca, 0)
  if (marca) return fin(marca, producto?.codigo ?? 0)
  if (PROCESADO.test(normalizar(texto))) {
    notas.push('Producto procesado')
    return fin('NO GRAVADO', 0)
  }
  if (!producto) {
    notas.push(coincidencia === 'Vacío' ? 'Producto vacío' : 'No está en el catálogo')
    return fin('INCORRECTO', 0)
  }
  if (!periodo) {
    notas.push('Falta el periodo')
    return fin('', producto.codigo)
  }
  const clasificacion = CLASIFICACION_CATALOGO[periodo <= '2020-12' ? producto.antes : producto.despues] ?? 'REVISAR'
  if (clasificacion === 'NO GRAVADO') notas.push('No sujeto según el catálogo')
  if (clasificacion === 'REVISAR') notas.push('Revisar la clasificación')
  return fin(clasificacion, producto.codigo)
}
