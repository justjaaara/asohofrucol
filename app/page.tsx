import { redirect } from 'next/navigation'
import { getSesion } from '@/lib/session'

export default async function HomePage() {
  const session = await getSesion()
  if (session) {
    redirect('/dashboard')
  }
  redirect('/login')
}
