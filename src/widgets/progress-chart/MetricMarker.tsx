import type { MetricMeta } from '@/entities/report/model';

export function MetricMarker({
  marker,
  color,
  cx = 6,
  cy = 6,
  r = 4,
}: {
  marker: MetricMeta['marker'];
  color: string;
  cx?: number;
  cy?: number;
  r?: number;
}) {
  switch (marker) {
    case 'circle':
      return <circle cx={cx} cy={cy} r={r} fill={color} />;
    case 'square':
      return <rect x={cx - r} y={cy - r} width={r * 2} height={r * 2} fill={color} />;
    case 'triangle':
      return (
        <path
          d={`M${cx} ${cy - r - 0.5}L${cx + r + 0.5} ${cy + r}H${cx - r - 0.5}Z`}
          fill={color}
        />
      );
    case 'diamond':
      return (
        <path
          d={`M${cx} ${cy - r - 1}L${cx + r + 1} ${cy}L${cx} ${cy + r + 1}L${cx - r - 1} ${cy}Z`}
          fill={color}
        />
      );
    case 'cross':
      return (
        <path
          d={`M${cx - r} ${cy - r}L${cx + r} ${cy + r}M${cx + r} ${cy - r}L${cx - r} ${cy + r}`}
          stroke={color}
          strokeWidth={2}
        />
      );
    case 'ring':
      return <circle cx={cx} cy={cy} r={r - 0.5} fill="#fff" stroke={color} strokeWidth={2} />;
    case 'bar':
      return <rect x={cx - r} y={cy - 1.5} width={r * 2} height={3} fill={color} />;
  }
}

export function MarkerIcon({ meta }: { meta: Pick<MetricMeta, 'marker' | 'color'> }) {
  return (
    <svg viewBox="0 0 12 12" aria-hidden className="size-3 shrink-0">
      <MetricMarker marker={meta.marker} color={meta.color} />
    </svg>
  );
}
