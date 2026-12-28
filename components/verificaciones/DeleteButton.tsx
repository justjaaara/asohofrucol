'use client'

import { useRouter } from 'next/navigation'
import { Icono, claseAccion } from '@/components/ui/Iconos'
import { useState } from 'react'

export function DeleteButton({ id }: { id: number }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  const handleDelete = async () => {
    if (!confirm('¿Eliminar esta verificación?')) return
    setLoading(true)
    try {
      const res = await fetch(`/api/verificaciones/${id}`, { method: 'DELETE' })
      if (!res.ok) {
        const data = await res.json()
        alert(data.error ?? 'Error al eliminar')
      } else {
        router.refresh()
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={loading}
      className={claseAccion('eliminar')}
      title="Eliminar"
      aria-label={`Eliminar ${id}`}
    >
      <Icono accion="eliminar" />
    </button>
  )
}
