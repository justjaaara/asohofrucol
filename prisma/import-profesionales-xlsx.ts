/**
 * Carga profesionales y departamentos desde Excel.
 * Uso: npx tsx prisma/import-profesionales-xlsx.ts            (simulación)
 *      npx tsx prisma/import-profesionales-xlsx.ts --aplicar  (escribe en la base)
 *
 * Omite las filas sin documento válido, con documento o usuario repetido, o sin
 * correo. No cambia la contraseña de quien ya existe. Las claves temporales de
 * las cuentas nuevas quedan en datos/claves/.
 */
import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'
import * as XLSX from 'xlsx'
import { generarClaveTemporal, hashClave } from '../lib/credenciales'
import { guardarClaves } from './guardar-claves'
import { usuarioDesdeCorreo } from '../lib/usuario'

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) })

// Documentos inventados por el importador histórico.
const DOCUMENTOS_FICTICIOS = [111111111n, 222222222n]

const DEPARTAMENTOS = [
  'AMAZONAS',
  'ANTIOQUIA',
  'ARAUCA',
  'ATLÁNTICO',
  'BOGOTÁ',
  'BOLÍVAR',
  'BOYACÁ',
  'CALDAS',
  'CAQUETÁ',
  'CASANARE',
  'CAUCA',
  'CESAR',
  'CHOCÓ',
  'CÓRDOBA',
  'CUNDINAMARCA',
  'GUAINÍA',
  'GUAVIARE',
  'HUILA',
  'LA GUAJIRA',
  'MAGDALENA',
  'META',
  'NARIÑO',
  'NORTE DE SANTANDER',
  'PUTUMAYO',
  'QUINDÍO',
  'RISARALDA',
  'SAN ANDRES',
  'SANTANDER',
  'SUCRE',
  'TOLIMA',
  'URABÁ',
  'VALLE DEL CAUCA',
  'VAUPÉS',
  'VICHADA',
]

const normalizar = (v: unknown) =>
  String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toUpperCase()

function leerZonas(texto: unknown) {
  let resto = normalizar(texto)
    .replace('ALTANTICO', 'ATLANTICO')
    .replace('URABA ANTIOQUENO', 'URABA')
  const zonas: string[] = []
  // Primero los nombres largos: "Valle del Cauca" no debe contar además como "Cauca".
  for (const dep of [...DEPARTAMENTOS].sort((a, b) => b.length - a.length)) {
    const patron = new RegExp('\\b' + normalizar(dep).replace('LA GUAJIRA', '(LA )?GUAJIRA') + '\\b', 'g')
    if (patron.test(resto)) {
      zonas.push(dep)
      resto = resto.replace(patron, ' ')
    }
  }
  return zonas.sort((a, b) => a.localeCompare(b, 'es'))
}

