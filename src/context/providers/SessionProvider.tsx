import { type ReactNode, useCallback, useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import { useNavigate, useLocation } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

import { SessionContext } from '../SessionContext'
import { sdkSettings } from '@/sdk/core/SdkSettings'
import { refreshAccessToken } from '@/sdk/core/AxiosConfig'
import { queryKeys } from '@/config/queryClient'
import { userService } from '@/api'
import SessionResponse from '@/sdk/model/response/SessionResponse'
import User from '@/models/entities/User'
import SessionType, { SignUpPayload } from '@/models/app/context/SessionType'
import errorResponse from '@/utils/errorResponse'
import { RoutesEnum } from '@/enum/routes..app'

const service = userService
const settings = sdkSettings

export default function SessionProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()

  const [restored, setRestored] = useState(() => !!settings.token)

  useEffect(() => {
    if (restored) {
      return
    }
    refreshAccessToken()
      .catch(() => undefined)
      .finally(() => setRestored(true))
  }, [restored])

  const token = restored ? settings.token : null

  const { data: profile, isLoading: profileLoading } = useQuery<User>({
    queryKey: queryKeys.session,
    queryFn: () => service.profile(),
    enabled: !!token,
    retry: false,
  })

  const loginMutation = useMutation({
    mutationFn: (payload: { username: string; password: string }) =>
      service.login(payload),
  })

  const signupMutation = useMutation({
    mutationFn: (payload: SignUpPayload) => service.signUp({ payload }),
  })

  const saveSession = useCallback(
    ({ token, data }: SessionResponse) => {
      settings.token = token
      queryClient.setQueryData(queryKeys.session, data)
      navigate(RoutesEnum.DASHBOARD, { replace: true })
    },
    [navigate, queryClient]
  )

  const logout = useCallback(async () => {
    try {
      await service.logout()
      toast.info('Sesión cerrada correctamente.')
    } catch (error) {
      errorResponse({ error })
    } finally {
      settings.removeToken()
      await queryClient.cancelQueries()
      queryClient.clear()

      if (location.pathname !== RoutesEnum.LOGIN) {
        navigate(RoutesEnum.LOGIN, { replace: true })
      }
    }
  }, [navigate, location.pathname, queryClient])

  const value: SessionType = {
    profile,
    login: loginMutation.mutateAsync,
    signup: signupMutation.mutateAsync,
    saveSession,
    logout,
    loading: {
      profile: profileLoading,
      login: loginMutation.isPending,
      signup: signupMutation.isPending,
    },
  }

  if (!restored || (profileLoading && token)) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-sm text-(--text-muted)">
        Cargando sesión...
      </div>
    )
  }

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  )
}
