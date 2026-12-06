import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Trash2 } from 'lucide-react'
import { toast } from 'react-toastify'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { AvatarUploader } from '@/components/ui/AvatarUploader'
import { uploadService, userService } from '@/api'
import { queryKeys } from '@/config/queryClient'
import { useSession } from '@/hooks/useSession'
import type ImageAsset from '@/models/app/photos/ImageAsset'
import type User from '@/models/entities/User'
import errorResponse from '@/utils/errorResponse'
import { photoToImageAsset } from './profilePhoto'

export interface ProfilePhotoModalProps {
  open: boolean
  onClose: () => void
}

export function ProfilePhotoModal({ open, onClose }: ProfilePhotoModalProps) {
  if (!open) {
    return null
  }
  return <ProfilePhotoForm onClose={onClose} />
}

function ProfilePhotoForm({ onClose }: { onClose: () => void }) {
  const { profile } = useSession()
  const queryClient = useQueryClient()
  const current = photoToImageAsset(profile)
  const [draft, setDraft] = useState<ImageAsset | null>(current)
  const [error, setError] = useState<string | null>(null)

  const save = useMutation({
    mutationFn: async (): Promise<User> => {
      if (draft?.file) {
        const upload = await uploadService.upload(draft.file)
        return userService.updatePhoto(upload.id)
      }
      return userService.removePhoto()
    },
    onSuccess: (user) => {
      queryClient.setQueryData<User>(queryKeys.session, (previous) => ({
        ...previous,
        ...user,
      }))
      toast.success(
        user.photo ? 'Foto de perfil actualizada.' : 'Foto de perfil eliminada.'
      )
      onClose()
    },
    onError: (err) => errorResponse({ error: err }),
  })

  const hasChanges = draft?.file !== undefined || (!!current && !draft)

  const handleChange = (value: ImageAsset | null) => {
    setError(null)
    setDraft(value)
  }

  return (
    <Modal
      open
      title="Foto de perfil"
      widthPx={420}
      onClose={save.isPending ? () => undefined : onClose}
    >
      <div className="flex flex-col items-center gap-4">
        <AvatarUploader
          value={draft}
          onChange={handleChange}
          onError={setError}
          disabled={save.isPending}
          sizePx={132}
        />

        <p className="m-0 max-w-[32ch] text-center text-[13px] text-[var(--text-muted)]">
          Haz clic o arrastra una imagen (máx. 5MB) para cambiar tu foto. La
          foto es opcional.
        </p>

        {error && (
          <span className="text-[13px] text-[var(--danger)]">{error}</span>
        )}

        <div className="flex w-full flex-wrap items-center gap-2.5 border-t border-[var(--border)] pt-4">
          {current && draft && !draft.file && (
            <Button
              variant="ghost"
              disabled={save.isPending}
              onClick={() => handleChange(null)}
            >
              <Trash2 size={14} />
              Quitar foto
            </Button>
          )}

          <span className="flex-1" />

          <Button variant="ghost" disabled={save.isPending} onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant="primary"
            disabled={!hasChanges || save.isPending}
            onClick={() => save.mutate()}
          >
            {save.isPending ? 'Guardando...' : 'Guardar'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
