import { InputHTMLAttributes, LabelHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'

const controlClass =
  'mt-1.5 w-full rounded-md border border-line bg-card px-3 py-2 text-sm text-fg shadow-sm transition-colors placeholder:text-muted focus:border-focus focus:outline-none focus:ring-2 focus:ring-focus/30 disabled:bg-surface-1 disabled:text-muted'

export function Field({
  label,
  required,
  htmlFor,
  children,
}: {
  label: string
  required?: boolean
  htmlFor?: string
  children: ReactNode
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="block text-xs font-semibold uppercase tracking-wide text-muted">
        {label}
        {required && <span className="ml-0.5 text-error-fg">*</span>}
      </label>
      {children}
    </div>
  )
}

export function Input({ className = '', ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${controlClass} ${className}`} {...props} />
}

export function Select({ className = '', ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={`${controlClass} ${className}`} {...props} />
}

export function Textarea({ className = '', ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`${controlClass} ${className}`} {...props} />
}

export function CheckboxLabel({ className = '', ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={`flex items-center gap-2 text-sm text-fg ${className}`} {...props} />
}

export const inputClass = controlClass
