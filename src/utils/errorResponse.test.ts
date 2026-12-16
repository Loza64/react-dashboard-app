import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { toast } from 'react-toastify'
import errorResponse, { notifyError, readErrorMessage } from './errorResponse'

vi.mock('react-toastify', () => ({
  toast: { error: vi.fn(), warning: vi.fn(), info: vi.fn() },
}))

const apiError = (status: number, data: unknown) =>
  new AxiosError('Request failed', 'ERR_BAD_RESPONSE', undefined, undefined, {
    status,
    data,
    statusText: '',
    headers: {},
    config: { headers: new AxiosHeaders() },
  } as AxiosResponse)

beforeEach(() => vi.mocked(toast.error).mockClear())

describe('readErrorMessage', () => {
  it('lee textos, arreglos y objetos de errores por campo', () => {
    expect(readErrorMessage('  Error simple  ')).toBe('Error simple')
    expect(readErrorMessage(['', 'Primero', 'Segundo'])).toBe('Primero')
    expect(
      readErrorMessage({ email: 'Email inválido', name: ['Nombre vacío'] })
    ).toBe('Email inválido')
    expect(readErrorMessage(undefined)).toBeUndefined()
    expect(readErrorMessage('   ')).toBeUndefined()
  })
})

describe('errorResponse', () => {
  it('extrae status y message del formato de error de la API', () => {
    const result = errorResponse({
      error: apiError(409, {
        status: 409,
        message: 'El email ya está en uso.',
        traceId: 'x',
      }),
    })

    expect(result).toEqual({ status: 409, message: 'El email ya está en uso.' })
    expect(toast.error).toHaveBeenCalledWith('El email ya está en uso.')
  })

  it('toma el primer error de validación', () => {
    const result = errorResponse({
      error: apiError(400, {
        status: 400,
        message: { username: 'Muy corto.' },
      }),
      alert: false,
    })

    expect(result.message).toBe('Muy corto.')
    expect(toast.error).not.toHaveBeenCalled()
  })

  it('usa el código HTTP cuando la respuesta no trae cuerpo', () => {
    const error = apiError(404, '')
    error.request = {}

    expect(errorResponse({ error, alert: false })).toEqual({
      status: 404,
      message: 'Ocurrió un error desconocido',
    })
  })

  it('detecta cuando el servidor no responde', () => {
    const error = new AxiosError('Network Error', 'ERR_NETWORK', undefined, {})

    expect(errorResponse({ error, alert: false })).toEqual({
      status: 0,
      message: 'No se pudo conectar con el servidor',
    })
  })

  it('acepta errores nativos', () => {
    expect(errorResponse({ error: new Error('falló'), alert: false })).toEqual({
      status: 500,
      message: 'falló',
    })
  })
})

describe('notifyError', () => {
  it('avisa errores comunes', () => {
    notifyError(
      apiError(409, { status: 409, message: 'El archivo está en uso.' })
    )

    expect(toast.error).toHaveBeenCalledWith('El archivo está en uso.')
  })

  it('no duplica los avisos de 401 y 403, que ya maneja el interceptor', () => {
    notifyError(apiError(401, { status: 401, message: 'x' }))
    notifyError(apiError(403, { status: 403, message: 'x' }))

    expect(toast.error).not.toHaveBeenCalled()
  })
})
