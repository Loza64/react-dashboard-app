import type ImageAsset from '@/models/app/photos/ImageAsset'
import type User from '@/models/entities/User'

export function photoToImageAsset(user?: User | null): ImageAsset | null {
  const photo = user?.photo
  if (!photo) {
    return null
  }
  return {
    id: photo.id,
    url: photo.secureUrl,
    blurHash: photo.blurhash ?? undefined,
  }
}

export function userInitial(user?: User | null): string {
  return (user?.name || user?.username || '?').charAt(0).toUpperCase()
}
