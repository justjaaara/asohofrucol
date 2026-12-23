/**
 * Asigna una clave temporal a las cuentas cuya contraseña sigue siendo el documento.
 * Uso: npx tsx prisma/restablecer-claves.ts            (simulación)
 *      npx tsx prisma/restablecer-claves.ts --aplicar  (escribe en la base)
 *
 * Aplicar solo cuando el sitio publicado ya tenga esta versión: la anterior no
 * reconoce las claves temporales.
 */
import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'
import { generarClaveTemporal, hashClave, verificarClave } from '../lib/credenciales'
import { guardarClaves } from './guardar-claves'

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) })

async function main() {
  const aplicar = process.argv.includes('--aplicar')
  const cuentas = await prisma.profesional.findMany({
    where: { passwordHash: { not: null } },
    select: { documento: true, nombre: true, usuario: true, passwordHash: true },
    orderBy: { nombre: 'asc' },
  })
  const claves: { nombre: string; usuario: string; clave: string }[] = []
  let afectadas = 0

  for (const c of cuentas) {
    if (!c.usuario || !(await verificarClave(String(c.documento), c.passwordHash!))) continue
    afectadas++
    console.log(`${aplicar ? 'Restablecida' : 'Se restablecería'}: ${c.nombre} (${c.usuario})`)
    if (!aplicar) continue
    const clave = generarClaveTemporal()
    await prisma.profesional.update({
      where: { documento: c.documento },
      data: { passwordHash: await hashClave(clave, { temporal: true }) },
    })
    claves.push({ nombre: c.nombre, usuario: c.usuario, clave })
  }

  guardarClaves(claves)
  console.log(`\n${aplicar ? 'Restablecidas' : 'Simulación: se restablecerían'}: ${afectadas} de ${cuentas.length} cuentas`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
