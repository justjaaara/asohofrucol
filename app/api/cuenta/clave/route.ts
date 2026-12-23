import { NextRequest } from 'next/server'
import { errorResponse, jsonResponse, unauthorized } from '@/lib/api'
import { hashClave, problemaDeClave, verificarClave } from '@/lib/credenciales'
import { prisma } from '@/lib/prisma'
import { getSesionFromRequest } from '@/lib/session'

export async function POST(request: NextRequest) {
  const user = await getSesionFromRequest(request)
  if (!user) return unauthorized()

  const body = await request.json().catch(() => null)
  const actual = typeof body?.actual === 'string' ? body.actual : ''
  const nueva = typeof body?.nueva === 'string' ? body.nueva : ''

  const p = await prisma.profesional.findUnique({ where: { documento: user.documento } })
  if (!p?.passwordHash || !(await verificarClave(actual, p.passwordHash))) {
    return errorResponse('La contraseña actual no es correcta')
  }
  const problema = problemaDeClave(nueva, user.documento)
  if (problema) return errorResponse(problema)
  if (nueva === actual) return errorResponse('La contraseña nueva debe ser distinta de la actual')

  await prisma.profesional.update({
    where: { documento: user.documento },
    data: { passwordHash: await hashClave(nueva) },
  })
  return jsonResponse({ ok: true })
}
