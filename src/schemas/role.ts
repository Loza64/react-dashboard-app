import { z } from 'zod'
import type Permissions from '@/models/entities/Permissions'

export const roleFormSchema = z.object({
  name: z.string().min(2, 'El nombre es obligatorio.'),
  level: z
    .number({ message: 'El nivel es obligatorio.' })
    .int('El nivel debe ser un número entero.')
    .min(0, 'El nivel mínimo es 0.')
    .max(99, 'El nivel máximo es 99.'),
  active: z.boolean(),
  permissions: z.custom<Permissions[]>((value) => Array.isArray(value), {
    message: 'Selecciona al menos un permiso.',
  }),
})
export type RoleFormValues = z.infer<typeof roleFormSchema>
