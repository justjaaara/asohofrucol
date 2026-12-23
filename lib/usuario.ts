// El usuario de ingreso es la parte del correo que va antes de la arroba.
export function usuarioDesdeCorreo(correo?: string | null): string | null {
  const usuario = correo?.trim().toLowerCase().split('@')[0]
  return usuario || null
}
