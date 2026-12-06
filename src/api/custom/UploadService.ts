import type Upload from '@/models/entities/Upload'
import { sdkSettings } from '@/sdk/core/SdkSettings'
import { AxiosConfig } from '@/sdk/core/AxiosConfig'

export default class UploadService {
  private readonly axios = AxiosConfig({
    origin: sdkSettings.apiService,
    initPath: 'api',
  })

  public async upload(file: File): Promise<Upload> {
    const form = new FormData()
    form.append('file', file)
    const res = await this.axios.post<Upload>('/uploads', form)
    return res.data
  }
}
