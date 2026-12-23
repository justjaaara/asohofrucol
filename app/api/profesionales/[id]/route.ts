import { NextRequest } from 'next/server'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getCurrentUserFromRequest } from '@/lib/session'
import { jsonResponse, errorResponse, notFound, unauthorized, forbidden } from '@/lib/api'
import { hashClave, problemaDeClave } from '@/lib/credenciales'
import { esAdmin } from '@/lib/permisos'
import { usuarioDesdeCorreo } from '@/lib/usuario'

const profesionalSelect = {
  documento: true,
  nombre: true,
  correo: true,
  usuario: true,
  zonas: true,
  idRol: true,
  estado: true,
  rol: true,
} as const

function parseDocumento(id: string): bigint | null {
  try {
    return BigInt(id)
  } catch {
    return null
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const user = await getCurrentUserFromRequest(request)
  if (!user) return unauthorized()

  const documento = parseDocumento(id)
  if (!documento) return notFound()

  if (!esAdmin(user.rol) && user.documento !== documento) {
    return forbidden()
  }

  const profesional = await prisma.profesional.findUnique({
    where: { documento },
    select: profesionalSelect,
  })
  if (!profesional) return notFound()

  return jsonResponse(profesional)
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const user = await getCurrentUserFromRequest(request)
  if (!user) return unauthorized()

  const documento = parseDocumento(id)
  if (!documento) return notFound()

  const admin = esAdmin(user.rol)
  if (!admin && user.documento !== documento) {
    return forbidden()
  }

  const profesional = await prisma.profesional.findUnique({
    where: { documento },
  })
  if (!profesional) return notFound()

  const body = await request.json()
  const { nombre, correo, zonas, idRol, password } = body

  const data: Prisma.ProfesionalUncheckedUpdateInput = {}
  if (nombre !== undefined) data.nombre = nombre
  if (correo !== undefined) data.correo = correo || null
  if (Array.isArray(zonas)) data.zonas = zonas.filter((z) => typeof z === 'string')
  if (admin && idRol !== undefined) data.idRol = Number(idRol)

  // La clave propia se cambia en /cambiar-clave, que exige la actual.
  if (typeof password === 'string' && password) {
    if (user.documento === documento) return errorResponse('Cambie su contraseña desde "Cambiar clave"')
    const problema = problemaDeClave(password, documento)
    if (problema) return errorResponse(problema)
    data.passwordHash = await hashClave(password, { temporal: true })
  }

  // El usuario de ingreso solo cambia cuando un administrador cambia el correo.
  const usuario = typeof correo === 'string' ? usuarioDesdeCorreo(correo) : null
  if (admin && usuario && usuario !== profesional.usuario) {
    if (await prisma.profesional.findUnique({ where: { usuario } })) {
      return errorResponse(`El usuario ${usuario} ya está en uso`, 409)
    }
    data.usuario = usuario
  }

  const updated = await prisma.profesional.update({
    where: { documento },
    data,
    select: profesionalSelect,
  })

  return jsonResponse(updated)
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUserFromRequest(request)
  if (!user || !esAdmin(user.rol)) return forbidden()

  const { id } = await params
  const documento = parseDocumento(id)
  if (!documento) return notFound()

  const profesional = await prisma.profesional.findUnique({
    where: { documento },
  })
  if (!profesional) return notFound()

  await prisma.profesional.update({
    where: { documento },
    data: { estado: false },
  })

  return jsonResponse({ ok: true })
}
