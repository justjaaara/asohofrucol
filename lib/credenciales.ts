import { createHash, randomInt } from 'crypto'
import { compare, hash } from 'bcryptjs'

// Una clave temporal se marca en el propio hash: obliga a cambiarla al ingresar.
const PREFIJO_TEMPORAL = 'tmp:'

export async function hashClave(clave: string, { temporal = false } = {}) {
  const hashed = await hash(clave, 10)
  return temporal ? PREFIJO_TEMPORAL + hashed : hashed
}

export const esTemporal = (guardado: string) => guardado.startsWith(PREFIJO_TEMPORAL)

export const verificarClave = (clave: string, guardado: string) =>
  compare(clave, esTemporal(guardado) ? guardado.slice(PREFIJO_TEMPORAL.length) : guardado)

// Cambia cuando cambia la clave, y con eso se cierran las sesiones abiertas.
export const huellaClave = (guardado: string) =>
  createHash('sha256').update(guardado).digest('base64url').slice(0, 22)

/** Devuelve el motivo por el que la clave no sirve, o null si es aceptable. */
export function problemaDeClave(clave: string, documento: bigint | string): string | null {
  if (clave.length < 8) return 'La contraseña debe tener al menos 8 caracteres'
  if (clave.includes(String(documento))) return 'La contraseña no puede contener el número de documento'
  if (/^\d+$/.test(clave)) return 'La contraseña no puede ser solo números'
  return null
}

export function generarClaveTemporal() {
  // Sin caracteres que se confundan al dictarlos (0/O, 1/l/I).
  const letras = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ'
  const todos = letras + '23456789'
  return letras[randomInt(letras.length)] + Array.from({ length: 11 }, () => todos[randomInt(todos.length)]).join('')
}
