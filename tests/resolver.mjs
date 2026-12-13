import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const CANDIDATE_EXTENSIONS = ['.ts', '.tsx', '.js', '.mjs', '/index.ts', '/index.tsx'];

/** Native-only packages are replaced with lightweight stubs for unit tests. */
const STUBS = {
  'react-native': 'tests/stubs/react-native.ts',
  'expo-crypto': 'tests/stubs/expo-crypto.ts',
};

/**
 * Minimal resolver so that Node's test runner can import app modules directly:
 * - maps the `@/` alias to `src/`
 * - adds the extension that Metro would infer (`.ts`, `/index.ts`, ...)
 * - swaps native modules for stubs
 *
 * Keeps unit tests free of any bundler or transform step.
 */
export async function resolve(specifier, context, nextResolve) {
  const stub = STUBS[specifier];
  if (stub) {
    return { url: pathToFileURL(path.join(projectRoot, stub)).href, shortCircuit: true };
  }

  let target = null;

  if (specifier.startsWith('@/')) {
    target = path.join(projectRoot, 'src', specifier.slice(2));
  } else if (specifier.startsWith('.') && context.parentURL?.startsWith('file:')) {
    const parentDir = path.dirname(fileURLToPath(context.parentURL));
    target = path.resolve(parentDir, specifier);
  }

  if (target) {
    if (existsSync(target) && path.extname(target) !== '') {
      return { url: pathToFileURL(target).href, shortCircuit: true };
    }
    const match = CANDIDATE_EXTENSIONS.map((extension) => target + extension).find((candidate) =>
      existsSync(candidate)
    );
    if (match) {
      return { url: pathToFileURL(match).href, shortCircuit: true };
    }
  }

  return nextResolve(specifier, context);
}
