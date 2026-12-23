'use client'

import { useState } from 'react'
import { signOut } from 'next-auth/react'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Field'

const CAMPOS = [
  { id: 'actual', label: 'Contraseña actual', autoComplete: 'current-password' },
  { id: 'nueva', label: 'Contraseña nueva (mínimo 8 caracteres)', autoComplete: 'new-password' },
  { id: 'repetida', label: 'Repita la contraseña nueva', autoComplete: 'new-password' },
]

export function CambiarClaveForm() {
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const datos = Object.fromEntries(new FormData(e.currentTarget))
    if (datos.nueva !== datos.repetida) {
      setError('Las contraseñas nuevas no coinciden')
      return
    }
    setLoading(true)
    setError('')
    const res = await fetch('/api/cuenta/clave', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actual: datos.actual, nueva: datos.nueva }),
    }).catch(() => null)
    if (!res?.ok) {
      const cuerpo = await res?.json().catch(() => null)
      setError(cuerpo?.error ?? 'No se pudo cambiar la contraseña')
      setLoading(false)
      return
    }
    await signOut({ callbackUrl: '/login' })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-line bg-card p-7 shadow-sm">
      {error && <p className="rounded-md bg-error-bg px-3 py-2 text-sm text-error-fg">{error}</p>}
      {CAMPOS.map((c) => (
        <Field key={c.id} label={c.label} htmlFor={c.id} required>
          <Input id={c.id} name={c.id} type="password" autoComplete={c.autoComplete} required />
        </Field>
      ))}
      <Button type="submit" disabled={loading} className="w-full">
        {loading ? 'Guardando…' : 'Guardar contraseña'}
      </Button>
    </form>
  )
}
