import { z } from 'zod'
import {
  emailRule,
  personNameRule,
  strongPasswordRule,
  usernameRule,
} from './rules'

export const loginSchema = z.object({
  username: z.string().min(1, 'El usuario es obligatorio.'),
  password: z.string().min(1, 'La contraseña es obligatoria.'),
})
export type LoginFormValues = z.infer<typeof loginSchema>

export const signupSchema = z
  .object({
    username: usernameRule,
    name: personNameRule('nombre'),
    surname: personNameRule('apellido'),
    email: emailRule,
    password: strongPasswordRule,
    confirmPassword: z.string().min(1, 'Confirma la contraseña.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Las contraseñas no coinciden.',
    path: ['confirmPassword'],
  })
export type SignupFormValues = z.infer<typeof signupSchema>
