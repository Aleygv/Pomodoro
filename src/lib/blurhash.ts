const BASE83_ALPHABET =
  '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz#$%*+,-.:;=?@[]^_{|}~';

const BASE83_INDEX = new Map<string, number>(
  [...BASE83_ALPHABET].map((char, index) => [char, index])
);

/** Decodes a base83 chunk of a BlurHash string into an integer. */
export function decode83(value: string): number {
  let result = 0;
  for (const char of value) {
    const digit = BASE83_INDEX.get(char);
    if (digit === undefined) {
      throw new Error(`Invalid BlurHash character: ${char}`);
    }
    result = result * 83 + digit;
  }
  return result;
}

export type RgbColor = { r: number; g: number; b: number };

/**
 * A 1×1 BlurHash encodes exactly one component — the DC term — which is the
 * average colour of the image. That lets us measure a photo's brightness with
 * the encoder already shipped inside `expo-image`, without decoding pixels.
 *
 * Returns `null` for hashes with more than one component, since those describe
 * gradients rather than a single average colour.
 */
export function averageColorFromBlurhash(hash: string): RgbColor | null {
  if (hash.length < 6) {
    return null;
  }

  let sizeFlag: number;
  let dc: number;
  try {
    sizeFlag = decode83(hash[0]);
    const numY = Math.floor(sizeFlag / 9) + 1;
    const numX = (sizeFlag % 9) + 1;
    if (numX !== 1 || numY !== 1) {
      return null;
    }
    dc = decode83(hash.slice(1, 5));
  } catch {
    return null;
  }

  if (!Number.isFinite(dc) || dc < 0 || dc > 0xffffff) {
    return null;
  }

  return {
    r: (dc >> 16) & 0xff,
    g: (dc >> 8) & 0xff,
    b: dc & 0xff,
  };
}
