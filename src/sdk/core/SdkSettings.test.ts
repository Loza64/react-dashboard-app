import { describe, expect, it } from 'vitest'
import SdkSettings from './SdkSettings'

describe('SdkSettings', () => {
  it('guarda el access token solo en memoria', () => {
    const settings = new SdkSettings()

    settings.token = 'abc'

    expect(settings.token).toBe('abc')
    expect(localStorage.length).toBe(0)
    expect(sessionStorage.length).toBe(0)
  })

  it('cada instancia empieza sin token, como una página recién cargada', () => {
    const before = new SdkSettings()
    before.token = 'abc'

    expect(new SdkSettings().token).toBeNull()
  })

  it('borra el token al cerrar sesión', () => {
    const settings = new SdkSettings()
    settings.token = 'abc'

    settings.removeToken()

    expect(settings.token).toBeNull()
  })

  it('usa solo el origen de VITE_API_SERVICE', () => {
    expect(new SdkSettings().apiService).toBe('http://api.test')
  })
})
