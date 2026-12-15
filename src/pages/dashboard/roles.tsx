import { ProtectedRoute } from '@/components/guards/ProtectedRoute'
import { permissions } from '@/enum/permission'

export default function RolesGate() {
  return <ProtectedRoute permission={permissions.roles_read} />
}
