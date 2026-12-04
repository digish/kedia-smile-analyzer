import type { BuildMeta } from './buildMeta.ts';

/** User-visible version string, e.g. `v1.0.0 · ea3027d · built 4 Dec 2025, 9:00 am` */
export function formatVersionLabel(meta: Pick<BuildMeta, 'version' | 'gitSha' | 'builtAt'>): string {
  const built = new Date(meta.builtAt).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  return `v${meta.version} · ${meta.gitSha} · built ${built}`;
}