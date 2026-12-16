const LEGACY_STORAGE_KEYS = ['token', 'refreshToken']

export default class SdkSettings {
  private accessToken: string | null = null

  constructor() {
    this.clearLegacyStorage()
  }

  get apiService(): string {
    try {
      const url = new URL(import.meta.env.VITE_API_SERVICE).origin
      if (!url) {
        throw new Error('VITE_API_SERVICE not defined in environment')
      }
      return url
    } catch {
      throw new Error('Failed to get authService from environment')
    }
  }

  set token(value: string) {
    this.accessToken = value
  }

  get token(): string | null {
    return this.accessToken
  }

  removeToken() {
    this.accessToken = null
  }

  get secretKey(): string {
    try {
      const key = import.meta.env.VITE_SECRET_KEY
      if (!key) {
        throw new Error('VITE_SECRET_KEY not defined in environment')
      }
      return key
    } catch {
      throw new Error('Failed to get secretKey from environment')
    }
  }

  private clearLegacyStorage() {
    try {
      LEGACY_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key))
    } catch {
      return
    }
  }
}

export const sdkSettings = new SdkSettings()
