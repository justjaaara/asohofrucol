'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut, useSession } from 'next-auth/react'

const links = [
  { href: '/dashboard', label: 'Inicio' },
  { href: '/verificaciones', label: 'Verificaciones' },
  { href: '/maraton', label: 'Maratón' },
  { href: '/cruce', label: 'Cruce de productos' },
  { href: '/profesionales', label: 'Profesionales', userLabel: 'Mi perfil' },
  { href: '/parametricas', label: 'Paramétricas' },
]

function initials(name?: string | null) {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase()
}

export function Nav() {
  const { data: session } = useSession()
  const pathname = usePathname()

  const isAdmin = session?.user?.rol === 'ADMINISTRADOR'

  return (
    <header className="encabezado">
      <div className="franja" />
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 pt-3">
        <Link href="/dashboard" className="flex items-center gap-3">
          <Image
            src="/logos/logo_blanco.png"
            alt="Asohofrucol · Fondo Nacional de Fomento Hortifrutícola"
            width={430}
            height={100}
            priority
            className="h-11 w-auto"
          />
          <span className="border-l border-white/30 pl-3 text-lg font-semibold tracking-tight">Análisis de Matrices</span>
        </Link>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 sm:flex">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-acento text-[11px] font-semibold text-[#291800]">
              {initials(session?.user?.name)}
            </span>
            <span className="text-xs text-white/90">{session?.user?.name}</span>
          </div>
          <Link href="/cambiar-clave" className="text-sm underline-offset-4 hover:underline">
            Cambiar clave
          </Link>
          <button
            onClick={() => signOut({ callbackUrl: '/login' })}
            className="rounded-md border border-white/40 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10"
          >
            Salir
          </button>
        </div>
      </div>

      <nav className="mx-auto max-w-7xl px-4">
        <div className="flex items-center gap-1 overflow-x-auto py-2">
          {links
            .filter((l) => isAdmin || l.href !== '/parametricas')
            .map((l) => {
              const active = pathname.startsWith(l.href)
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={active ? 'page' : undefined}
                  className={`whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                    active ? 'bg-white/15 text-white underline decoration-acento decoration-2 underline-offset-8' : 'text-white/80 hover:text-white'
                  }`}
                >
                  {l.userLabel ? (isAdmin ? l.label : l.userLabel) : l.label}
                </Link>
              )
            })}
        </div>
      </nav>
    </header>
  )
}
