import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { createId } from '@/lib/id';

const BACKGROUNDS_FOLDER = 'backgrounds';
const FALLBACK_EXTENSION = '.jpg';

function backgroundsDirectory(): Directory {
  return new Directory(Paths.document, BACKGROUNDS_FOLDER);
}

function ensureDirectory(): Directory {
  const directory = backgroundsDirectory();
  directory.create({ intermediates: true, idempotent: true });
  return directory;
}

function extensionFromUri(uri: string): string {
  const withoutQuery = uri.split('?')[0];
  const match = /\.([a-zA-Z0-9]{2,5})$/.exec(withoutQuery);
  const extension = match?.[1]?.toLowerCase();
  if (extension && ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif', 'gif'].includes(extension)) {
    return `.${extension}`;
  }
  return FALLBACK_EXTENSION;
}

/**
 * Copies a picked image into the app's document directory so that the timer
 * background survives cache eviction and picker cleanup.
 *
 * Web has no persistent document directory; there the picked blob/data URI is
 * returned as-is, which is enough for previewing the app in a browser.
 */
export async function importBackgroundImage(sourceUri: string): Promise<string> {
  if (Platform.OS === 'web') {
    return sourceUri;
  }

  const directory = ensureDirectory();
  const destination = new File(directory, `${createId()}${extensionFromUri(sourceUri)}`);
  await new File(sourceUri).copy(destination);
  return destination.uri;
}

/** Best-effort removal; a missing file is not an error. */
export function deleteBackgroundImage(uri: string | null | undefined): void {
  if (!uri || Platform.OS === 'web' || !uri.startsWith('file://')) {
    return;
  }
  try {
    const file = new File(uri);
    if (file.exists) {
      file.delete();
    }
  } catch {
    // Orphaned images are harmless; never block the user flow on cleanup.
  }
}
