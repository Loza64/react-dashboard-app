import UserService from './custom/UserService'
import UploadService from './custom/UploadService'
import Role from '@/models/entities/Role'
import Permissions from '@/models/entities/Permissions'
import Service from '@/sdk/core/Service'

//custom
export const userService = new UserService()
export const uploadService = new UploadService()

//core
export const roleService = new Service<Role>({ endpoint: 'roles' })

export const permissionService = new Service<Permissions>({
  endpoint: 'permissions',
})