async function main() {
  const aplicar = process.argv.includes('--aplicar')
  const wb = XLSX.readFile('datos/profesionales/plantilla_profesionales.xlsx')
  const filas = XLSX.utils
    .sheet_to_json<Record<string, unknown>>(wb.Sheets['profesionales'])
    .map((f, i) => ({
      fila: i + 2,
      documento: Number(f.documento),
      nombre: String(f.nombre ?? '').replace(/\s+/g, ' ').trim(),
      correo: String(f.correo ?? '').trim(),
      zonas: leerZonas(f.zona),
      rol: normalizar(f.rol),
      estado: normalizar(f.estado) !== 'INACTIVO',
    }))
    .filter((f) => f.nombre)

  const repetidos = new Set(filas.map((f) => f.documento).filter((d, i, t) => t.indexOf(d) !== i))
  const roles = new Map((await prisma.rol.findMany()).map((r) => [r.nombre, r.idRol]))
  let cargados = 0
  const claves: { nombre: string; usuario: string; clave: string }[] = []

  for (const f of filas) {
    const usuario = /^sincorreo@/i.test(f.correo) ? null : usuarioDesdeCorreo(f.correo)
    const motivos = [
      (!Number.isInteger(f.documento) || f.documento < 10000) && 'sin documento válido',
      repetidos.has(f.documento) && 'documento repetido',
      !usuario && 'sin correo',
      !roles.has(f.rol) && 'rol no reconocido',
    ].filter(Boolean)
    if (motivos.length || !usuario) {
      console.log(`Omitido fila ${f.fila}: ${f.nombre} (${motivos.join(', ')})`)
      continue
    }

    const documento = BigInt(f.documento)
    const otro = await prisma.profesional
      .findFirst({ where: { usuario, documento: { notIn: [documento, ...DOCUMENTOS_FICTICIOS] } }, select: { nombre: true } })
      .catch(() => null) // antes de la migración la columna aún no existe
    if (otro) {
      console.log(`Omitido fila ${f.fila}: ${f.nombre} (el usuario ${usuario} ya lo tiene ${otro.nombre})`)
      continue
    }
    const datos = { nombre: f.nombre, correo: f.correo, usuario, zonas: f.zonas, idRol: roles.get(f.rol)!, estado: f.estado }
    console.log(`Cargar fila ${f.fila}: ${f.nombre} -> ${usuario} [${f.zonas.join(', ')}]`)
    cargados++
    if (!aplicar) continue

    const clave = generarClaveTemporal()
    const passwordHash = await hashClave(clave, { temporal: true })
    const existente = await prisma.profesional.findUnique({ where: { documento } })
    // El mismo profesional creado antes con un documento inventado.
    const ficticio = await prisma.profesional.findFirst({
      where: { documento: { in: DOCUMENTOS_FICTICIOS }, usuario },
    })

    await prisma.$transaction(async (tx) => {
      if (ficticio) await tx.profesional.update({ where: { documento: ficticio.documento }, data: { usuario: null } })
      if (existente) await tx.profesional.update({ where: { documento }, data: datos })
      else {
        await tx.profesional.create({ data: { documento, ...datos, passwordHash } })
        claves.push({ nombre: f.nombre, usuario, clave })
      }

      if (ficticio) {
        const de = ficticio.documento
        await tx.verificacion.updateMany({ where: { idProfesionalRecaudador: de }, data: { idProfesionalRecaudador: documento } })
        await tx.verificacion.updateMany({ where: { idProfesionalVerificacion: de }, data: { idProfesionalVerificacion: documento } })
        await tx.verificacion.updateMany({ where: { usuarioCreacion: de }, data: { usuarioCreacion: documento } })
        await tx.verificacion.updateMany({ where: { usuarioModificacion: de }, data: { usuarioModificacion: documento } })
        await tx.maraton.updateMany({ where: { idProfesionalRecaudador: de }, data: { idProfesionalRecaudador: documento } })
        await tx.maraton.updateMany({ where: { idProfesionalVerificacion: de }, data: { idProfesionalVerificacion: documento } })
        await tx.maraton.updateMany({ where: { usuarioCreacion: de }, data: { usuarioCreacion: documento } })
        await tx.maraton.updateMany({ where: { usuarioModificacion: de }, data: { usuarioModificacion: documento } })
        await tx.profesional.delete({ where: { documento: de } })
        console.log('  reemplaza el registro con documento inventado y conserva sus casos')
      }
    })
  }

  guardarClaves(claves)

  // Las zonas anteriores quedan inactivas (no se borran).
  if (aplicar) {
    for (const [orden, valor] of DEPARTAMENTOS.entries()) {
      await prisma.parametrica.upsert({
        where: { tipo_valor: { tipo: 'Zona', valor } },
        update: { orden, activo: true },
        create: { tipo: 'Zona', valor, orden },
      })
    }
    await prisma.parametrica.updateMany({ where: { tipo: 'Zona', valor: { notIn: DEPARTAMENTOS } }, data: { activo: false } })
  }

  console.log(`\n${aplicar ? 'Cargados' : 'Simulación: se cargarían'}: ${cargados} de ${filas.length}`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
