import { mkdirSync, writeFileSync } from 'fs'

/** Escribe las claves temporales en datos/, que no se sube al repositorio. */
export function guardarClaves(filas: { nombre: string; usuario: string; clave: string }[]) {
  if (!filas.length) return
  mkdirSync('datos/claves', { recursive: true })
  const ruta = `datos/claves/claves_temporales_${new Date().toISOString().replace(/[:.]/g, '-')}.csv`
  const lineas = filas.map((f) => `"${f.nombre.replace(/"/g, '""')}";${f.usuario};${f.clave}`)
  writeFileSync(ruta, '\uFEFFnombre;usuario;clave temporal\n' + lineas.join('\n') + '\n')
  console.log(`Claves temporales guardadas en ${ruta}. Entréguelas y borre el archivo.`)
}
