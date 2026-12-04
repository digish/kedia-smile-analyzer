import { useEffect, useState } from 'react';
import { BUILD_META } from '../../shared/buildMeta.ts';
import { formatVersionLabel } from '../../shared/formatVersionLabel.ts';

const embeddedLabel = formatVersionLabel(BUILD_META);

interface LiveVersion {
  buildNumber: number;
  gitSha: string;
}

export function BuildVersion() {
  const [live, setLive] = useState<LiveVersion | null>(null);
  const [fetchFailed, setFetchFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/version', { cache: 'no-store' });
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as LiveVersion;
        if (!cancelled) setLive(data);
      } catch {
        if (!cancelled) setFetchFailed(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const stale =
    live != null &&
    (live.buildNumber !== BUILD_META.buildNumber || live.gitSha !== BUILD_META.gitSha);

  const title = [
    `Embedded · build #${BUILD_META.buildNumber} · ${BUILD_META.gitSha}`,
    live ? `Server · build #${live.buildNumber} · ${live.gitSha}` : fetchFailed ? 'Server version unavailable' : 'Checking server…',
    BUILD_META.builtAt,
  ].join('\n');

  return (
    <p className="build-version" title={title}>
      {embeddedLabel}
      {stale && live && (
        <span className="build-version-live">
          {' '}
          · live server: build {live.buildNumber} · {live.gitSha}
        </span>
      )}
    </p>
  );
}