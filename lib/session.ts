import { getToken, type JWT } from 'next-auth/jwt'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { NextRequest } from 'next/server'
import { esTemporal, huellaClave } from './credenciales'
import { prisma } from './prisma'

type GetTokenReq = Parameters<typeof getToken>[0]['req']

function leerToken(req: GetTokenReq, nombres: string[]) {
  // El nombre de la cookie depende del protocolo real, no de NEXTAUTH_URL.
  const secureCookie = nombres.some((n) => n.startsWith('__Secure-next-auth.session-token'))
  return getToken({ req, secret: process.env.NEXTAUTH_SECRET, secureCookie })
}

// El token solo identifica: estado, rol y clave vigentes se leen de la base.
async function cargarUsuario(token: JWT | null) {
  if (!token?.documento || !token.huella) return null
  const p = await prisma.profesional.findUnique({
    where: { documento: BigInt(token.documento) },
    include: { rol: true },
  })
  if (!p?.estado || !p.passwordHash || huellaClave(p.passwordHash) !== token.huella) return null
  return {
    documento: p.documento,
    idRol: p.idRol,
    rol: p.rol.nombre,
    nombre: p.nombre,
    debeCambiarClave: Boolean(token.debeCambiarClave) || esTemporal(p.passwordHash),
  }
}

/** Sesión vigente, aunque tenga pendiente cambiar la clave. */
export async function getSesion() {
  const [store, lista] = await Promise.all([cookies(), headers()])
  const req = { cookies: store, headers: lista } as unknown as GetTokenReq
  return cargarUsuario(await leerToken(req, store.getAll().map((c) => c.name)))
}

export async function getCurrentUser() {
  const user = await getSesion()
  if (user?.debeCambiarClave) redirect('/cambiar-clave')
  return user
}

export async function getSesionFromRequest(req: NextRequest) {
  return cargarUsuario(await leerToken(req, req.cookies.getAll().map((c) => c.name)))
}

export async function getCurrentUserFromRequest(req: NextRequest) {
  const user = await getSesionFromRequest(req)
  return user && !user.debeCambiarClave ? user : null
}
