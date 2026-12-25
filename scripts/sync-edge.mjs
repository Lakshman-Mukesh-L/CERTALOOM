// Copies the shared installer helpers into the desktop-download Edge Function.
// Edge Functions deploy as a self-contained folder, so they cannot import workspace packages.
import { readFileSync, writeFileSync } from 'node:fs';

const HEADER =
  '// GENERATED COPY of packages/shared/src/phase031.ts. Do not edit here: edit the source and run\n' +
  '// `npm run sync:edge`. tests/unit/phase031.test.ts fails if the two drift apart.\n';

const source = readFileSync('packages/shared/src/phase031.ts', 'utf8');
writeFileSync('supabase/functions/desktop-download/installers.ts', HEADER + source);
console.log('Synced supabase/functions/desktop-download/installers.ts');
