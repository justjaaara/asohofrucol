'use client'

import { useState } from 'react'
import Image from 'next/image'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Field, Input } from '@/components/ui/Field'
import { Button } from '@/components/ui/Button'

export default function LoginPage() {
  const [usuario, setUsuario] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError('')

    // Se leen los valores directo del formulario (no solo del estado de
    // React) porque gestores de contraseñas como Bitwarden a veces rellenan
    // los inputs manipulando el DOM sin disparar onChange, dejando el
    // estado desincronizado de lo que se ve en pantalla.
    const formData = new FormData(e.currentTarget)
    const usuarioValue = String(formData.get('usuario') ?? usuario)
    const passwordValue = String(formData.get('password') ?? password)

    const result = await signIn('credentials', {
      usuario: usuarioValue,
      password: passwordValue,
      redirect: false,
    })

    setLoading(false)

    if (result?.error) {
      setError('Usuario o contraseña incorrectos')
      return
    }

    router.push('/dashboard')
    router.refresh()
  }

  return (
    <div className="flex min-h-screen flex-col">
      <div className="franja" />
      <div className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <Image
            src="/logos/logo.png"
            alt="Asohofrucol · Fondo Nacional de Fomento Hortifrutícola"
            width={325}
            height={155}
            priority
            className="mx-auto rounded-xl bg-white p-2"
          />
          <h1 className="mt-4 text-2xl font-semibold text-fg">Análisis de Matrices</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-line bg-card p-7 shadow-sm">
          {error && (
            <p className="rounded-md bg-error-bg px-3 py-2 text-sm text-error-fg">{error}</p>
          )}

          <Field label="Usuario" htmlFor="usuario" required>
            <Input
              id="usuario"
              name="usuario"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              placeholder="prof.recaudo00"
              value={usuario}
              onChange={(e) => setUsuario(e.target.value)}
              required
              autoFocus
            />
          </Field>

          <Field label="Contraseña" htmlFor="password" required>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </Field>

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Iniciando sesión…' : 'Ingresar'}
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-muted">
          Su recaudo bien invertido
        </p>
      </div>
      </div>
    </div>
  )
}
