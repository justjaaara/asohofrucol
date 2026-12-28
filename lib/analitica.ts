import { prisma } from './prisma'
import { filtroPorRol } from './permisos'

// Mismos cálculos del informe de Power BI (hojas Matriz, Maraton y Prof. N1).

export const ETAPAS = ['VERIFICACIONES', 'CULMINADOS Y TRASLADO AI', 'INACTIVACIÓN-CONCURSAL', 'DESISTIMIENTO']

const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
export const NOMBRES_MES = MESES

export const anio = (f: Date | null) => (f ? String(f.getUTCFullYear()) : 'Sin fecha')
export const mes = (f: Date | null) => (f ? MESES[f.getUTCMonth()] : 'Sin fecha')
export const trimestre = (f: Date | null) => (f ? `Trim${Math.floor(f.getUTCMonth() / 3) + 1}` : 'Sin fecha')

export function edad(entrega: Date | null) {
  if (!entrega) return 'No aplica'
  const hoy = new Date()
  const meses = (hoy.getFullYear() - entrega.getUTCFullYear()) * 12 + hoy.getMonth() - entrega.getUTCMonth()
  if (meses > 18) return 'Mayor a 18 meses'
  return meses >= 12 ? 'De 12 a 18 meses' : 'De 0 a 12 meses'
}

export const unicos = (valores: string[]) => [...new Set(valores)].sort((a, b) => a.localeCompare(b, 'es'))

export function contar<T>(filas: T[], clave: (f: T) => string) {
  const m = new Map<string, number>()
  for (const f of filas) m.set(clave(f), (m.get(clave(f)) ?? 0) + 1)
  return m
}

type Usuario = { documento: bigint; rol: string }

// Con un año, la base devuelve solo ese año; así la descarga no crece con el histórico.
function delAnio(campo: string, valor?: string) {
  if (!valor || !/^\d{4}$/.test(valor)) return {}
  const n = Number(valor)
  return { [campo]: { gte: new Date(Date.UTC(n, 0, 1)), lt: new Date(Date.UTC(n + 1, 0, 1)) } }
}

export async function leerMatriz(user: Usuario, soloAnio?: string) {
  const filas = await prisma.verificacion.findMany({
    where: filtroPorRol(delAnio('fechaAsignacion', soloAnio), user),
    include: {
      profesionalVerificacion: { select: { nombre: true } },
      profesionalRecaudador: { select: { nombre: true } },
      vigencias: { where: { marcado: true }, select: { anio: true } },
    },
  })
  return filas.map((v) => ({
    id: v.idVerificacion,
    etapa: v.etapa,
    tipo: v.tipoInformacion,
    zona: v.zona ?? 'Sin zona',
    verificador: v.profesionalVerificacion.nombre.toUpperCase(),
    recaudador: v.profesionalRecaudador.nombre.toUpperCase(),
    asignacion: v.fechaAsignacion,
    culminacion: v.fechaCulminacion,
    edad: edad(v.fechaEntregaInformacion),
    vigencias: v.vigencias.length,
    capital: Number(v.valorPendienteCapital ?? 0),
    intereses: Number(v.valorPendienteIntereses ?? 0),
    saldoFavor: Number(v.valorSaldoFavor ?? 0),
  }))
}

export type FilaMatriz = Awaited<ReturnType<typeof leerMatriz>>[number]

export async function leerMaraton(user: Usuario, soloAnio?: string) {
  const filas = await prisma.maraton.findMany({
    where: filtroPorRol(delAnio('fechaMaraton', soloAnio), user),
    include: { profesionalVerificacion: { select: { nombre: true } } },
  })
  return filas.map((m) => ({
    id: m.idMaraton,
    fecha: m.fechaMaraton,
    profesional: m.profesionalVerificacion?.nombre.toUpperCase() ?? 'SIN ASIGNAR',
    empresa: m.razonSocial ?? String(m.nit),
    vigencias: m.numeroVigencias ?? 0,
    culminado: m.culminado?.trim().toUpperCase() ?? '',
    estado: Number(m.porcentajeEstadoVerificacion ?? 0),
    avance: Number(m.porcentajeAvance ?? 0),
  }))
}

export type FiltrosInicio = Record<string, string | undefined>

export type FilaMaraton = Awaited<ReturnType<typeof leerMaraton>>[number]

const culminacion = (fecha: Date | null, valor: (f: Date | null) => string) => (fecha ? valor(fecha) : 'Activos')

// Los usan las gráficas de Inicio y la descarga en Excel. Los filtros de etapa y
// culminación son de la sección Prof. N1: solo aplican para administradores.
export function filtrarMatriz(filas: FilaMatriz[], p: FiltrosInicio, admin: boolean) {
  return filas.filter(
    (f) =>
      (!p.profesional || f.verificador === p.profesional) &&
      (!p.anio || anio(f.asignacion) === p.anio) &&
      (!p.trimestre || trimestre(f.asignacion) === p.trimestre) &&
      (!p.mes || mes(f.asignacion) === p.mes) &&
      (!p.edad || f.edad === p.edad) &&
      (!admin || !p.etapa || f.etapa === p.etapa) &&
      (!admin || !p.anioCulminacion || culminacion(f.culminacion, anio) === p.anioCulminacion) &&
      (!admin || !p.trimestreCulminacion || culminacion(f.culminacion, trimestre) === p.trimestreCulminacion),
  )
}

export function filtrarMaraton(filas: FilaMaraton[], p: FiltrosInicio) {
  return filas.filter(
    (m) =>
      (!p.profesional || m.profesional === p.profesional) &&
      (!p.anio || anio(m.fecha) === p.anio) &&
      (!p.trimestre || trimestre(m.fecha) === p.trimestre) &&
      (!p.mes || mes(m.fecha) === p.mes),
  )
}
