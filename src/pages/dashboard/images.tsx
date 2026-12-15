import { ProtectedRoute } from '@/components/guards/ProtectedRoute'
import { permissions } from '@/enum/permission'
import ImageUploadDemo from '@/features/demo/ImageUploadDemo'

export default function ImagesPage() {
  return (
    <ProtectedRoute permission={permissions.uploads_create}>
      <ImageUploadDemo />
    </ProtectedRoute>
  )
}
