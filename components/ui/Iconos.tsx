// Iconos de las acciones de las tablas. El nombre de la acción va en el título y en aria-label.
const TRAZOS = {
  editar: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z',
  eliminar: 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5',
  desactivar: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM5.6 5.6l12.8 12.8',
  activar: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM8 12l3 3 5-6',
}

export type Accion = keyof typeof TRAZOS

export function Icono({ accion }: { accion: Accion }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={TRAZOS[accion]} />
    </svg>
  )
}

const BASE = 'inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors disabled:opacity-50'

export function claseAccion(accion: Accion) {
  const color = accion === 'eliminar' || accion === 'desactivar' ? 'text-error-fg hover:bg-error-bg' : 'text-brand-hover hover:bg-surface-1'
  return `${BASE} ${color}`
}
