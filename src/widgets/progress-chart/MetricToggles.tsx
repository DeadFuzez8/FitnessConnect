import { METRICS, type MetricKey } from '@/entities/report/model';
import { cn } from '@/shared/lib/cn';
import { MarkerIcon } from './MetricMarker';

export function MetricToggles({
  available,
  selected,
  onChange,
}: {
  available: readonly MetricKey[];
  selected: readonly MetricKey[];
  onChange: (next: MetricKey[]) => void;
}) {
  const toggle = (key: MetricKey) => {
    const next = selected.includes(key) ? selected.filter((k) => k !== key) : [...selected, key];
    if (next.length > 0) onChange(METRICS.map((m) => m.key).filter((k) => next.includes(k)));
  };

  return (
    <fieldset>
      <legend className="sr-only">Параметры на графике</legend>
      <div className="flex flex-wrap gap-2">
        {METRICS.filter((m) => available.includes(m.key)).map((m) => {
          const checked = selected.includes(m.key);
          return (
            <label
              key={m.key}
              className={cn(
                'inline-flex h-8 cursor-pointer items-center gap-2 rounded-full border px-3 text-sm font-semibold transition-colors',
                'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent-strong',
                checked
                  ? 'border-ink bg-surface text-ink'
                  : 'border-line-strong/50 text-ink-muted hover:text-ink',
              )}
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={checked}
                onChange={() => toggle(m.key)}
              />
              <span className={cn(!checked && 'opacity-40')}>
                <MarkerIcon meta={m} />
              </span>
              {m.label}
              <span className="font-medium text-ink-muted">{m.unit}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
