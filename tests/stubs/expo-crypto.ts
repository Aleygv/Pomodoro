let counter = 0;

/** Deterministic UUID stand-in for tests. */
export function randomUUID(): string {
  counter += 1;
  return `00000000-0000-4000-8000-${String(counter).padStart(12, '0')}`;
}
