'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Card } from '@/components/ui/Card'
import { Field, Input, Select } from '@/components/ui/Field'
import { Button } from '@/components/ui/Button'

type Rol = {
  idRol: number
  nombre: string
}

type Profesional = {
  documento: string
  nombre: string
  correo?: string | null
  usuario?: string | null
  zonas?: string[]
  idRol: number
  estado?: boolean
  rol?: Rol
}

type ProfesionalFormProps = {
  roles: Rol[]
  zonas: { valor: string }[]
  profesional?: Profesional
  isAdmin?: boolean
  esPropio?: boolean
}

export function ProfesionalForm({ roles, zonas, profesional, isAdmin = false, esPropio = false }: ProfesionalFormProps) {
  const router = useRouter()
  const editing = !!profesional

  const [form, setForm] = useState({
    documento: profesional?.documento ?? '',
    nombre: profesional?.nombre ?? '',
    correo: profesional?.correo ?? '',
    zonas: profesional?.zonas ?? [],
    idRol: String(profesional?.idRol ?? roles[0]?.idRol ?? ''),
    password: '',
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [claveTemporal, setClaveTemporal] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const payload: Record<string, unknown> = {
        nombre: form.nombre,
        correo: form.correo || null,
        zonas: form.zonas,
      }

      if (editing) {
        payload.documento = profesional!.documento
        if (form.password) payload.password = form.password
      } else {
        if (!form.documento) {
          setError('El documento es obligatorio')
          setLoading(false)
          return
        }
        payload.documento = form.documento
        if (form.password) payload.password = form.password
      }

      if (isAdmin) {
        payload.idRol = Number(form.idRol)
      }

      const url = editing ? `/api/profesionales/${profesional!.documento}` : '/api/profesionales'
      const method = editing ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: 'Error desconocido' }))
        setError(data.error || 'Error al guardar el profesional')
        return
      }

      const creado = await res.json().catch(() => null)
      if (creado?.claveTemporal) {
        setClaveTemporal(creado.claveTemporal)
        return
      }

      router.push('/profesionales')
      router.refresh()
    } catch {
      setError('Error de red al guardar el profesional')
    } finally {
      setLoading(false)
    }
  }

  if (claveTemporal) {
    return (
      <Card className="max-w-xl space-y-4 p-6">
        <p className="text-sm text-fg">Profesional creado. Entregue esta contraseña temporal; no se vuelve a mostrar.</p>
        <p className="rounded-md border border-line px-3 py-2 font-mono text-lg text-fg">{claveTemporal}</p>
        <Link href="/profesionales" className="text-sm text-muted hover:underline">
          Volver al listado
        </Link>
      </Card>
    )
  }

  return (
    <Card className="max-w-xl p-6">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p className="rounded-md bg-error-bg px-3 py-2 text-sm text-error-fg">{error}</p>
        )}

        <Field label="Documento" htmlFor="documento" required={!editing}>
          <Input
            id="documento"
            type="text"
            value={form.documento}
            disabled={editing}
            onChange={(e) => setForm((f) => ({ ...f, documento: e.target.value }))}
            required={!editing}
          />
        </Field>

        <Field label="Nombre" htmlFor="nombre" required>
          <Input
            id="nombre"
            type="text"
            value={form.nombre}
            onChange={(e) => setForm((f) => ({ ...f, nombre: e.target.value }))}
            required
          />
        </Field>

        <Field label="Correo" htmlFor="correo" required={!editing}>
          <Input
            id="correo"
            type="email"
            value={form.correo}
            onChange={(e) => setForm((f) => ({ ...f, correo: e.target.value }))}
            required={!editing}
          />
        </Field>

        <fieldset>
          <legend className="mb-1 text-sm font-medium text-muted">Zonas (departamentos)</legend>
          <div className="grid max-h-56 grid-cols-2 gap-1 overflow-y-auto rounded-md border border-line p-3 text-sm sm:grid-cols-3">
            {zonas.map((z) => (
              <label key={z.valor} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.zonas.includes(z.valor)}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      zonas: e.target.checked ? [...f.zonas, z.valor] : f.zonas.filter((v) => v !== z.valor),
                    }))
                  }
                />
                {z.valor}
              </label>
            ))}
          </div>
        </fieldset>

        <Field label="Rol" htmlFor="idRol" required>
          <Select
            id="idRol"
            value={form.idRol}
            disabled={!isAdmin}
            onChange={(e) => setForm((f) => ({ ...f, idRol: e.target.value }))}
            required
          >
            {roles.map((rol) => (
              <option key={rol.idRol} value={rol.idRol}>
                {rol.nombre}
              </option>
            ))}
          </Select>
        </Field>

        {!esPropio && (
          <Field
            label={editing ? 'Contraseña temporal nueva (en blanco: no cambiar)' : 'Contraseña temporal (en blanco: se genera una)'}
            htmlFor="password"
          >
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
            />
          </Field>
        )}

        <div className="flex items-center gap-4 pt-2">
          <Button type="submit" disabled={loading}>
            {loading ? 'Guardando...' : 'Guardar'}
          </Button>
          <Link href="/profesionales" className="text-sm text-muted hover:underline">
            Cancelar
          </Link>
        </div>
      </form>
    </Card>
  )
}
