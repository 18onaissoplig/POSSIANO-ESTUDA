import {
  BarChartData,
  FunctionPlotData,
  LineChartData,
  PieChartData,
  QuestionChartData,
} from '../types';

const PIE_COLORS = ['#0D7A5F', '#0F1729', '#D97706', '#2563EB', '#DC2626', '#7C3AED'];

function formatValue(val: number, unit = ''): string {
  const formatted = Number.isInteger(val) ? String(val) : String(val).replace('.', ',');
  return unit === '%' ? `${formatted}%` : unit ? `${formatted} ${unit}` : formatted;
}

function BarChart({ data }: { data: BarChartData }) {
  const W = 560;
  const H = 260;
  const pad = { top: 28, right: 20, bottom: 44, left: 50 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const rawMax = Math.max(...data.items.map((i) => i.value), 1);
  const yMax = data.yMax ?? Math.ceil((rawMax * 1.15) / 10) * 10;
  const step = data.yStep ?? Math.max(1, Math.round(yMax / 4));
  const ticks: number[] = [];
  for (let v = 0; v <= yMax; v += step) ticks.push(v);

  const slotW = plotW / data.items.length;
  const barW = Math.min(54, slotW * 0.62);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-auto max-h-[290px] block"
      role="img"
      aria-label={data.title}
    >
      {/* Gridlines & Y ticks */}
      {ticks.map((t) => {
        const y = pad.top + plotH - (t / yMax) * plotH;
        return (
          <g key={t}>
            <line
              x1={pad.left}
              y1={y}
              x2={W - pad.right}
              y2={y}
              className="stroke-[#E2E6EC] dark:stroke-[#222E3F]"
              strokeDasharray={t === 0 ? undefined : '4 4'}
              strokeWidth={1}
            />
            <text
              x={pad.left - 8}
              y={y + 4}
              textAnchor="end"
              className="fill-[#64748B] dark:fill-[#94A3B8] text-[11px] font-mono"
            >
              {formatValue(t, data.unit === '%' ? '%' : '')}
            </text>
          </g>
        );
      })}

      {/* Axes */}
      <line
        x1={pad.left}
        y1={pad.top}
        x2={pad.left}
        y2={pad.top + plotH}
        className="stroke-[#94A3B8] dark:stroke-[#475569]"
        strokeWidth={1.2}
      />
      <line
        x1={pad.left}
        y1={pad.top + plotH}
        x2={W - pad.right}
        y2={pad.top + plotH}
        className="stroke-[#94A3B8] dark:stroke-[#475569]"
        strokeWidth={1.2}
      />

      {/* Bars */}
      {data.items.map((item, idx) => {
        const barH = Math.max(2, (item.value / yMax) * plotH);
        const cx = pad.left + idx * slotW + slotW / 2;
        const x = cx - barW / 2;
        const y = pad.top + plotH - barH;
        return (
          <g key={item.label}>
            <rect
              x={x}
              y={y}
              width={barW}
              height={barH}
              rx={6}
              className={
                item.highlight
                  ? 'fill-[#D97706] dark:fill-[#F59E0B]'
                  : 'fill-[#0D7A5F] dark:fill-[#10B981]'
              }
            />
            <text
              x={cx}
              y={y - 7}
              textAnchor="middle"
              className="fill-[#0F1729] dark:fill-[#F1F5F9] text-[11px] font-mono font-semibold"
            >
              {formatValue(item.value, data.unit)}
            </text>
            <text
              x={cx}
              y={pad.top + plotH + 18}
              textAnchor="middle"
              className="fill-[#334155] dark:fill-[#CBD5E1] text-[11px] font-medium"
            >
              {item.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function LineChart({ data }: { data: LineChartData }) {
  const W = 560;
  const H = 260;
  const pad = { top: 30, right: 26, bottom: 48, left: 52 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const vals = data.points.map((p) => p.value);
  const yMin = data.yMin ?? 0;
  const yMax = data.yMax ?? Math.max(...vals, yMin + 10);
  const range = Math.max(1, yMax - yMin);
  const step = data.yStep ?? Math.max(1, Math.round(range / 4));

  const ticks: number[] = [];
  for (let v = yMin; v <= yMax; v += step) ticks.push(v);

  const coords = data.points.map((p, idx) => {
    const x =
      data.points.length === 1
        ? pad.left + plotW / 2
        : pad.left + (idx / (data.points.length - 1)) * plotW;
    const y = pad.top + plotH - ((p.value - yMin) / range) * plotH;
    return { ...p, x, y };
  });

  const poly = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const area = `${coords[0].x},${pad.top + plotH} ${poly} ${coords[coords.length - 1].x},${pad.top + plotH}`;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-auto max-h-[290px] block"
      role="img"
      aria-label={data.title}
    >
      {ticks.map((t) => {
        const y = pad.top + plotH - ((t - yMin) / range) * plotH;
        return (
          <g key={t}>
            <line
              x1={pad.left}
              y1={y}
              x2={W - pad.right}
              y2={y}
              className="stroke-[#E2E6EC] dark:stroke-[#222E3F]"
              strokeDasharray={t === yMin ? undefined : '4 4'}
              strokeWidth={1}
            />
            <text
              x={pad.left - 8}
              y={y + 4}
              textAnchor="end"
              className="fill-[#64748B] dark:fill-[#94A3B8] text-[11px] font-mono"
            >
              {formatValue(t, data.unit === '%' ? '%' : '')}
            </text>
          </g>
        );
      })}

      {/* Area */}
      <polygon points={area} className="fill-[#0D7A5F]/10 dark:fill-[#10B981]/15" />

      {/* Axes */}
      <line
        x1={pad.left}
        y1={pad.top}
        x2={pad.left}
        y2={pad.top + plotH}
        className="stroke-[#94A3B8] dark:stroke-[#475569]"
        strokeWidth={1.2}
      />
      <line
        x1={pad.left}
        y1={pad.top + plotH}
        x2={W - pad.right}
        y2={pad.top + plotH}
        className="stroke-[#94A3B8] dark:stroke-[#475569]"
        strokeWidth={1.2}
      />

      {/* Line */}
      <polyline
        points={poly}
        fill="none"
        className="stroke-[#0D7A5F] dark:stroke-[#10B981]"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Points & labels */}
      {coords.map((c) => (
        <g key={c.label}>
          <circle
            cx={c.x}
            cy={c.y}
            r={c.highlight ? 6 : 4.5}
            className={
              c.highlight
                ? 'fill-[#D97706] stroke-white dark:stroke-[#131B26]'
                : 'fill-[#0D7A5F] dark:fill-[#10B981] stroke-white dark:stroke-[#131B26]'
            }
            strokeWidth={2}
          />
          <text
            x={c.x}
            y={c.y - 10}
            textAnchor="middle"
            className="fill-[#0F1729] dark:fill-[#F1F5F9] text-[11px] font-mono font-semibold"
          >
            {formatValue(c.value, data.unit)}
          </text>
          <text
            x={c.x}
            y={pad.top + plotH + 18}
            textAnchor="middle"
            className="fill-[#334155] dark:fill-[#CBD5E1] text-[11px] font-medium"
          >
            {c.label}
          </text>
        </g>
      ))}

      {data.xLabel && (
        <text
          x={pad.left + plotW / 2}
          y={H - 8}
          textAnchor="middle"
          className="fill-[#64748B] dark:fill-[#94A3B8] text-[11px]"
        >
          {data.xLabel}
        </text>
      )}
    </svg>
  );
}

function PieChart({ data }: { data: PieChartData }) {
  const total = data.slices.reduce((sum, s) => sum + s.value, 0) || 1;
  const cx = 100;
  const cy = 100;
  const r = 74;

  let cumulative = -Math.PI / 2;

  const paths = data.slices.map((slice, idx) => {
    const angle = (slice.value / total) * Math.PI * 2;
    const startAngle = cumulative;
    const endAngle = cumulative + angle;
    cumulative = endAngle;

    const x1 = cx + r * Math.cos(startAngle);
    const y1 = cy + r * Math.sin(startAngle);
    const x2 = cx + r * Math.cos(endAngle);
    const y2 = cy + r * Math.sin(endAngle);
    const largeArc = angle > Math.PI ? 1 : 0;

    const mid = startAngle + angle / 2;
    const lx = cx + r * 0.65 * Math.cos(mid);
    const ly = cy + r * 0.65 * Math.sin(mid);

    const d = `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
    const color = PIE_COLORS[idx % PIE_COLORS.length];
    return { d, color, slice, lx, ly, pct: Math.round((slice.value / total) * 100) };
  });

  return (
    <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
      <svg viewBox="0 0 200 200" className="w-48 h-48 shrink-0" role="img" aria-label={data.title}>
        {paths.map((p) => (
          <g key={p.slice.label}>
            <path d={p.d} fill={p.color} className="stroke-white dark:stroke-[#131B26]" strokeWidth={2} />
            {p.pct >= 9 && (
              <text
                x={p.lx}
                y={p.ly + 4}
                textAnchor="middle"
                className="fill-white text-[11px] font-mono font-bold"
              >
                {formatValue(p.slice.value, data.unit)}
              </text>
            )}
          </g>
        ))}
        <circle cx={cx} cy={cy} r={24} className="fill-white dark:fill-[#131B26]" />
        {data.totalLabel && (
          <text
            x={cx}
            y={cy + 4}
            textAnchor="middle"
            className="fill-[#0F1729] dark:fill-[#F1F5F9] text-[10px] font-mono font-bold"
          >
            {data.totalLabel}
          </text>
        )}
      </svg>

      <div className="grid grid-cols-1 gap-2 min-w-[180px] w-full sm:w-auto">
        {paths.map((p) => (
          <div
            key={p.slice.label}
            className="flex items-center justify-between gap-4 text-xs sm:text-sm"
          >
            <span className="flex items-center gap-2 text-[#334155] dark:text-[#CBD5E1]">
              <span
                className="w-3 h-3 rounded-xs shrink-0"
                style={{ backgroundColor: p.color }}
                aria-hidden="true"
              />
              <span>{p.slice.label}</span>
            </span>
            <span className="font-mono font-semibold text-[#0F1729] dark:text-[#F1F5F9] tabular-nums">
              {formatValue(p.slice.value, data.unit)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function FunctionPlot({ data }: { data: FunctionPlotData }) {
  const W = 540;
  const H = 290;
  const pad = { top: 24, right: 28, bottom: 32, left: 40 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const xRange = data.xMax - data.xMin;
  const yRange = data.yMax - data.yMin;
  const toX = (x: number) => pad.left + ((x - data.xMin) / xRange) * plotW;
  const toY = (y: number) => pad.top + plotH - ((y - data.yMin) / yRange) * plotH;

  const xStep = data.xStep ?? 1;
  const yStep = data.yStep ?? 1;

  const xTicks: number[] = [];
  for (let x = data.xMin; x <= data.xMax; x += xStep) xTicks.push(Number(x.toFixed(2)));
  const yTicks: number[] = [];
  for (let y = data.yMin; y <= data.yMax; y += yStep) yTicks.push(Number(y.toFixed(2)));

  const axisX = toY(0);
  const axisY = toX(0);

  const mainPath = data.curve
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${toX(x).toFixed(1)} ${toY(y).toFixed(1)}`)
    .join(' ');

  const secPath = data.secondaryCurve
    ? data.secondaryCurve
        .map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${toX(x).toFixed(1)} ${toY(y).toFixed(1)}`)
        .join(' ')
    : null;

  return (
    <div className="space-y-2">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto max-h-[300px] block"
        role="img"
        aria-label={data.title}
      >
        <defs>
          <clipPath id={`plot-clip-${data.xMin}-${data.yMin}-${data.curve.length}`}>
            <rect x={pad.left} y={pad.top} width={plotW} height={plotH} />
          </clipPath>
        </defs>

        {/* Grid */}
        {xTicks.map((x) => (
          <line
            key={`gx-${x}`}
            x1={toX(x)}
            y1={pad.top}
            x2={toX(x)}
            y2={pad.top + plotH}
            className="stroke-[#E2E6EC] dark:stroke-[#222E3F]"
            strokeWidth={1}
          />
        ))}
        {yTicks.map((y) => (
          <line
            key={`gy-${y}`}
            x1={pad.left}
            y1={toY(y)}
            x2={pad.left + plotW}
            y2={toY(y)}
            className="stroke-[#E2E6EC] dark:stroke-[#222E3F]"
            strokeWidth={1}
          />
        ))}

        {/* Axes */}
        <line
          x1={pad.left}
          y1={axisX}
          x2={pad.left + plotW + 6}
          y2={axisX}
          className="stroke-[#0F1729] dark:stroke-[#CBD5E1]"
          strokeWidth={1.6}
        />
        <line
          x1={axisY}
          y1={pad.top - 6}
          x2={axisY}
          y2={pad.top + plotH}
          className="stroke-[#0F1729] dark:stroke-[#CBD5E1]"
          strokeWidth={1.6}
        />
        <text
          x={pad.left + plotW + 12}
          y={axisX + 4}
          className="fill-[#0F1729] dark:fill-[#F1F5F9] text-[12px] font-mono font-bold"
        >
          x
        </text>
        <text
          x={axisY + 7}
          y={pad.top - 6}
          className="fill-[#0F1729] dark:fill-[#F1F5F9] text-[12px] font-mono font-bold"
        >
          y
        </text>

        {/* Tick labels */}
        {xTicks
          .filter((x) => x !== 0)
          .map((x) => (
            <text
              key={`tx-${x}`}
              x={toX(x)}
              y={Math.min(pad.top + plotH + 16, axisX + 15)}
              textAnchor="middle"
              className="fill-[#64748B] dark:fill-[#94A3B8] text-[10px] font-mono"
            >
              {x}
            </text>
          ))}
        {yTicks
          .filter((y) => y !== 0)
          .map((y) => (
            <text
              key={`ty-${y}`}
              x={Math.max(pad.left - 8, axisY - 8)}
              y={toY(y) + 3.5}
              textAnchor="end"
              className="fill-[#64748B] dark:fill-[#94A3B8] text-[10px] font-mono"
            >
              {y}
            </text>
          ))}

        {/* Curves */}
        <g clipPath={`url(#plot-clip-${data.xMin}-${data.yMin}-${data.curve.length})`}>
          {secPath && (
            <path
              d={secPath}
              fill="none"
              className="stroke-[#D97706] dark:stroke-[#FBBF24]"
              strokeWidth={2.2}
              strokeDasharray="6 4"
            />
          )}
          <path
            d={mainPath}
            fill="none"
            className="stroke-[#0D7A5F] dark:stroke-[#34D399]"
            strokeWidth={2.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        {/* Key Points */}
        {data.keyPoints?.map((pt) => {
          const px = toX(pt.x);
          const py = toY(pt.y);
          return (
            <g key={pt.label}>
              <circle
                cx={px}
                cy={py}
                r={5}
                className={
                  pt.hollow
                    ? 'fill-white dark:fill-[#131B26] stroke-[#C83232] dark:stroke-[#F87171]'
                    : 'fill-[#C83232] dark:fill-[#F87171] stroke-white dark:stroke-[#131B26]'
                }
                strokeWidth={2}
              />
              <text
                x={px + 8}
                y={py - 8}
                className="fill-[#0F1729] dark:fill-[#F1F5F9] text-[10.5px] font-mono font-bold"
              >
                {pt.label}
              </text>
            </g>
          );
        })}
      </svg>

      {(data.curveLabel || data.secondaryLabel) && (
        <div className="flex flex-wrap items-center gap-4 justify-center text-xs text-[#526071] dark:text-[#94A3B8]">
          {data.curveLabel && (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-0.5 bg-[#0D7A5F] dark:bg-[#34D399] inline-block" />
              <span>{data.curveLabel}</span>
            </span>
          )}
          {data.secondaryLabel && (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-0.5 border-t-2 border-dashed border-[#D97706] dark:border-[#FBBF24] inline-block" />
              <span>{data.secondaryLabel}</span>
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export function QuestionChart({ chart }: { chart: QuestionChartData }) {
  return (
    <figure className="rounded-2xl border border-[#E2E6EC] dark:border-[#222E3F] bg-[#F7F8FA] dark:bg-[#0C1118] p-4 sm:p-5 space-y-3">
      <div>
        <figcaption className="text-xs sm:text-sm font-semibold text-[#0F1729] dark:text-[#F1F5F9]">
          {chart.title}
        </figcaption>
        {chart.subtitle && (
          <p className="text-[11px] sm:text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
            {chart.subtitle}
          </p>
        )}
      </div>

      <div className="overflow-x-auto">
        {chart.type === 'bar' && <BarChart data={chart} />}
        {chart.type === 'line' && <LineChart data={chart} />}
        {chart.type === 'pie' && <PieChart data={chart} />}
        {chart.type === 'function' && <FunctionPlot data={chart} />}
      </div>
    </figure>
  );
}
