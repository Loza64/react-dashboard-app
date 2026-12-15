import type ErrorResponse from '@/sdk/model/response/ErrorResponse'
import type { AxiosError } from 'axios'
import { toast } from 'react-toastify'

export function readErrorMessage(message: unknown): string | undefined {
  if (typeof message === 'string') {
    return message.trim() || undefined
  }
  if (Array.isArray(message)) {
    return message.map(readErrorMessage).find(Boolean)
  }
  if (message && typeof message === 'object') {
    return Object.values(message).map(readErrorMessage).find(Boolean)
  }
  return undefined
}

export default function errorResponse({
  error,
  alert = true,
}: {
  error: unknown
  alert?: boolean
}): ErrorResponse {
  let status = 500
  let message = 'Ocurrió un error desconocido'

  if (
    error &&
    typeof error === 'object' &&
    'isAxiosError' in error &&
    (error as AxiosError).isAxiosError
  ) {
    const axiosError = error as AxiosError<{
      status?: number
      message?: unknown
    }>

    if (axiosError.response?.data) {
      const data = axiosError.response.data
      status = data.status ?? axiosError.response.status ?? 500
      message = readErrorMessage(data.message) ?? message
    } else if (axiosError.request) {
      status = 0
      message = 'No se pudo conectar con el servidor'
    } else {
      message = axiosError.message ?? message
    }
  }
  // Si es un Error nativo de JS
  else if (error instanceof Error) {
    message = error.message ?? message
  }

  if (alert) {
    toast.error(message)
  }

  return { status, message }
}

export function notifyError(error: unknown): void {
  const status = (error as AxiosError | undefined)?.response?.status
  if (status === 401 || status === 403) {
    return
  }
  errorResponse({ error })
}
