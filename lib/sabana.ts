// Arma el libro de Excel con la sábana de datos: una hoja de verificaciones y otra de maratón.
import * as XLSX from 'xlsx'

type Numero = { toString(): string } | number | bigint | null
type Persona = { nombre: string } | null
type Vigencia = { anio: number; marcado: boolean }

type Comun = {
  nit: bigint
  razonSocial: string | null
  recaudadorIdentificado: string | null
  porcentajeAvance: Numero
  valorPendienteCapital: Numero
  valorPendienteIntereses: Numero
  valorSaldoFavor: Numero
  usoPTNuevo: string | null
  profesionalVerificacion: Persona
  creador: Persona
  fechaCreacion: Date
  fechaModificacion: Date | null
  vigencias: Vigencia[]
}

export type VerificacionSabana = Comun & {
  idVerificacion: number
  etapa: string
  tipoInformacion: string
  zona: string | null
  profesionalRecaudador: Persona
  fechaEntregaInformacion: Date | null
  fechaAsignacion: Date | null
  informacionCompleta: string | null
  fechaCulminacion: Date | null
  fechaTrasladoRecaudador: Date | null
  fechaTrasladoAuditoria: Date | null
  estadoActual: string | null
  detalleCertificacion: string | null
  observacionProfesional: string | null
  biable: string | null
  correo: string | null
  digitacion: string | null
  motivoRequerimiento: string | null
  envioRequerimiento: string | null
  programacionGestionPresencial: string | null
  verificacionContable: string | null
}

export type MaratonSabana = Comun & {
  idMaraton: number
  fechaMaraton: Date | null
  numeroVigencias: number | null
  porcentajeEstadoVerificacion: Numero
  culminado: string | null
  totalAvance: Numero
  observacionCulminacion: string | null
  observacionCoordinacion: string | null
}

type Columna<T> = [titulo: string, valor: (f: T) => unknown, formato?: string]

const FECHA = 'dd/mm/yyyy'
const PESOS = '#,##0.00'
const numero = (v: Numero) => (v === null ? null : Number(v.toString()))
const vigencias = (lista: Vigencia[], soloMarcadas = false) =>
  lista.filter((v) => !soloMarcadas || v.marcado).map((v) => v.anio).join(', ')

const comunes: Columna<Comun>[] = [
  ['Vigencias', (f) => vigencias(f.vigencias)],
  ['Vigencias marcadas', (f) => vigencias(f.vigencias, true)],
  ['% de avance', (f) => numero(f.porcentajeAvance)],
  ['Valor pendiente capital', (f) => numero(f.valorPendienteCapital), PESOS],
  ['Valor pendiente intereses', (f) => numero(f.valorPendienteIntereses), PESOS],
  ['Saldo a favor', (f) => numero(f.valorSaldoFavor), PESOS],
  ['Uso PT nuevo', (f) => f.usoPTNuevo],
]
const registro: Columna<Comun>[] = [
  ['Creado por', (f) => f.creador?.nombre],
  ['Fecha de creación', (f) => f.fechaCreacion, FECHA],
  ['Última modificación', (f) => f.fechaModificacion, FECHA],
]

const columnasVerificacion: Columna<VerificacionSabana>[] = [
  ['ID', (f) => f.idVerificacion],
  ['Etapa', (f) => f.etapa],
  ['Estado actual', (f) => f.estadoActual],
  ['NIT', (f) => Number(f.nit), '0'],
  ['Razón social', (f) => f.razonSocial],
  ['Zona', (f) => f.zona],
  ['Tipo de información', (f) => f.tipoInformacion],
  ['Profesional verificador', (f) => f.profesionalVerificacion?.nombre],
  ['Profesional recaudador', (f) => f.profesionalRecaudador?.nombre],
  ['Recaudador identificado', (f) => f.recaudadorIdentificado],
  ['Fecha entrega información', (f) => f.fechaEntregaInformacion, FECHA],
  ['Fecha asignación', (f) => f.fechaAsignacion, FECHA],
  ['Información completa', (f) => f.informacionCompleta],
  ['Fecha culminación', (f) => f.fechaCulminacion, FECHA],
  ['Fecha traslado recaudador', (f) => f.fechaTrasladoRecaudador, FECHA],
  ['Fecha traslado auditoría', (f) => f.fechaTrasladoAuditoria, FECHA],
  ...comunes,
  ['Detalle certificación', (f) => f.detalleCertificacion],
  ['Observación del profesional', (f) => f.observacionProfesional],
  ['Biable', (f) => f.biable],
  ['Correo', (f) => f.correo],
  ['Digitación', (f) => f.digitacion],
  ['Motivo del requerimiento', (f) => f.motivoRequerimiento],
  ['Envío del requerimiento', (f) => f.envioRequerimiento],
  ['Programación gestión presencial', (f) => f.programacionGestionPresencial],
  ['Verificación contable', (f) => f.verificacionContable],
  ...registro,
]

const columnasMaraton: Columna<MaratonSabana>[] = [
  ['ID', (f) => f.idMaraton],
  ['Fecha maratón', (f) => f.fechaMaraton, FECHA],
  ['NIT', (f) => Number(f.nit), '0'],
  ['Razón social', (f) => f.razonSocial],
  ['Profesional a cargo', (f) => f.profesionalVerificacion?.nombre],
  ['Recaudador identificado', (f) => f.recaudadorIdentificado],
  ['Número de vigencias', (f) => f.numeroVigencias],
  ['% estado verificación', (f) => numero(f.porcentajeEstadoVerificacion)],
  ['Culminado', (f) => f.culminado],
  ['Total avance', (f) => numero(f.totalAvance)],
  ...comunes,
  ['Observación de culminación', (f) => f.observacionCulminacion],
  ['Observación de coordinación', (f) => f.observacionCoordinacion],
  ...registro,
]

// Se escribe el número de serie de Excel para que la zona horaria no corra las fechas un día.
const serie = (f: Date) => f.getTime() / 86_400_000 + 25_569

function hoja<T>(columnas: Columna<T>[], filas: T[]) {
  const datos = filas.map((f) =>
    columnas.map(([, valor]) => {
      const v = valor(f)
      return v instanceof Date ? serie(v) : (v ?? null)
    }),
  )
  const ws = XLSX.utils.aoa_to_sheet([columnas.map(([titulo]) => titulo), ...datos])
  columnas.forEach(([, , formato], c) => {
    if (!formato) return
    for (let r = 1; r <= filas.length; r++) {
      const celda = ws[XLSX.utils.encode_cell({ r, c })]
      if (celda?.t === 'n') celda.z = formato
    }
  })
  ws['!cols'] = columnas.map(([titulo]) => ({ wch: Math.max(14, titulo.length + 2) }))
  ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: filas.length, c: columnas.length - 1 } }) }
  return ws
}

export function crearSabana(verificaciones: VerificacionSabana[], maraton: MaratonSabana[]): ArrayBuffer {
  const libro = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(libro, hoja(columnasVerificacion, verificaciones), 'Verificaciones')
  XLSX.utils.book_append_sheet(libro, hoja(columnasMaraton, maraton), 'Maratón')
  return XLSX.write(libro, { type: 'array', bookType: 'xlsx', compression: true })
}
