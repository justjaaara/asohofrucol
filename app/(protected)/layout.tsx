import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/session'
import { Nav } from '@/components/Nav'

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // getCurrentUser redirige a /cambiar-clave si hay un cambio pendiente.
  const user = await getCurrentUser()
  if (!user) {
    redirect('/login')
  }

  return (
    <>
      <Nav />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8">{children}</main>
    </>
  )
}
