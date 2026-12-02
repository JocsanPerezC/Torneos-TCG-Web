/** Recorte circular de la foto de perfil: cálculo del marco y recorte final en un canvas. */

export type CropSelection = { x: number; y: number; size: number };
export type CropImageSize = { width: number; height: number };

export const INITIAL_CROP: CropSelection = { x: 0.5, y: 0.5, size: 0.78 };

function clamp(value: number, minimum: number, maximum: number) {
  return Math.max(minimum, Math.min(maximum, value));
}

/** Mantiene el círculo dentro de la imagen. */
export function constrainCrop(selection: CropSelection, image: CropImageSize): CropSelection {
  const side = Math.min(image.width, image.height) * selection.size;
  const halfWidth = side / image.width / 2;
  const halfHeight = side / image.height / 2;
  return {
    x: clamp(selection.x, halfWidth, 1 - halfWidth),
    y: clamp(selection.y, halfHeight, 1 - halfHeight),
    size: selection.size,
  };
}

/** Tamaño de la imagen y posición del círculo, en fracciones del marco cuadrado. */
export function cropDimensions(size: CropImageSize, selection: CropSelection) {
  const aspect = size.width / size.height;
  const width = aspect >= 1 ? 1 : aspect;
  const height = aspect >= 1 ? 1 / aspect : 1;
  const circle = selection.size * Math.min(width, height);
  return {
    width,
    height,
    circle,
    left: (1 - width) / 2 + selection.x * width - circle / 2,
    top: (1 - height) / 2 + selection.y * height - circle / 2,
  };
}

/** Recorta la foto elegida a un cuadrado de 512 px en WebP. */
export async function cropAvatar(file: File, selection: CropSelection) {
  const source = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const nextImage = new Image();
      nextImage.onload = () => resolve(nextImage);
      nextImage.onerror = reject;
      nextImage.src = source;
    });
    const side = Math.min(image.naturalWidth, image.naturalHeight) * selection.size;
    const sourceX = image.naturalWidth * selection.x - side / 2;
    const sourceY = image.naturalHeight * selection.y - side / 2;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    canvas.getContext('2d')?.drawImage(image, sourceX, sourceY, side, side, 0, 0, 512, 512);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/webp', 0.9),
    );
    if (!blob) throw new Error('No se pudo recortar la imagen.');
    return new File([blob], 'avatar.webp', { type: 'image/webp' });
  } finally {
    URL.revokeObjectURL(source);
  }
}
