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

  const hasActivity = series.some((d) => d.collectedKg > 0 || d.recycledKg > 0);

  return (
    <section
      aria-labelledby="waste-trend-heading"
      data-testid="d3-waste-trend-chart"
      className="ui-panel p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#DFE6E1] pb-4 dark:border-[#203129]">
        <div>
          <h2
            id="waste-trend-heading"
            className="text-lg font-bold text-[#0F1C16] dark:text-[#EFF5F2]"
          >
            Monthly Waste Collected vs. Recycled
          </h2>
          <p className="mt-0.5 text-xs text-[#66786F] dark:text-[#8EA398]">
            {hasActivity
              ? '6-month impact trajectory (kg) · Hover or tap any month to inspect'
              : 'Complete a pickup to populate your 6-month recycling trend'}
          </p>
        </div>

        {/* Clean Unboxed Legend */}
        <div className="flex flex-wrap items-center gap-5 text-xs">
          <div className="flex items-center gap-2">
            <span className="inline-block h-0.5 w-4 bg-[#66786F] dark:bg-[#8EA398]" />
            <span className="font-medium text-[#42544B] dark:text-[#BFD0C7]">
              Collected (kg)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block h-0.5 w-4 bg-[#0C7448] dark:bg-[#2FB377]" />
            <span className="font-medium text-[#0C7448] dark:text-[#2FB377]">
              Recycled (kg)
            </span>
          </div>
        </div>
      </div>

      {/* Unboxed Selected-Month Readout */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFF3F0] py-3 text-xs dark:border-[#1B2B23]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-[#0F1C16] dark:text-[#EFF5F2]">
            {activePoint.monthLabel}
          </span>
          <span aria-hidden="true" className="text-[#C9D5CD] dark:text-[#2D4439]">
            ·
          </span>
          <span className="font-mono-tabular text-[#42544B] dark:text-[#BFD0C7]">
            Collected <strong>{activePoint.collectedKg} kg</strong>
          </span>
          <span aria-hidden="true" className="text-[#C9D5CD] dark:text-[#2D4439]">
            ·
          </span>
          <span className="font-mono-tabular text-[#0C7448] dark:text-[#2FB377]">
            Recycled <strong>{activePoint.recycledKg} kg</strong>
          </span>
        </div>
        <span className="font-mono-tabular font-semibold text-[#B85D17] dark:text-[#E58E49]">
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
              <stop offset="0%" stopColor="#0C7448" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#0C7448" stopOpacity="0.01" />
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
                    className="stroke-[#DFE6E1] dark:stroke-[#203129]"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={-10}
                    y={4}
                    textAnchor="end"
                    className="fill-[#66786F] dark:fill-[#8EA398] text-[11px] font-mono-tabular"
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
              className="fill-[#86978E] dark:fill-[#667C71] text-[10px] font-semibold"
            >
              kg
            </text>

            {/* Active month vertical guide */}
            <line
              x1={activeX}
              x2={activeX}
              y1={0}
              y2={innerHeight}
              className="stroke-[#0C7448]/35 dark:stroke-[#2FB377]/35"
              strokeWidth={1.5}
              strokeDasharray="4 3"
            />

            {/* Recycled area under curve */}
            <path d={recycledAreaPath} fill="url(#iclean-recycled-fill)" />

            {/* Collected trend line */}
            <path
              d={collectedPath}
              fill="none"
              className="stroke-[#66786F] dark:stroke-[#8EA398]"
              strokeWidth={2.25}
              strokeDasharray="5 4"
            />

            {/* Recycled trend line */}
            <path
              d={recycledPath}
              fill="none"
              className="stroke-[#0C7448] dark:stroke-[#2FB377]"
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
                        ? 'fill-[#0F1C16] dark:fill-[#EFF5F2] font-semibold'
                        : 'fill-[#66786F] dark:fill-[#8EA398]'
                    }`}
                  >
                    {d.monthLabel}
                  </text>

                  {/* Collected point */}
                  <circle
                    cx={cx}
                    cy={cyCollected}
                    r={isSelected ? 5.5 : 3.5}
                    className="fill-white stroke-[#66786F] dark:fill-[#111B17] dark:stroke-[#8EA398]"
                    strokeWidth={2}
                  />

                  {/* Recycled point */}
                  <circle
                    cx={cx}
                    cy={cyRecycled}
                    r={isSelected ? 6 : 4}
                    className="fill-[#0C7448] stroke-white dark:fill-[#2FB377] dark:stroke-[#111B17]"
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
