import React, { useEffect, useRef, useState } from 'react';
import type { FollowerDay } from '../types';
import { daysBetween, formatDay } from '../lib/dates';

interface TrendChartProps {
  points: FollowerDay[];
  /** Ne sayıldığı, örneğin "takipçi" */
  unit: string;
}

const HEIGHT = 230;
const TOP = 26;
const BOTTOM = 28;
const LEFT = 56;

const number = (value: number): string => value.toLocaleString('tr-TR');
const shortDay = (day: string): string => formatDay(day).replace(/ \d{4}$/, '');

/** Yuvarlak sayılara oturan 3-5 basamak */
const niceTicks = (min: number, max: number): number[] => {
  const span = Math.max(max - min, 4);
  const rough = span / 3;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, [1, 2, 5, 10].map((n) => n * power).find((n) => n >= rough) ?? rough);
  const start = Math.floor(min / step) * step;
  const ticks = [start];
  while (ticks[ticks.length - 1] < max || ticks.length < 3) ticks.push(ticks[ticks.length - 1] + step);
  return ticks;
};

export const TrendChart: React.FC<TrendChartProps> = ({ points, unit }) => {
  const frame = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);

  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const first = points[0];
  const last = points[points.length - 1];
  const counts = points.map((point) => point.count);
  const ticks = niceTicks(Math.min(...counts), Math.max(...counts));
  const [low, high] = [ticks[0], ticks[ticks.length - 1]];
  const length = Math.max(daysBetween(first.id, last.id), 1);
  const right = width - 14;
  const x = (day: string) => LEFT + (daysBetween(first.id, day) / length) * (right - LEFT);
  const y = (count: number) => TOP + (1 - (count - low) / (high - low)) * (HEIGHT - TOP - BOTTOM);
  const line = points.map((point, i) => `${i ? 'L' : 'M'}${x(point.id).toFixed(1)} ${y(point.count).toFixed(1)}`).join('');

  // İlk, orta ve son gün yazılır; dar ya da kısa grafikte orta gün atlanır.
  const middle = points[Math.floor(points.length / 2)];
  const labels = width > 420 && points.length > 4 && x(middle.id) - LEFT > 130 && right - x(middle.id) > 130
    ? [first, middle, last]
    : [first, last];

  const index = picked === null ? null : Math.min(picked, points.length - 1);
  const active = index === null ? null : points[index];

  const pickNearest = (e: React.PointerEvent<SVGSVGElement>) => {
    const at = e.clientX - e.currentTarget.getBoundingClientRect().left;
    let best = 0;
    points.forEach((point, i) => {
      if (Math.abs(x(point.id) - at) < Math.abs(x(points[best].id) - at)) best = i;
    });
    setPicked(best);
  };

  const pickByKey = (e: React.KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    setPicked((now) => Math.max(0, Math.min(points.length - 1, (now ?? points.length - 1) + step)));
  };

  return (
    <div className="chart" ref={frame}>
      {width > 0 && (
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          tabIndex={0}
          aria-label={`${formatDay(first.id)} günü ${number(first.count)}, ${formatDay(last.id)} günü ${number(last.count)} ${unit}`}
          onPointerMove={pickNearest}
          onPointerDown={pickNearest}
          onPointerLeave={() => setPicked(null)}
          onKeyDown={pickByKey}
          onBlur={() => setPicked(null)}
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line className="chart-grid" x1={LEFT} x2={right} y1={y(tick)} y2={y(tick)} />
              <text x={LEFT - 10} y={y(tick) + 4} textAnchor="end">{number(tick)}</text>
            </g>
          ))}
          {labels.map((point, i) => (
            <text
              key={point.id}
              x={x(point.id)}
              y={HEIGHT - 6}
              textAnchor={i === 0 ? 'start' : i === labels.length - 1 ? 'end' : 'middle'}
            >
              {shortDay(point.id)}
            </text>
          ))}
          <path className="chart-line" d={line} />
          {active ? (
            <>
              <line className="chart-cross" x1={x(active.id)} x2={x(active.id)} y1={TOP} y2={HEIGHT - BOTTOM} />
              <circle className="chart-dot" cx={x(active.id)} cy={y(active.count)} r={5} />
            </>
          ) : (
            <>
              <circle className="chart-dot" cx={x(last.id)} cy={y(last.count)} r={5} />
              <text className="chart-value" x={right + 5} y={y(last.count) - 12} textAnchor="end">
                {number(last.count)}
              </text>
            </>
          )}
        </svg>
      )}
      {active && (
        <div
          className="chart-tip"
          role="status"
          style={{ left: Math.max(70, Math.min(width - 70, x(active.id))) }}
        >
          <strong>{number(active.count)}</strong> {unit}
          <br />
          {formatDay(active.id)}
        </div>
      )}
    </div>
  );
};
