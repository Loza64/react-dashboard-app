import { z } from 'zod'
import type Role from '@/models/entities/Role'
import {
  emailRule,
  personNameRule,
  strongPasswordRule,
  usernameRule,
} from './rules'

export const userFormSchema = z.object({
  username: usernameRule,
  name: personNameRule('nombre'),
  surname: personNameRule('apellido'),
  email: emailRule,
  password: z.string().optional(),
  blocked: z.boolean(),
  role: z.custom<Role | null>(() => true),
})
export type UserFormValues = z.infer<typeof userFormSchema>

export function validatePasswordRequiredOnCreate(
  isEditing: boolean,
  password?: string
): string | null {
  if (isEditing) {
    return null
  }
  if (!password) {
    return 'La contraseña es obligatoria.'
  }
  const result = strongPasswordRule.safeParse(password)
  return result.success ? null : result.error.issues[0].message
}
