import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { FormField } from '@/components/ui/FormField'
import { AvatarUploader } from '@/components/ui/AvatarUploader'
import { uploadService, userService } from '@/api'
import { queryKeys } from '@/config/queryClient'
import { useSession } from '@/hooks/useSession'
import type ImageAsset from '@/models/app/photos/ImageAsset'
import type User from '@/models/entities/User'
import { profileSchema, type ProfileFormValues } from '@/schemas/profile'
import errorResponse from '@/utils/errorResponse'
import { photoToImageAsset } from './profilePhoto'

export interface ProfileModalProps {
  open: boolean
  onClose: () => void
}

export function ProfileModal({ open, onClose }: ProfileModalProps) {
  const { profile } = useSession()
  if (!open || !profile) {
    return null
  }
  return <ProfileForm profile={profile} onClose={onClose} />
}

function ProfileForm({
  profile,
  onClose,
}: {
  profile: User
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const currentPhoto = photoToImageAsset(profile)
  const [photo, setPhoto] = useState<ImageAsset | null>(currentPhoto)
  const [photoError, setPhotoError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      username: profile.username,
      name: profile.name ?? '',
      surname: profile.surname,
      email: profile.email,
    },
  })

  const photoChanged = !!photo?.file || (!!currentPhoto && !photo)

  const save = useMutation({
    mutationFn: async (values: ProfileFormValues): Promise<User> => {
      let user = profile
      if (photoChanged) {
        user = photo?.file
          ? await userService.updatePhoto(
              (await uploadService.upload(photo.file)).id
            )
          : await userService.removePhoto()
      }
      if (isDirty) {
        user = await userService.updateProfile(values)
      }
      return user
    },
    onSuccess: (user) => {
      queryClient.setQueryData<User>(queryKeys.session, (previous) => ({
        ...previous,
        ...user,
      }))
      toast.success('Perfil actualizado.')
      onClose()
    },
    onError: (err) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.session })
      errorResponse({ error: err })
    },
  })

  const handlePhotoChange = (value: ImageAsset | null) => {
    setPhotoError(null)
    setPhoto(value)
  }

  const close = save.isPending ? () => undefined : onClose

  return (
    <Modal open title="Mi perfil" widthPx={480} onClose={close}>
      <form
        className="flex flex-col gap-5"
        onSubmit={handleSubmit((values) => save.mutate(values))}
        noValidate
      >
        <div className="flex flex-col items-center gap-2">
          <AvatarUploader
            value={photo}
            onChange={handlePhotoChange}
            onError={setPhotoError}
            disabled={save.isPending}
            sizePx={112}
          />
          <span className="text-center text-[12px] text-[var(--text-muted)]">
            Haz clic o arrastra una imagen (máx. 5MB). La foto es opcional.
          </span>
          {photoError && <span className="form-error">{photoError}</span>}
        </div>

        <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2">
          <FormField
            label="Nombre"
            htmlFor="profile-name"
            error={errors.name?.message}
          >
            <input
              id="profile-name"
              className="field-input"
              type="text"
              autoComplete="given-name"
              disabled={save.isPending}
              {...register('name')}
            />
          </FormField>

          <FormField
            label="Apellido"
            htmlFor="profile-surname"
            error={errors.surname?.message}
          >
            <input
              id="profile-surname"
              className="field-input"
              type="text"
              autoComplete="family-name"
              disabled={save.isPending}
              {...register('surname')}
            />
          </FormField>

          <FormField
            label="Usuario"
            htmlFor="profile-username"
            error={errors.username?.message}
          >
            <input
              id="profile-username"
              className="field-input"
              type="text"
              autoComplete="username"
              disabled={save.isPending}
              {...register('username')}
            />
          </FormField>

          <FormField
            label="Email"
            htmlFor="profile-email"
            error={errors.email?.message}
          >
            <input
              id="profile-email"
              className="field-input"
              type="email"
              autoComplete="email"
              disabled={save.isPending}
              {...register('email')}
            />
          </FormField>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[var(--border)] pt-4">
          <Button variant="ghost" disabled={save.isPending} onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant="primary"
            type="submit"
            disabled={(!isDirty && !photoChanged) || save.isPending}
          >
            {save.isPending ? 'Guardando...' : 'Guardar cambios'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
