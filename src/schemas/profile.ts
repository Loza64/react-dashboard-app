import { z } from 'zod'
import { emailRule, personNameRule, usernameRule } from './rules'

export const profileSchema = z.object({
  username: usernameRule,
  name: personNameRule('nombre'),
  surname: personNameRule('apellido'),
  email: emailRule,
})
export type ProfileFormValues = z.infer<typeof profileSchema>
