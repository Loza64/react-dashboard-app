import { ProtectedRoute } from '@/components/guards/ProtectedRoute'
import { permissions } from '@/enum/permission'

export default function PermissionsGate() {
  return <ProtectedRoute permission={permissions.permissions_read} />
}
