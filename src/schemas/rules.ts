import { z } from 'zod'

export const usernameRule = z
  .string()
  .trim()
  .min(3, 'El usuario debe tener al menos 3 caracteres.')
  .max(50, 'El usuario no puede tener más de 50 caracteres.')
  .regex(
    /^[a-zA-Z0-9_.-]+$/,
    'Solo letras, números, punto, guion y guion bajo.'
  )

export const emailRule = z
  .string()
  .trim()
  .min(1, 'El email es obligatorio.')
  .email('Ingresa un email válido.')
  .max(255, 'Máximo 255 caracteres.')

export const personNameRule = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `El ${label} es obligatorio.`)
    .max(100, 'Máximo 100 caracteres.')

export const strongPasswordRule = z
  .string()
  .min(8, 'La contraseña debe tener al menos 8 caracteres.')
  .max(72, 'La contraseña no puede tener más de 72 caracteres.')
  .regex(/[A-Z]/, 'Debe contener una mayúscula.')
  .regex(/[a-z]/, 'Debe contener una minúscula.')
  .regex(/[0-9]/, 'Debe contener un número.')
