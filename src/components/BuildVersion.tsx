import { useEffect, useState } from 'react';
import { BUILD_META } from '../../shared/buildMeta.ts';
import { formatVersionLabel } from '../../shared/formatVersionLabel.ts';

const embeddedLabel = formatVersionLabel(BUILD_META);

interface LiveVersion {
  buildNumber: number;
  gitSha: string;
  builtAt?: string;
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

  const liveMeta =
    live != null
      ? {
          version: BUILD_META.version,
          buildNumber: live.buildNumber,
          gitSha: live.gitSha,
          builtAt: live.builtAt ?? BUILD_META.builtAt,
        }
      : null;

  const displayLabel = liveMeta ? formatVersionLabel(liveMeta) : embeddedLabel;

  const title = [
    `Shell · build #${BUILD_META.buildNumber} · ${BUILD_META.gitSha}`,
    live
      ? `Server · build #${live.buildNumber} · ${live.gitSha}`
      : fetchFailed
        ? 'Server version unavailable'
        : 'Checking server…',
    BUILD_META.builtAt,
  ].join('\n');

  return (
    <div className="build-version-wrap">
      {stale && live && (
        <p className="build-version-stale-banner" role="status">
          Newer release is live on the server — pull down to refresh Safari, or remove the Home
          Screen icon and reopen this URL.
        </p>
      )}
      <p className="build-version" title={title}>
        {live ? (
          <>
            <span className="build-version-server">Live · {displayLabel}</span>
            {stale && (
              <span className="build-version-shell">
                {' '}
                (cached shell: build {BUILD_META.buildNumber} · {BUILD_META.gitSha})
              </span>
            )}
          </>
        ) : (
          embeddedLabel
        )}
      </p>
    </div>
  );
}