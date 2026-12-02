import { useRef, useState, type PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { useObjectUrl } from '@/lib/useObjectUrl';
import {
  constrainCrop,
  cropDimensions,
  INITIAL_CROP,
  type CropImageSize,
  type CropSelection,
} from '@/features/profile/avatarCrop';

/** Elegir qué parte de la foto queda en el círculo: se arrastra y se cambia el tamaño. */
export function AvatarCropModal({
  file,
  saving,
  onCancel,
  onConfirm,
}: {
  file: File;
  saving: boolean;
  onCancel: () => void;
  onConfirm: (selection: CropSelection) => void;
}) {
  const { t } = useTranslation();
  const preview = useObjectUrl(file);
  const [selection, setSelection] = useState<CropSelection>(INITIAL_CROP);
  const [imageSize, setImageSize] = useState<CropImageSize>();
  const [drag, setDrag] = useState<{
    pointerId: number;
    x: number;
    y: number;
    selection: CropSelection;
  }>();
  const frameRef = useRef<HTMLDivElement>(null);
  const dimensions = imageSize ? cropDimensions(imageSize, selection) : undefined;

  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag || event.pointerId !== drag.pointerId || !imageSize) return;
    const frame = frameRef.current;
    if (!frame) return;
    const start = cropDimensions(imageSize, drag.selection);
    const bounds = frame.getBoundingClientRect();
    setSelection(
      constrainCrop(
        {
          ...drag.selection,
          x: drag.selection.x + (event.clientX - drag.x) / bounds.width / start.width,
          y: drag.selection.y + (event.clientY - drag.y) / bounds.height / start.height,
        },
        imageSize,
      ),
    );
  };

  if (!preview) return null;
  return (
    <Modal
      title={t('app.profile.cropAvatarTitle')}
      description={t('app.profile.cropAvatarDescription')}
      dialogClassName="profile-avatar-crop-dialog"
      onClose={onCancel}
    >
      <div ref={frameRef} className={`profile-avatar-crop-preview${drag ? ' is-dragging' : ''}`}>
        <img
          src={preview}
          alt=""
          draggable={false}
          onLoad={(event) =>
            setImageSize({
              width: event.currentTarget.naturalWidth,
              height: event.currentTarget.naturalHeight,
            })
          }
          style={
            dimensions
              ? {
                  width: `${dimensions.width * 100}%`,
                  height: `${dimensions.height * 100}%`,
                  left: `${(1 - dimensions.width) * 50}%`,
                  top: `${(1 - dimensions.height) * 50}%`,
                }
              : undefined
          }
        />
        {dimensions && (
          <div
            className={`profile-avatar-crop-selection${drag ? ' is-dragging' : ''}`}
            style={{
              width: `${dimensions.circle * 100}%`,
              height: `${dimensions.circle * 100}%`,
              left: `${dimensions.left * 100}%`,
              top: `${dimensions.top * 100}%`,
            }}
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              setDrag({
                pointerId: event.pointerId,
                x: event.clientX,
                y: event.clientY,
                selection,
              });
            }}
            onPointerMove={move}
            onPointerUp={() => setDrag(undefined)}
            onPointerCancel={() => setDrag(undefined)}
          />
        )}
      </div>
      <label className="mt-4 block text-sm font-semibold">
        {t('app.profile.cropSize')}
        <input
          className="profile-avatar-crop-zoom"
          type="range"
          min="0.25"
          max="1"
          step="0.05"
          value={selection.size}
          onChange={(event) => {
            const size = Number(event.target.value);
            setSelection((current) =>
              imageSize ? constrainCrop({ ...current, size }, imageSize) : { ...current, size },
            );
          }}
        />
      </label>
      <p className="mt-2 text-sm text-muted-foreground">{t('app.profile.cropAvatarHelp')}</p>
      <div className="mt-5 flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={onCancel}>
          {t('app.common.cancel')}
        </Button>
        <Button
          type="button"
          className="app-button app-button--primary"
          disabled={saving}
          onClick={() => onConfirm(selection)}
        >
          {saving ? t('app.profile.saving') : t('app.profile.savePhoto')}
        </Button>
      </div>
    </Modal>
  );
}
