import { BUILD_META } from '../../shared/buildMeta.ts';
import { formatVersionLabel } from '../../shared/formatVersionLabel.ts';

const label = formatVersionLabel(BUILD_META);

export function BuildVersion() {
  return (
    <p className="build-version" title={`Build ID ${BUILD_META.builtAt}`}>
      {label}
    </p>
  );
}