import { Image } from 'expo-image';
import { Platform } from 'react-native';

import { averageColorFromBlurhash } from '@/lib/blurhash';
import { relativeLuminance } from '@/theme/contrast';

/** Samples the image on a tiny canvas and averages its pixels (web only). */
async function measureOnWeb(uri: string): Promise<number | null> {
  if (typeof document === 'undefined') {
    return null;
  }

  const element = await new Promise<HTMLImageElement | null>((resolve) => {
    const image = new window.Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = uri;
  });

  if (!element) {
    return null;
  }

  const size = 16;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) {
    return null;
  }

  context.drawImage(element, 0, 0, size, size);
  let data: Uint8ClampedArray;
  try {
    data = context.getImageData(0, 0, size, size).data;
  } catch {
    // Tainted canvas (image served without CORS headers).
    return null;
  }

  let total = 0;
  let count = 0;
  for (let index = 0; index < data.length; index += 4) {
    const alpha = data[index + 3] / 255;
    if (alpha < 0.5) {
      continue;
    }
    total += relativeLuminance({ r: data[index], g: data[index + 1], b: data[index + 2] });
    count += 1;
  }

  return count > 0 ? total / count : null;
}

/**
 * Average brightness of a local image, 0..1, or `null` when it cannot be
 * measured (web without canvas access, unsupported format, read failure).
 *
 * Native uses `expo-image`'s BlurHash encoder with a 1×1 grid: that encodes the
 * DC component only, i.e. the average colour.
 */
export async function measureImageLuminance(uri: string): Promise<number | null> {
  try {
    if (Platform.OS === 'web') {
      return await measureOnWeb(uri);
    }

    const hash = await Image.generateBlurhashAsync(uri, [1, 1]);
    if (!hash) {
      return null;
    }
    const color = averageColorFromBlurhash(hash);
    return color ? relativeLuminance(color) : null;
  } catch {
    return null;
  }
}
