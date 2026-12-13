import React, { useMemo, useState } from 'react';
import * as d3 from 'd3';
import { PickupBooking } from '../types/iclean';
import { aggregateMonthlyWasteTrend } from '../utils/wasteLogic';

interface WasteTrendChartProps {
  bookings: PickupBooking[];
}

const CHART_WIDTH = 720;
const CHART_HEIGHT = 264;
const MARGIN = { top: 28, right: 24, bottom: 34, left: 48 };

export const WasteTrendChart: React.FC<WasteTrendChartProps> = ({ bookings }) => {
  const series = useMemo(() => aggregateMonthlyWasteTrend(bookings), [bookings]);
  const [activeIdx, setActiveIdx] = useState<number>(series.length - 1);

  const innerWidth = CHART_WIDTH - MARGIN.left - MARGIN.right;
  const innerHeight = CHART_HEIGHT - MARGIN.top - MARGIN.bottom;

  const {
    xScale,
    yScale,
    yTicks,
    collectedPath,
    recycledPath,
    recycledAreaPath,
  } = useMemo(() => {
    const x = d3
      .scalePoint<string>()
      .domain(series.map((d) => d.monthLabel))
      .range([0, innerWidth])
      .padding(0.25);

    const maxKg = d3.max(series, (d) => Math.max(d.collectedKg, d.recycledKg)) ?? 60;
    const yMax = Math.ceil((maxKg + 10) / 10) * 10;

    const y = d3.scaleLinear().domain([0, yMax]).nice().range([innerHeight, 0]);

    const collectedLine = d3
      .line<(typeof series)[number]>()
      .x((d) => x(d.monthLabel) ?? 0)
      .y((d) => y(d.collectedKg))
      .curve(d3.curveMonotoneX);

    const recycledLine = d3
      .line<(typeof series)[number]>()
      .x((d) => x(d.monthLabel) ?? 0)
      .y((d) => y(d.recycledKg))
      .curve(d3.curveMonotoneX);

    const recycledArea = d3
      .area<(typeof series)[number]>()
      .x((d) => x(d.monthLabel) ?? 0)
      .y0(innerHeight)
      .y1((d) => y(d.recycledKg))
      .curve(d3.curveMonotoneX);

    return {
      xScale: x,
      yScale: y,
      yTicks: y.ticks(4),
      collectedPath: collectedLine(series) ?? '',
      recycledPath: recycledLine(series) ?? '',
      recycledAreaPath: recycledArea(series) ?? '',
    };
  }, [series, innerWidth, innerHeight]);

  const activePoint = series[Math.min(activeIdx, series.length - 1)] ?? series[series.length - 1];
  const activeX = xScale(activePoint.monthLabel) ?? 0;

  return (
    <section
      aria-labelledby="waste-trend-heading"
      data-testid="d3-waste-trend-chart"
      className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#22342B] dark:bg-[#131E19]"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-[#22342B]">
        <div>
          <h2
            id="waste-trend-heading"
            className="text-lg font-bold text-slate-900 dark:text-white"
          >
            Monthly Waste Collected vs. Recycled Trend
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            6-month household impact trajectory (kg) · Hover or tap any month to inspect
          </p>
        </div>

        {/* Clean Unboxed Legend & Selected Month Telemetry */}
        <div className="flex flex-wrap items-center gap-5 text-xs">
          <div className="flex items-center gap-2">
            <span className="inline-block h-0.5 w-4 bg-slate-500 dark:bg-slate-400" />
            <span className="font-medium text-slate-700 dark:text-slate-300">
              Collected (kg)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block h-0.5 w-4 bg-[#0F7A4D] dark:bg-emerald-400" />
            <span className="font-medium text-[#0F7A4D] dark:text-emerald-400">
              Recycled (kg)
            </span>
          </div>
        </div>
      </div>

      {/* Interactive Selected-Month Readout */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F6F8F6] px-4 py-2.5 text-xs dark:bg-[#0F1A15]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-slate-900 dark:text-white">
            {activePoint.monthLabel} 2026
          </span>
          <span aria-hidden="true" className="text-slate-400">
            ·
          </span>
          <span className="font-mono-tabular text-slate-700 dark:text-slate-300">
            Collected: <strong>{activePoint.collectedKg} kg</strong>
          </span>
          <span aria-hidden="true" className="text-slate-400">
            ·
          </span>
          <span className="font-mono-tabular text-[#0F7A4D] dark:text-emerald-400">
            Recycled: <strong>{activePoint.recycledKg} kg</strong>
          </span>
        </div>
        <span className="font-mono-tabular font-semibold text-[#C2651A] dark:text-amber-400">
          {activePoint.recoveryRatePct}% diversion rate
        </span>
      </div>

      {/* Responsive D3 SVG Canvas */}
      <div className="mt-4 w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          className="h-auto w-full select-none"
          role="img"
          aria-label="Line chart comparing monthly waste collected in kilograms versus waste recycled in kilograms"
        >
          <defs>
            <linearGradient id="iclean-recycled-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0F7A4D" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#0F7A4D" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          <g transform={`translate(${MARGIN.left},${MARGIN.top})`}>
            {/* Horizontal grid lines & Y-axis labels */}
            {yTicks.map((tick) => {
              const yPos = yScale(tick);
              return (
                <g key={tick} transform={`translate(0,${yPos})`}>
                  <line
                    x1={0}
                    x2={innerWidth}
                    y1={0}
                    y2={0}
                    className="stroke-slate-200 dark:stroke-[#22342B]"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={-10}
                    y={4}
                    textAnchor="end"
                    className="fill-slate-500 dark:fill-slate-400 text-[11px] font-mono-tabular"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {/* Y-axis unit label */}
            <text
              x={-10}
              y={-13}
              textAnchor="end"
              className="fill-slate-400 dark:fill-slate-500 text-[10px] font-semibold"
            >
              kg
            </text>

            {/* Active month vertical guide */}
            <line
              x1={activeX}
              x2={activeX}
              y1={0}
              y2={innerHeight}
              className="stroke-[#0F7A4D]/35 dark:stroke-emerald-400/35"
              strokeWidth={1.5}
              strokeDasharray="4 3"
            />

            {/* Recycled area under curve */}
            <path d={recycledAreaPath} fill="url(#iclean-recycled-fill)" />

            {/* Collected trend line */}
            <path
              d={collectedPath}
              fill="none"
              className="stroke-slate-500 dark:stroke-slate-400"
              strokeWidth={2.25}
              strokeDasharray="5 4"
            />

            {/* Recycled trend line */}
            <path
              d={recycledPath}
              fill="none"
              className="stroke-[#0F7A4D] dark:stroke-emerald-400"
              strokeWidth={2.75}
            />

            {/* Data points & X-axis labels */}
            {series.map((d, idx) => {
              const cx = xScale(d.monthLabel) ?? 0;
              const cyCollected = yScale(d.collectedKg);
              const cyRecycled = yScale(d.recycledKg);
              const isSelected = idx === activeIdx;

              return (
                <g key={d.monthKey}>
                  {/* X-axis label */}
                  <text
                    x={cx}
                    y={innerHeight + 22}
                    textAnchor="middle"
                    className={`text-[11px] ${
                      isSelected
                        ? 'fill-slate-900 dark:fill-white font-semibold'
                        : 'fill-slate-500 dark:fill-slate-400'
                    }`}
                  >
                    {d.monthLabel}
                  </text>

                  {/* Collected point */}
                  <circle
                    cx={cx}
                    cy={cyCollected}
                    r={isSelected ? 5.5 : 3.5}
                    className="fill-white stroke-slate-500 dark:fill-[#131E19] dark:stroke-slate-400"
                    strokeWidth={2}
                  />

                  {/* Recycled point */}
                  <circle
                    cx={cx}
                    cy={cyRecycled}
                    r={isSelected ? 6 : 4}
                    className="fill-[#0F7A4D] stroke-white dark:fill-emerald-400 dark:stroke-[#131E19]"
                    strokeWidth={2}
                  />

                  {/* Accessible invisible hover/click column target */}
                  <rect
                    x={cx - innerWidth / series.length / 2}
                    y={0}
                    width={innerWidth / series.length}
                    height={innerHeight + 28}
                    fill="transparent"
                    className="cursor-pointer outline-none focus:outline-none"
                    role="button"
                    tabIndex={0}
                    aria-label={`Inspect ${d.monthLabel} 2026: ${d.collectedKg} kg collected, ${d.recycledKg} kg recycled`}
                    onMouseEnter={() => setActiveIdx(idx)}
                    onFocus={() => setActiveIdx(idx)}
                    onClick={() => setActiveIdx(idx)}
                  />
                </g>
              );
            })}
          </g>
        </svg>
      </div>
    </section>
  );
};
