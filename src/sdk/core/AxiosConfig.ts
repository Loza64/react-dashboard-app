import { sdkSettings } from '@/sdk/core/SdkSettings'
import { queryClient } from '@/config/queryClient'
import axios, { type AxiosInstance, type AxiosError } from 'axios'
import { toast } from 'react-toastify'
import type AccessTokenResponse from '@/sdk/model/response/AccessTokenResponse'
import { readErrorMessage } from '@/utils/errorResponse'

const DEFAULT_TIMEOUT_MS = 60_000

export interface AxiosInstanceParams {
  origin: string
  initPath: string
}

const REFRESH_LOCK = 'rbac-refresh-session'
const SESSION_ENDPOINTS = ['/auth/login', '/auth/signup', '/auth/logout']

const logout = () => {
  sdkSettings.removeToken()
  queryClient.clear()
  window.location.href = '/login'
}

const withRefreshLock = async (
  task: () => Promise<string>
): Promise<string> => {
  if (typeof navigator === 'undefined' || !navigator.locks) {
    return task()
  }
  let token = ''
  await navigator.locks.request(REFRESH_LOCK, async () => {
    token = await task()
  })
  return token
}

let refreshPromise: Promise<string> | null = null

export const refreshAccessToken = (
  origin: string = sdkSettings.apiService
): Promise<string> => {
  if (refreshPromise) {
    return refreshPromise
  }
  refreshPromise = withRefreshLock(async () => {
    const { data } = await axios.post<AccessTokenResponse>(
      `${origin}/api/auth/refresh`,
      null,
      { withCredentials: true, timeout: DEFAULT_TIMEOUT_MS }
    )
    sdkSettings.token = data.token
    return data.token
  }).finally(() => {
    refreshPromise = null
  })

  return refreshPromise
}

const handleUnauthorized = async (
  error: AxiosError,
  origin: string,
  instance: AxiosInstance
) => {
  const originalRequest = error.config!
  const isSessionEndpoint = SESSION_ENDPOINTS.some((endpoint) =>
    originalRequest.url?.startsWith(endpoint)
  )
  if (originalRequest.isRetryAfterRefresh || isSessionEndpoint) {
    return Promise.reject(error)
  }
  originalRequest.isRetryAfterRefresh = true
  try {
    const newToken = await refreshAccessToken(origin)
    originalRequest.headers.Authorization = `Bearer ${newToken}`
    return instance(originalRequest)
  } catch {
    if (originalRequest.onUnauthorized) {
      originalRequest.onUnauthorized()
    } else {
      toast.warning('Su sesión ha expirado')
      logout()
    }
    return Promise.reject(error)
  }
}

const handleForbidden = (error: AxiosError) => {
  const onForbidden = error.config?.onForbidden
  if (onForbidden) {
    onForbidden()
  } else {
    const data = error.response?.data as { message?: unknown } | undefined
    toast.warning(
      readErrorMessage(data?.message) ??
        'No tienes permiso para realizar esta petición'
    )
  }
  return Promise.reject(error)
}

const attachRequestInterceptor = (instance: AxiosInstance) => {
  instance.interceptors.request.use((config) => {
    const token = sdkSettings.token
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    if (config.data instanceof FormData) {
      delete config.headers['Content-Type']
    }

    return config
  })
}

const attachResponseInterceptor = (instance: AxiosInstance, origin: string) => {
  instance.interceptors.response.use(
    (response) => response,
    (error: AxiosError) => {
      const status = error.response?.status
      if (status === 401) {
        return handleUnauthorized(error, origin, instance)
      }
      if (status === 403) {
        return handleForbidden(error)
      }
      return Promise.reject(error)
    }
  )
}

export const AxiosConfig = ({
  origin,
  initPath,
}: AxiosInstanceParams): AxiosInstance => {
  const instance = axios.create({
    baseURL: `${origin}/${initPath}`,
    timeout: DEFAULT_TIMEOUT_MS,
    withCredentials: true,
  })
  attachRequestInterceptor(instance)
  attachResponseInterceptor(instance, origin)
  return instance
}
