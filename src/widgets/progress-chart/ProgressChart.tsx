import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from 'recharts';
import type { NameType, ValueType } from 'recharts/types/component/DefaultTooltipContent';
import { metricMeta, type MetricKey, type ProgressReport } from '@/entities/report/model';
import { formatDate, formatDateShort, formatNumber } from '@/shared/lib/format';
import { MarkerIcon, MetricMarker } from './MetricMarker';

interface Props {
  reports: readonly ProgressReport[];
  metrics: readonly MetricKey[];
  height?: number;
  caption: string;
}

type Row = { date: string } & Partial<Record<MetricKey, number>>;

function ChartTooltip({ active, payload, label }: TooltipContentProps<ValueType, NameType>) {
  if (!active || !payload?.length || typeof label !== 'string') return null;
  return (
    <div className="rounded-control border border-line bg-surface px-3 py-2 text-sm shadow-[0_4px_16px_rgb(32_35_33/0.12)]">
      <p className="font-semibold">{formatDate(label)}</p>
      <ul className="mt-1.5 flex flex-col gap-1">
        {payload.map((item) => {
          const meta = metricMeta(item.dataKey as MetricKey);
          return (
            <li key={meta.key} className="flex items-center gap-2">
              <MarkerIcon meta={meta} />
              <span className="text-ink-muted">{meta.label}</span>
              <span className="ml-auto pl-4 font-semibold tabular-nums">
                {formatNumber(Number(item.value))} {meta.unit}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function ProgressChart({ reports, metrics, height = 320, caption }: Props) {
  const rows: Row[] = [...reports]
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .map((r) => {
      const row: Row = { date: r.date };
      for (const key of metrics) {
        const v = r[key];
        if (typeof v === 'number') row[key] = v;
      }
      return row;
    });

  const bounds = (unit: 'кг' | 'см', pad: number): [number, number] => {
    const values = rows.flatMap((row) =>
      metrics
        .filter((k) => metricMeta(k).unit === unit)
        .map((k) => row[k])
        .filter((v): v is number => typeof v === 'number'),
    );
    if (values.length === 0) return [0, 1];
    return [Math.floor(Math.min(...values)) - pad, Math.ceil(Math.max(...values)) + pad];
  };

  const hasKg = metrics.some((k) => metricMeta(k).unit === 'кг');
  const hasCm = metrics.some((k) => metricMeta(k).unit === 'см');
  const summary = metrics.map((k) => metricMeta(k).label.toLowerCase()).join(', ');

  return (
    <div>
      <div
        role="img"
        aria-label={`График: ${summary}, ${rows.length} ${rows.length === 1 ? 'отчёт' : 'отчётов'}. Значения — в таблице под графиком.`}
        style={{ height }}
      >
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 640, height }}>
          <LineChart
            data={rows}
            margin={{ top: 16, right: 4, bottom: 0, left: 4 }}
            accessibilityLayer={false}
          >
            <CartesianGrid vertical={false} stroke="#E5E3DC" />
            <XAxis
              dataKey="date"
              tickFormatter={formatDateShort}
              tick={{ fill: '#626762', fontSize: 12 }}
              tickLine={false}
              axisLine={{ stroke: '#878A84' }}
              minTickGap={28}
              tickMargin={8}
            />
            <YAxis
              yAxisId="kg"
              hide={!hasKg}
              orientation="left"
              domain={bounds('кг', 1)}
              allowDecimals={false}
              tickFormatter={(v: number) => formatNumber(v)}
              tick={{ fill: '#626762', fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              width={44}
              unit=" кг"
            />
            <YAxis
              yAxisId="cm"
              hide={!hasCm}
              orientation="right"
              domain={bounds('см', 2)}
              allowDecimals={false}
              tickFormatter={(v: number) => formatNumber(v)}
              tick={{ fill: '#626762', fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              width={58}
              unit=" см"
            />
            <Tooltip
              content={ChartTooltip}
              cursor={{ stroke: '#878A84', strokeDasharray: '3 3' }}
              isAnimationActive={false}
            />
            {metrics.map((key) => {
              const meta = metricMeta(key);
              return (
                <Line
                  key={key}
                  yAxisId={meta.unit === 'кг' ? 'kg' : 'cm'}
                  dataKey={key}
                  name={meta.label}
                  stroke={meta.color}
                  strokeWidth={key === 'weight' ? 2.5 : 2}
                  connectNulls
                  isAnimationActive={false}
                  dot={({ cx, cy, index }: { cx?: number; cy?: number; index?: number }) =>
                    cx === undefined || cy === undefined ? (
                      <g key={`${key}-${index}`} />
                    ) : (
                      <g key={`${key}-${index}`}>
                        <MetricMarker
                          marker={meta.marker}
                          color={meta.color}
                          cx={cx}
                          cy={cy}
                          r={3.5}
                        />
                      </g>
                    )
                  }
                  activeDot={false}
                />
              );
            })}
          </LineChart>
        </ResponsiveContainer>
      </div>

      <details className="group mt-5 rounded-panel border border-line bg-surface text-sm">
        <summary className="cursor-pointer rounded-panel bg-surface-muted px-4 py-3 font-bold text-ink hover:bg-stone group-open:rounded-b-none">
          Показать значения таблицей
        </summary>
        <div
          className="max-h-80 overflow-auto overscroll-contain rounded-b-panel"
          role="region"
          aria-label="Замеры по датам"
          tabIndex={0}
        >
          <table className="w-full border-separate border-spacing-0 text-left tabular-nums">
            <caption className="sr-only">{caption}</caption>
            <thead className="sticky top-0 z-20 bg-stone">
              <tr>
                <th
                  scope="col"
                  className="sticky left-0 z-10 border-b border-r border-line bg-stone px-3 py-3 font-extrabold sm:px-5"
                >
                  Дата
                </th>
                {metrics.map((k) => (
                  <th
                    key={k}
                    scope="col"
                    className="min-w-18 border-b border-line px-3 py-2 text-right font-bold sm:px-5"
                  >
                    <span className="block">{metricMeta(k).label}</span>
                    <span className="block text-xs font-semibold text-ink-muted">
                      {metricMeta(k).unit}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...rows].reverse().map((row) => (
                <tr
                  key={row.date}
                  className="odd:bg-surface even:bg-surface-muted hover:bg-accent-soft"
                >
                  <th
                    scope="row"
                    className="sticky left-0 border-b border-r border-line bg-inherit px-3 py-3 font-bold whitespace-nowrap sm:px-5"
                  >
                    {formatDate(row.date)}
                  </th>
                  {metrics.map((k) => (
                    <td
                      key={k}
                      className="border-b border-line px-3 py-3 text-right font-semibold sm:px-5"
                    >
                      {row[k] === undefined ? (
                        <span className="text-ink-muted">
                          — <span className="sr-only">не измеряли</span>
                        </span>
                      ) : (
                        formatNumber(row[k])
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
