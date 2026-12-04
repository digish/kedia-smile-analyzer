/** User-visible version string, e.g. `v1.0.0 · build 12 · 82966b9 · built 4 Dec 2026, 10:50 am` */
export function formatVersionLabel(meta: {
  version: string;
  buildNumber: number;
  gitSha: string;
  builtAt: string;
}): string {
  const built = new Date(meta.builtAt).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  return `v${meta.version} · build ${meta.buildNumber} · ${meta.gitSha} · built ${built}`;
}