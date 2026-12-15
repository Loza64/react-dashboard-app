import { ProtectedRoute } from '@/components/guards/ProtectedRoute'
import { permissions } from '@/enum/permission'
import UsersList from '@/features/users/UsersList'

export default function UsersPage() {
  return (
    <ProtectedRoute permission={permissions.users_read}>
      <UsersList />
    </ProtectedRoute>
  )
}
