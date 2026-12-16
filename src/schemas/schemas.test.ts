import { describe, expect, it } from 'vitest'
import { loginSchema, signupSchema } from './auth'
import { roleFormSchema } from './role'
import { userFormSchema, validatePasswordRequiredOnCreate } from './user'

const firstMessage = (result: {
  success: boolean
  error?: { issues: { message: string }[] }
}) => result.error?.issues[0].message

describe('roleFormSchema', () => {
  const valid = { name: 'Supervisor', level: 30, active: true, permissions: [] }

  it('acepta un rol válido', () => {
    expect(roleFormSchema.safeParse(valid).success).toBe(true)
  })

  it.each([
    [-1, 'El nivel mínimo es 0.'],
    [100, 'El nivel máximo es 99.'],
    [10.5, 'El nivel debe ser un número entero.'],
  ])('rechaza el nivel %s', (level, message) => {
    expect(firstMessage(roleFormSchema.safeParse({ ...valid, level }))).toBe(
      message
    )
  })

  it('rechaza un nivel vacío', () => {
    expect(
      roleFormSchema.safeParse({ ...valid, level: Number.NaN }).success
    ).toBe(false)
  })

  it('exige un nombre', () => {
    expect(
      firstMessage(roleFormSchema.safeParse({ ...valid, name: 'a' }))
    ).toBe('El nombre es obligatorio.')
  })
})

describe('userFormSchema', () => {
  const valid = {
    username: 'luis.perez',
    name: 'Luis',
    surname: 'Pérez',
    email: 'luis@example.com',
    blocked: false,
    role: null,
  }

  it('acepta un usuario válido', () => {
    expect(userFormSchema.safeParse(valid).success).toBe(true)
  })

  it('valida usuario y email', () => {
    expect(
      firstMessage(userFormSchema.safeParse({ ...valid, username: 'ab' }))
    ).toBe('El usuario debe tener al menos 3 caracteres.')
    expect(
      firstMessage(
        userFormSchema.safeParse({ ...valid, username: 'luis perez' })
      )
    ).toBe('Solo letras, números, punto, guion y guion bajo.')
    expect(
      firstMessage(userFormSchema.safeParse({ ...valid, email: 'no-email' }))
    ).toBe('Ingresa un email válido.')
  })
})

describe('validatePasswordRequiredOnCreate', () => {
  it('no exige contraseña al editar', () => {
    expect(validatePasswordRequiredOnCreate(true, '')).toBeNull()
  })

  it('exige una contraseña fuerte al crear', () => {
    expect(validatePasswordRequiredOnCreate(false, '')).toBe(
      'La contraseña es obligatoria.'
    )
    expect(validatePasswordRequiredOnCreate(false, 'password1')).toBe(
      'Debe contener una mayúscula.'
    )
    expect(validatePasswordRequiredOnCreate(false, 'Password1')).toBeNull()
  })
})

describe('auth schemas', () => {
  it('exige usuario y contraseña en el login', () => {
    expect(loginSchema.safeParse({ username: '', password: '' }).success).toBe(
      false
    )
    expect(
      loginSchema.safeParse({ username: 'admin', password: 'x' }).success
    ).toBe(true)
  })

  it('exige que las contraseñas del registro coincidan', () => {
    const result = signupSchema.safeParse({
      username: 'nuevo',
      name: 'Nuevo',
      surname: 'Usuario',
      email: 'nuevo@example.com',
      password: 'Password1',
      confirmPassword: 'Password2',
    })

    expect(result.success).toBe(false)
    expect(result.error?.issues[0].path).toEqual(['confirmPassword'])
  })
})
