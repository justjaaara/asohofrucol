import { ReactNode } from 'react'

type Tone = 'neutral' | 'success' | 'warning' | 'alert' | 'info' | 'danger'

const tones: Record<Tone, string> = {
  neutral: 'bg-surface-3 text-fg',
  success: 'bg-ok-bg text-ok-fg',
  warning: 'bg-aviso-bg text-aviso-fg',
  alert: 'bg-error-bg text-error-fg',
  info: 'bg-info-bg text-info-fg',
  danger: 'bg-error-bg text-error-fg',
}

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${tones[tone]}`}
    >
      {children}
    </span>
  )
}

const siNoTone: Record<string, Tone> = { SI: 'success', NO: 'neutral' }
export function siNoBadgeTone(value?: string | null): Tone {
  if (!value) return 'neutral'
  return siNoTone[value.toUpperCase()] ?? 'neutral'
}

const etapaTone: Record<string, Tone> = {
  'VERIFICACIONES': 'warning',
  'CULMINADOS Y TRASLADO AI': 'success',
  'INACTIVACIÓN-CONCURSAL': 'info',
  'DESISTIMIENTO': 'alert',
}
export function etapaBadgeTone(value?: string | null): Tone {
  if (!value) return 'neutral'
  return etapaTone[value] ?? 'neutral'
}

const estadoTone: Record<string, Tone> = {
  'SI PAGÓ': 'success',
  'NO PAGÓ': 'alert',
  'COMPROMISO DE PAGO': 'warning',
  'ACUERDO DE PAGO': 'warning',
  'N/A': 'neutral',
}
export function estadoBadgeTone(value?: string | null): Tone {
  if (!value) return 'neutral'
  return estadoTone[value.toUpperCase()] ?? 'neutral'
}
