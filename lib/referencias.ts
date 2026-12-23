import { createCipheriv, createDecipheriv, createHash, createHmac } from 'crypto'
import { prisma } from './prisma'

// Los navegadores reciben una referencia cifrada en lugar del número de documento.
const clave = () => createHash('sha256').update(`ref-profesional:${process.env.NEXTAUTH_SECRET}`).digest()

export function refProfesional(documento: bigint | string): string {
  const k = clave()
  const texto = String(documento)
  // IV derivado del documento: la misma persona produce siempre la misma referencia.
  const iv = createHmac('sha256', k).update(texto).digest().subarray(0, 12)
  const cipher = createCipheriv('aes-256-gcm', k, iv)
  const cifrado = Buffer.concat([cipher.update(texto), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), cifrado]).toString('base64url')
}

export function documentoDeRef(ref: unknown): bigint | null {
  if (typeof ref !== 'string' || !ref) return null
  try {
    const datos = Buffer.from(ref, 'base64url')
    const decipher = createDecipheriv('aes-256-gcm', clave(), datos.subarray(0, 12), { authTagLength: 16 })
    decipher.setAuthTag(datos.subarray(12, 28))
    return BigInt(Buffer.concat([decipher.update(datos.subarray(28)), decipher.final()]).toString())
  } catch {
    return null
  }
}

/** Cambia los documentos de un registro ya serializado por referencias. */
export function ocultarDocumentos<T>(dato: T): T {
  if (Array.isArray(dato)) return dato.map((d) => ocultarDocumentos(d)) as T
  if (!dato || typeof dato !== 'object') return dato
  const salida: Record<string, unknown> = {}
  for (const [campo, valor] of Object.entries(dato)) {
    if (campo === 'usuarioCreacion' || campo === 'usuarioModificacion') continue
    const esDocumento = campo === 'documento' || campo === 'idProfesionalRecaudador' || campo === 'idProfesionalVerificacion'
    salida[campo] = esDocumento && valor != null ? refProfesional(String(valor)) : ocultarDocumentos(valor)
  }
  return salida as T
}

export async function profesionalesActivos() {
  const lista = await prisma.profesional.findMany({
    where: { estado: true },
    orderBy: { nombre: 'asc' },
    select: { documento: true, nombre: true },
  })
  return lista.map((p) => ({ id: refProfesional(p.documento), nombre: p.nombre }))
}
