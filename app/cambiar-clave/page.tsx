import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getSesion } from '@/lib/session'
import { CambiarClaveForm } from './CambiarClaveForm'

export default async function CambiarClavePage() {
  const user = await getSesion()
  if (!user) redirect('/login')

  return (
    <div className="flex min-h-screen flex-col">
      <div className="franja" />
      <main className="mx-auto w-full max-w-sm flex-1 px-4 py-12">
        <h1 className="mb-2 text-2xl font-semibold text-fg">Cambiar contraseña</h1>
        <p className="mb-6 text-sm text-muted">
          {user.debeCambiarClave
            ? 'Antes de continuar debe reemplazar su contraseña por una propia.'
            : 'Al guardar tendrá que ingresar de nuevo.'}
        </p>
        <CambiarClaveForm />
        {!user.debeCambiarClave && (
          <Link href="/dashboard" className="mt-4 block text-center text-sm text-muted hover:underline">
            Volver
          </Link>
        )}
      </main>
    </div>
  )
}
