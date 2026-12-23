// Genera lib/cruce/catalogo.json desde el Excel maestro de productos.
// Uso: node scripts/generar-catalogo.mjs
import { writeFileSync } from 'fs'
import XLSX from 'xlsx'

const libro = XLSX.readFile('datos/productos/productos.xlsx')
const filas = XLSX.utils.sheet_to_json(libro.Sheets['Base'], { header: 1, defval: '' })
const limpio = (v) => String(v ?? '').replace(/\s+/g, ' ').trim()

const catalogo = filas
  .filter((f) => Number.isInteger(f[1]) && limpio(f[2]))
  // [nombre, código, antes del corte, después del corte, es producto oficial]
  .map((f) => [limpio(f[2]), f[1], limpio(f[4]), limpio(f[5]), limpio(f[0]) === 'PROD SISTEMA ASOHOFRUCOL' ? 1 : 0])

writeFileSync('lib/cruce/catalogo.json', JSON.stringify(catalogo).replace(/\],\[/g, '],\n[') + '\n')
console.log(`${catalogo.length} entradas, ${catalogo.filter((f) => f[4]).length} productos oficiales`)
