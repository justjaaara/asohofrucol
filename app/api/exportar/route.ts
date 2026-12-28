import { NextRequest } from 'next/server'
import { unauthorized } from '@/lib/api'
import { filtrarMaraton, filtrarMatriz, leerMaraton, leerMatriz } from '@/lib/analitica'
import { esAdmin, filtroPorRol } from '@/lib/permisos'
import { prisma } from '@/lib/prisma'
import { crearSabana } from '@/lib/sabana'
import { getCurrentUserFromRequest } from '@/lib/session'

// Descarga la sábana de datos con los mismos permisos y filtros de Inicio.
export async function GET(request: NextRequest) {
  const user = await getCurrentUserFromRequest(request)
  if (!user) return unauthorized()

  const filtros = Object.fromEntries(request.nextUrl.searchParams)
  const [matriz, jornadas] = await Promise.all([leerMatriz(user, filtros.anio), leerMaraton(user, filtros.anio)])
  const idsMatriz = filtrarMatriz(matriz, filtros, esAdmin(user.rol)).map((f) => f.id)
  const idsMaraton = filtrarMaraton(jornadas, filtros).map((f) => f.id)

  const include = {
    vigencias: { orderBy: { anio: 'asc' as const } },
    profesionalVerificacion: { select: { nombre: true } },
    creador: { select: { nombre: true } },
  }
  const [verificaciones, maraton] = await Promise.all([
    prisma.verificacion.findMany({
      where: filtroPorRol({ idVerificacion: { in: idsMatriz } }, user),
      include: { ...include, profesionalRecaudador: { select: { nombre: true } } },
      orderBy: { idVerificacion: 'asc' },
    }),
    prisma.maraton.findMany({
      where: filtroPorRol({ idMaraton: { in: idsMaraton } }, user),
      include,
      orderBy: { idMaraton: 'asc' },
    }),
  ])

  const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' })
  return new Response(crearSabana(verificaciones, maraton), {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="sabana_datos_${filtros.anio ? filtros.anio.replace(/\W+/g, '_') : 'todos'}_${hoy}.xlsx"`,
      'Cache-Control': 'no-store',
    },
  })
}
