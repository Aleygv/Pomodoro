import * as Crypto from 'expo-crypto';

/** RFC 4122 v4 identifier, safe to use as a primary key. */
export function createId(): string {
  return Crypto.randomUUID();
}
