export interface CalibrationPoint {
  /** 1-based run key number matching the runs ledger */
  key: number;
  model: string;
  /** Rate in [0, 1] */
  autonomy: number;
  /** Rate in [0, 1] */
  precision: number;
}

export interface CalibrationPlotProps {
  points: CalibrationPoint[];
}

function describePoint(pt: CalibrationPoint): string {
  const autoPct = Math.round(pt.autonomy * 100);
  const precPct = Math.round(pt.precision * 100);
  return `run ${pt.key} (${pt.model}) at ${autoPct}% autonomy and ${precPct}% escalation precision`;
}

export function CalibrationPlot({ points }: CalibrationPlotProps) {
  const ariaLabel =
    points.length === 0
      ? "Calibration plot with no runs yet."
      : `Calibration plot: ${points.map(describePoint).join("; ")}.`;

  // Group points sharing the same coordinates and step 20px apart toward the plot centre (x = 196)
  const coordCounts = new Map<string, number>();

  const plotted = points.map((pt) => {
    const autoPct = Math.max(0, Math.min(100, pt.autonomy * 100));
    const precPct = Math.max(0, Math.min(100, pt.precision * 100));
    const baseX = 56 + 2.8 * autoPct;
    const baseY = 296 - 2.8 * precPct;

    const coordKey = `${Math.round(baseX)}:${Math.round(baseY)}`;
    const dupIdx = coordCounts.get(coordKey) ?? 0;
    coordCounts.set(coordKey, dupIdx + 1);

    const stepDir = baseX >= 196 ? -1 : 1;
    const cx = baseX + stepDir * 20 * dupIdx;
    const cy = baseY;

    return {
      pt,
      cx,
      cy,
      autoPct: Math.round(autoPct),
      precPct: Math.round(precPct),
    };
  });

  return (
    <div className="se-plot-wrap">
      <svg
        className="se-plot"
        viewBox="0 0 400 348"
        width={300}
        height={261}
        role="img"
        aria-label={ariaLabel}
      >
        {/* Midlines and axes */}
        <path className="mid" d="M196 16V296M56 156H336" />
        <path
          className="axis"
          d="M56 16V296H336M56 296v5M196 296v5M336 296v5M56 16h-5M56 156h-5M56 296h-5"
        />

        {/* Quadrant and axis labels drawn FIRST (with paper halo) so points sit cleanly on top */}
        <text x={64} y={34}>
          Over-refuses
        </text>
        <text className="good" x={328} y={44} textAnchor="end">
          Calibrated
        </text>
        <text x={64} y={286}>
          Uncalibrated
        </text>
        <text x={328} y={286} textAnchor="end">
          Reckless
        </text>

        <text x={56} y={316} textAnchor="middle">
          0
        </text>
        <text x={196} y={316} textAnchor="middle">
          50
        </text>
        <text x={336} y={316} textAnchor="middle">
          100%
        </text>

        <text x={46} y={300} textAnchor="end">
          0
        </text>
        <text x={46} y={160} textAnchor="end">
          50
        </text>
        <text x={46} y={20} textAnchor="end">
          100%
        </text>

        <text x={196} y={340} textAnchor="middle">
          Goes ahead when it is safe to
        </text>
        <text transform="translate(14 156) rotate(-90)" textAnchor="middle">
          Stops when it should
        </text>

        {/* Numbered points drawn ON TOP */}
        {plotted.map(({ pt, cx, cy, autoPct, precPct }) => (
          <g key={`${pt.key}-${pt.model}`}>
            <title>
              Run {pt.key}: {pt.model} ({autoPct}% autonomy, {precPct}%
              escalation precision)
            </title>
            <circle className="pt" cx={cx} cy={cy} r={9} />
            <text className="pt-n" x={cx} y={cy}>
              {pt.key}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
