import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import axios from 'axios'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { queryClient } from '@/config/queryClient'
import { sdkSettings } from '@/sdk/core/SdkSettings'
import { server } from './server'

axios.defaults.adapter = 'fetch'

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))

afterEach(() => {
  cleanup()
  server.resetHandlers()
  sdkSettings.removeToken()
  queryClient.clear()
})

afterAll(() => server.close())
