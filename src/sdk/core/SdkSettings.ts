export default class SdkSettings {
  private accessToken: string | null = null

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
}

export const sdkSettings = new SdkSettings()
