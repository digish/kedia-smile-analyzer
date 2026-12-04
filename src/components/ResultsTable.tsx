import {
  FACTOR_LABELS,
  type FactorKey,
  type ScoredStock,
} from '../../shared/types.ts';

type SortKey = 'growthIndex' | FactorKey | 'symbol';

interface Props {
  rows: ScoredStock[];
  sortKey: SortKey;
  sortDir: 'asc' | 'desc';
  onSort: (key: SortKey) => void;
  selectedSymbol: string | null;
  onSelect: (symbol: string) => void;
}

const FACTOR_KEYS = Object.keys(FACTOR_LABELS) as FactorKey[];

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'growthIndex', label: 'Growth Index' },
  { value: 'symbol', label: 'Symbol' },
  ...FACTOR_KEYS.map((k) => ({ value: k, label: FACTOR_LABELS[k] })),
];

export function ResultsTable({
  rows,
  sortKey,
  sortDir,
  onSort,
  selectedSymbol,
  onSelect,
}: Props) {
  const arrow = (key: SortKey) => (sortKey === key ? (sortDir === 'asc' ? ' ▲' : ' ▼') : '');

  return (
    <section className="panel results-table-wrap">
      <h2>Ranked results</h2>

      <div className="mobile-sort-bar" aria-label="Sort results">
        <label className="mobile-sort-field">
          <span className="sr-only">Sort by</span>
          <select
            className="mobile-sort-select"
            value={sortKey}
            onChange={(e) => onSort(e.target.value as SortKey)}
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="mobile-sort-dir"
          aria-label={`Sort direction: ${sortDir === 'asc' ? 'ascending' : 'descending'}`}
          onClick={() => onSort(sortKey)}
        >
          {sortDir === 'asc' ? '↑ Asc' : '↓ Desc'}
        </button>
      </div>

      <ul className="results-cards" aria-label="Ranked results (cards)">
        {rows.map((row) => (
          <li key={row.metrics.symbol}>
            <button
              type="button"
              className={`result-card${selectedSymbol === row.metrics.symbol ? ' selected' : ''}`}
              onClick={() => onSelect(row.metrics.symbol)}
            >
              <header className="result-card-head">
                <div>
                  <strong className="result-card-symbol">{row.metrics.symbol}</strong>
                  <span className="result-card-name">{row.metrics.name}</span>
                </div>
                <span className="result-card-growth">{row.growthIndex.toFixed(1)}</span>
              </header>
              <dl className="result-card-factors">
                {FACTOR_KEYS.map((k) => (
                  <div key={k}>
                    <dt>{FACTOR_LABELS[k]}</dt>
                    <dd>{row.factors[k].toFixed(0)}</dd>
                  </div>
                ))}
              </dl>
            </button>
          </li>
        ))}
      </ul>

      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>
                <button type="button" className="th-btn" onClick={() => onSort('symbol')}>
                  Symbol{arrow('symbol')}
                </button>
              </th>
              <th>Name</th>
              <th>
                <button type="button" className="th-btn" onClick={() => onSort('growthIndex')}>
                  Growth Index{arrow('growthIndex')}
                </button>
              </th>
              {FACTOR_KEYS.map((k) => (
                <th key={k}>
                  <button type="button" className="th-btn" onClick={() => onSort(k)}>
                    {FACTOR_LABELS[k]}
                    {arrow(k)}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.metrics.symbol}
                className={selectedSymbol === row.metrics.symbol ? 'selected' : ''}
                onClick={() => onSelect(row.metrics.symbol)}
              >
                <td>{row.metrics.symbol}</td>
                <td>{row.metrics.name}</td>
                <td className="num strong">{row.growthIndex.toFixed(1)}</td>
                {FACTOR_KEYS.map((k) => (
                  <td key={k} className="num">
                    {row.factors[k].toFixed(0)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}