import { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import { esTemporal, huellaClave, problemaDeClave, verificarClave } from './credenciales'
import { prisma } from './prisma'
import { usuarioDesdeCorreo } from './usuario'

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        usuario: { label: 'Usuario', type: 'text' },
        password: { label: 'Contraseña', type: 'password' },
      },
      async authorize(credentials) {
        // Se acepta también el correo completo: solo cuenta lo anterior a la arroba.
        const usuario = usuarioDesdeCorreo(credentials?.usuario)
        if (!usuario || !credentials?.password) return null

        const profesional = await prisma.profesional.findUnique({
          where: { usuario },
          include: { rol: true },
        })

        if (!profesional || !profesional.estado || !profesional.passwordHash) {
          return null
        }

        const valid = await verificarClave(credentials.password, profesional.passwordHash)
        if (!valid) return null

        return {
          id: profesional.documento.toString(),
          documento: profesional.documento.toString(),
          name: profesional.nombre,
          email: profesional.correo ?? '',
          idRol: profesional.idRol,
          rol: profesional.rol.nombre,
          huella: huellaClave(profesional.passwordHash),
          debeCambiarClave:
            esTemporal(profesional.passwordHash) ||
            problemaDeClave(credentials.password, profesional.documento) !== null,
        }
      },
    }),
  ],
  session: {
    strategy: 'jwt',
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.documento = user.documento
        token.idRol = user.idRol
        token.rol = user.rol
        token.huella = user.huella
        token.debeCambiarClave = user.debeCambiarClave
      }
      return token
    },
    async session({ session, token }) {
      if (token) {
        session.user.documento = token.documento as string
        session.user.idRol = token.idRol as number
        session.user.rol = token.rol as string
      }
      return session
    },
  },
  pages: {
    signIn: '/login',
  },
}
