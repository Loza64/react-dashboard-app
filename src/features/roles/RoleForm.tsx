import { useEffect, useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import useCrud from '@/hooks/core/useCrud'
import { isBaseRole, useHierarchy } from '@/hooks/useHierarchy'
import { usePermissions } from '@/hooks/usePermissions'
import { permissions } from '@/enum/permission'
import { roleService, permissionService } from '@/api'
import Role from '@/models/entities/Role'
import Permissions from '@/models/entities/Permissions'
import { FormField } from '@/components/ui/FormField'
import { Button } from '@/components/ui/Button'
import { SelectApi } from '@/components/ui/SelectApi'
import { roleFormSchema, type RoleFormValues } from '@/schemas/role'
import errorResponse from '@/utils/errorResponse'

export interface RoleFormProps {
  roleId: string | number | null
  onSaved: () => void
  onCancelled: () => void
}

const renderPermission = (item: Permissions): string =>
  item.title ?? `${item.name}`

export function RoleForm({ roleId, onSaved, onCancelled }: RoleFormProps) {
  const crud = useCrud<Role>({ service: roleService, queryKey: 'roles' })
  const hierarchy = useHierarchy()
  const { can } = usePermissions()
  const canListPermissions = can(permissions.permissions_read)
  const [formError, setFormError] = useState<string | null>(null)
  const saving = crud.isCreating || crud.isUpdating
  const isEditing = roleId !== null && roleId !== undefined

  const { data: editRole, isLoading: loadingEdit } = crud.useFindById({
    id: roleId ?? '',
  })
  const fixedLevel = isEditing && isBaseRole(editRole?.name)
  const originalPermissions = new Set(
    (editRole?.permissions ?? []).map(({ id }) => id)
  )

  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    formState: { errors },
  } = useForm<RoleFormValues>({
    resolver: zodResolver(roleFormSchema),
    defaultValues: { name: '', level: 0, active: true, permissions: [] },
  })

  useEffect(() => {
    if (editRole && isEditing) {
      reset({
        name: editRole.name ?? '',
        level: editRole.level ?? 0,
        active: editRole.active,
        permissions: editRole.permissions ?? [],
      })
    }
  }, [editRole, isEditing, reset])

  const onSubmit = async (values: RoleFormValues) => {
    if (!fixedLevel && !hierarchy.canManageLevel(values.level)) {
      setError('level', {
        message: `Solo puedes asignar niveles de 0 a ${hierarchy.maxAssignableLevel}.`,
      })
      return
    }

    setFormError(null)
    const payload: Partial<Role> = {
      name: values.name,
      active: values.active,
      ...(canListPermissions
        ? {
            permissions: values.permissions.map(({ id }) => ({
              id,
            })) as Permissions[],
          }
        : {}),
      ...(fixedLevel ? {} : { level: values.level }),
    }

    try {
      if (isEditing) {
        await crud.update({ id: roleId, payload, onForbidden: () => {} })
      } else {
        await crud.create({ payload: payload as Role, onForbidden: () => {} })
      }
      onSaved()
    } catch (error) {
      setFormError(errorResponse({ error, alert: false }).message)
    }
  }

  if (isEditing && loadingEdit) {
    return <div className="form-loading-state">Cargando datos del rol...</div>
  }

  return (
    <form className="form-grid" onSubmit={handleSubmit(onSubmit)} noValidate>
      <FormField
        label="Nombre"
        htmlFor="role-name"
        error={errors.name?.message}
      >
        <input
          id="role-name"
          className="field-input"
          type="text"
          {...register('name')}
        />
      </FormField>

      <FormField
        label="Nivel"
        htmlFor="role-level"
        hint={
          fixedLevel
            ? 'Es un rol base: su nivel es fijo.'
            : `Mayor nivel, más autoridad. Puedes asignar de 0 a ${hierarchy.maxAssignableLevel}; tu nivel es ${hierarchy.level}.`
        }
        error={errors.level?.message}
      >
        <input
          id="role-level"
          className="field-input"
          type="number"
          min={0}
          max={hierarchy.maxAssignableLevel}
          step={1}
          readOnly={fixedLevel}
          {...register('level', { valueAsNumber: true })}
        />
      </FormField>

      {canListPermissions && (
        <FormField
          label="Permisos"
          hint="Solo puedes otorgar permisos que tú tienes."
        >
          <Controller
            control={control}
            name="permissions"
            render={({ field }) => (
              <SelectApi<Permissions>
                multiple
                service={permissionService}
                querySearch={(search) => ({ search })}
                queryParams={{ pageSize: 200 }}
                renderOption={renderPermission}
                isOptionDisabled={(item) =>
                  !hierarchy.hasPermission(item.name) &&
                  !originalPermissions.has(item.id)
                }
                value={field.value}
                onChange={(value) =>
                  field.onChange(
                    Array.isArray(value) ? value : value ? [value] : []
                  )
                }
                placeholder="Selecciona permisos"
                notFoundText="No se encontraron permisos"
              />
            )}
          />
        </FormField>
      )}

      <label className="form-toggle">
        <input type="checkbox" {...register('active')} />
        Rol activo
      </label>

      {formError && <span className="form-error">{formError}</span>}

      <div className="form-actions">
        <Button variant="ghost" onClick={onCancelled}>
          Cancelar
        </Button>
        <Button type="submit" variant="primary" disabled={saving}>
          {saving ? 'Guardando...' : 'Guardar'}
        </Button>
      </div>
    </form>
  )
}
