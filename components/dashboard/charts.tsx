"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject
} from "react";
import type { LinePoint, Tranche, Vote } from "./dashboard-data";

type CountUpProps = {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  duration?: number;
  className?: string;
};

function formatNumber(value: number, decimals: number) {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

export function useInView<T extends Element>(ref: RefObject<T | null>, threshold = 0.3) {
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const rect = node.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92) {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold, rootMargin: "0px 0px -8% 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, threshold]);

  return inView;
}

export function CountUp({
  value,
  prefix = "",
  suffix = "",
  decimals = 0,
  duration = 1400,
  className = ""
}: CountUpProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, 0.35);
  const [display, setDisplay] = useState(0);
  const started = useRef(false);
  const previous = useRef(0);

  useEffect(() => {
    if (!inView) return;
    const reduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      started.current = true;
      previous.current = value;
      setDisplay(value);
      return;
    }
    const from = started.current ? previous.current : 0;
    const to = value;
    if (from === to && started.current) {
      setDisplay(to);
      return;
    }
    started.current = true;
    const start = performance.now();
    let frame = 0;

    function tick(now: number) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 4);
      setDisplay(from + (to - from) * eased);
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        previous.current = to;
      }
    }

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [duration, inView, value]);

  const finalText = `${prefix}${formatNumber(value, decimals)}${suffix}`;

  return (
    <span ref={ref} className={className} aria-label={finalText}>
      <span aria-hidden="true">
        {prefix}
        {formatNumber(display, decimals)}
        {suffix}
      </span>
    </span>
  );
}

type Point = [number, number];

export function catmullRom(points: Point[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M${points[0][0]} ${points[0][1]}`;
  let path = `M${points[0][0]} ${points[0][1]}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const controlA = points[index - 1] ?? points[index];
    const current = points[index];
    const next = points[index + 1];
    const controlB = points[index + 2] ?? next;
    path +=
      `C${current[0] + (next[0] - controlA[0]) / 6} ` +
      `${current[1] + (next[1] - controlA[1]) / 6} ` +
      `${next[0] - (controlB[0] - current[0]) / 6} ` +
      `${next[1] - (controlB[1] - current[1]) / 6} ` +
      `${next[0]} ${next[1]}`;
  }
  return path;
}

export function Sparkline({
  values,
  color = "var(--terra)",
  width = 140,
  height = 36,
  className = ""
}: {
  values: number[];
  color?: string;
  width?: number;
  height?: number;
  className?: string;
}) {
  const points = useMemo<Point[]>(() => {
    const min = Math.min(...values);
    const max = Math.max(...values);
    return values.map((value, index) => [
      (index * width) / Math.max(1, values.length - 1),
      height - 3 - ((value - min) / (max - min || 1)) * (height - 6)
    ]);
  }, [height, values, width]);

  return (
    <svg
      className={`da-spark ${className}`.trim()}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        className="da-spark-line"
        pathLength={1}
        d={catmullRom(points)}
        vectorEffect="non-scaling-stroke"
        style={{ stroke: color }}
      />
    </svg>
  );
}

type LineChartProps = {
  series: LinePoint[];
  labels: string[];
  format: (value: number) => string;
  axisFormat?: (value: number) => string;
  zero?: boolean;
  height?: number;
  title: string;
  className?: string;
};

function niceStep(value: number) {
  if (!Number.isFinite(value) || value <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(value));
  const unit = value / power;
  const nice = unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 5 ? 5 : 10;
  return nice * power;
}

export function LineChart({
  series,
  labels,
  format,
  axisFormat,
  zero = false,
  height = 250,
  title,
  className = ""
}: LineChartProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [measured, setMeasured] = useState<number | null>(null);
  const width = Math.max(300, measured ?? 640);
  const left = 46;
  const right = 12;
  const top = 16;
  const bottom = 28;
  const gradientId = useId().replace(/:/g, "");
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const node = wrapRef.current;
    if (!node) return;
    const measure = () => {
      const next = Math.round(node.clientWidth);
      if (next > 0) setMeasured(next);
    };
    measure();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const allValues = useMemo(() => series.flatMap((item) => item.values), [series]);
  const domain = useMemo(() => {
    const dataMin = Math.min(...allValues);
    const dataMax = Math.max(...allValues);
    const span = Math.max(1, dataMax - dataMin);
    const padding = span * 0.06;
    const step = niceStep((span + padding * 2) / 4);
    const min = zero ? 0 : Math.floor((dataMin - padding) / step) * step;
    const max = zero
      ? Math.max(step * 4, Math.ceil((dataMax + padding) / step) * step)
      : Math.ceil((dataMax + padding) / step) * step;
    return { min, max, step };
  }, [allValues, zero]);

  const count = series[0]?.values.length ?? 0;
  const x = (index: number) => left + (index * (width - left - right)) / Math.max(1, count - 1);
  const y = (value: number) =>
    top + (1 - (value - domain.min) / (domain.max - domain.min)) * (height - top - bottom);

  const grid = useMemo(() => {
    const steps = Math.max(2, Math.round((domain.max - domain.min) / domain.step));
    return Array.from({ length: steps + 1 }, (_, index) => {
      const value = domain.min + domain.step * index;
      return { value, y: y(value) };
    });
  }, [domain.max, domain.min, domain.step, height, width]);

  const xLabels = useMemo(() => {
    const desired = Math.min(count, 6, Math.max(3, Math.floor((width - left - right) / 92)));
    if (desired <= 1) return [0];
    const items = Array.from({ length: desired }, (_, index) =>
      Math.round((index * (count - 1)) / (desired - 1))
    );
    return Array.from(new Set(items));
  }, [count, left, right, width]);
  const formatAxis = axisFormat ?? format;

  function onMove(event: ReactPointerEvent<SVGRectElement>) {
    const svg = event.currentTarget.ownerSVGElement;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const cursor = ((event.clientX - rect.left) / rect.width) * width;
    const raw = ((cursor - left) / (width - left - right)) * (count - 1);
    setHover(Math.max(0, Math.min(count - 1, Math.round(raw))));
  }

  function onKeyDown(event: ReactKeyboardEvent<SVGSVGElement>) {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      setHover((current) => {
        const base = current ?? count - 1;
        const next = event.key === "ArrowRight" ? base + 1 : base - 1;
        return Math.max(0, Math.min(count - 1, next));
      });
    }
    if (event.key === "Home") {
      event.preventDefault();
      setHover(0);
    }
    if (event.key === "End") {
      event.preventDefault();
      setHover(count - 1);
    }
    if (event.key === "Escape") setHover(null);
  }

  if (!count) return null;

  const hoverX = hover === null ? 0 : x(hover);
  const hoverTop = hover === null ? 0 : y(series[0].values[hover]);
  const tipLeft = Math.min(86, Math.max(14, (hoverX / width) * 100));
  const tipTop = Math.min(height - 22, Math.max(22, hoverTop));
  const tipClass =
    hover === null
      ? ""
      : tipLeft < 24
        ? " is-left"
        : tipLeft > 76
          ? " is-right"
          : "";
  const tipBelow = hover !== null && tipTop < 70;

  return (
    <div ref={wrapRef} className={`da-chart ${className}`.trim()} style={chartStyle(height)}>
      <p className="sr-only">
        {title}.{" "}
        {series
          .map((item) => `${item.name || "Series"} starts at ${format(item.values[0])} and ends at ${format(item.values[count - 1])}.`)
          .join(" ")}{" "}
        Use the left and right arrow keys to inspect each point.
      </p>
      <svg
        className="da-chart-svg"
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        tabIndex={0}
        aria-label={`${title} chart. Use the left and right arrow keys to inspect each point.`}
        onPointerLeave={() => setHover(null)}
        onBlur={() => setHover(null)}
        onFocus={() => setHover((current) => current ?? count - 1)}
        onKeyDown={onKeyDown}
      >
        <defs>
          {series.map((item, index) =>
            item.area ? (
              <linearGradient key={item.name} id={`${gradientId}-${index}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={item.color} stopOpacity="0.34" />
                <stop offset="0.64" stopColor={item.color} stopOpacity="0.08" />
                <stop offset="1" stopColor={item.color} stopOpacity="0" />
              </linearGradient>
            ) : null
          )}
        </defs>
        {grid.map((line) => (
          <g key={line.value}>
            <line
              className="da-grid-line"
              x1={left}
              x2={width - right}
              y1={line.y}
              y2={line.y}
              vectorEffect="non-scaling-stroke"
            />
            <text className="da-axis" x={left - 9} y={line.y + 3} textAnchor="end">
              {formatAxis(line.value)}
            </text>
          </g>
        ))}
        {xLabels.map((index) => (
          <text
            key={`x-${index}`}
            className="da-axis"
            x={x(index)}
            y={height - 7}
            textAnchor="middle"
          >
            {labels[index]}
          </text>
        ))}
        {series.map((item, index) => {
          const points = item.values.map((value, pointIndex) => [x(pointIndex), y(value)] as Point);
          const line = catmullRom(points);
          const last = points[points.length - 1];
          return (
            <g key={item.name}>
              {item.area && (
                <path
                  className="da-area"
                  d={`${line}L${x(count - 1)} ${height - bottom}L${left} ${height - bottom}Z`}
                  fill={`url(#${gradientId}-${index})`}
                />
              )}
              <path
                className="da-line"
                pathLength={1}
                d={line}
                vectorEffect="non-scaling-stroke"
                style={{ stroke: item.color, animationDelay: `${0.2 + index * 0.12}s` }}
              />
              {last && (
                <circle
                  className="da-end-dot"
                  cx={last[0]}
                  cy={last[1]}
                  r="3.4"
                  vectorEffect="non-scaling-stroke"
                  style={{ fill: item.color }}
                />
              )}
            </g>
          );
        })}
        {hover !== null && (
          <>
            <line
              className="da-crosshair"
              x1={hoverX}
              x2={hoverX}
              y1={top}
              y2={height - bottom}
              vectorEffect="non-scaling-stroke"
            />
            {series.map((item) => (
              <circle
                key={`dot-${item.name}`}
                className="da-dot"
                cx={hoverX}
                cy={y(item.values[hover])}
                r="4.5"
                vectorEffect="non-scaling-stroke"
                style={{ stroke: item.color }}
              />
            ))}
          </>
        )}
        <rect
          className="da-hit"
          x={left}
          y="0"
          width={width - left - right}
          height={height}
          onPointerMove={onMove}
        />
      </svg>
      {hover !== null && (
        <div
          className={`da-chart-tip${tipClass}${tipBelow ? " is-below" : ""}`}
          style={{
            left: `${tipLeft}%`,
            top: `${tipTop}px`
          }}
        >
          <b>{labels[hover]}</b>
          {series.map((item) => (
            <span key={item.name}>
              <i style={{ background: item.color }} />
              {item.name ? `${item.name} ${format(item.values[hover])}` : format(item.values[hover])}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

type DonutItem = {
  name: string;
  value: number;
  color: string;
};

export function Donut({
  items,
  centerValue,
  centerLabel,
  caption
}: {
  items: DonutItem[];
  centerValue: string;
  centerLabel: string;
  caption?: string;
}) {
  const [active, setActive] = useState<number | null>(null);
  const total = Math.max(1, items.reduce((sum, item) => sum + item.value, 0));
  let offset = 0;
  const activeItem = active === null ? null : items[active];
  const activePct = activeItem ? Math.round((activeItem.value / total) * 100) : null;

  return (
    <div className="da-donut-block">
      <div className="da-donut-wrap">
        <svg className="da-donut" viewBox="0 0 100 100" role="img" aria-label={`${centerLabel} allocation`}>
          <g transform="rotate(-90 50 50)">
            {items.map((item, index) => {
              const pct = (item.value / total) * 100;
              const dash = Math.max(0.5, pct - 1.2);
              const segment = (
                <circle
                  key={item.name}
                  className="da-donut-seg"
                  cx="50"
                  cy="50"
                  r="38"
                  pathLength={100}
                  stroke={item.color}
                  strokeDasharray={`${dash} 100`}
                  strokeDashoffset={-offset}
                  style={{
                    animationDelay: `${index * 0.12}s`,
                    opacity: active === null || active === index ? 1 : 0.28,
                    transition: "opacity .3s var(--out)"
                  }}
                />
              );
              offset += pct;
              return segment;
            })}
          </g>
        </svg>
        <div className="da-donut-center" aria-live="polite">
          <b className="serif">{activePct !== null ? `${activePct}%` : centerValue}</b>
          <span>{activeItem ? activeItem.name : centerLabel}</span>
          {caption && !activeItem && <em>{caption}</em>}
        </div>
      </div>
      <ul className="da-legend">
        {items.map((item, index) => {
          const pct = Math.round((item.value / total) * 100);
          return (
            <li
              key={item.name}
              tabIndex={0}
              onPointerEnter={() => setActive(index)}
              onPointerLeave={() => setActive(null)}
              onFocus={() => setActive(index)}
              onBlur={() => setActive(null)}
            >
              <i style={{ background: item.color }} />
              <span>{item.name}</span>
              <em>{pct}%</em>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function ProgressRing({ value, caption }: { value: number; caption: string }) {
  const safe = Math.max(0, Math.min(100, value));
  return (
    <div className="da-ring-wrap">
      <svg className="da-ring" viewBox="0 0 100 100" role="img" aria-label={`${caption} ${safe} out of 100`}>
        <circle className="da-ring-track" cx="50" cy="50" r="40" />
        <circle
          className="da-ring-fill"
          cx="50"
          cy="50"
          r="40"
          pathLength={100}
          strokeDasharray={`${safe} 100`}
          transform="rotate(-90 50 50)"
        />
      </svg>
      <div className="da-ring-center">
        <b className="serif">
          <CountUp value={safe} />
        </b>
        <span>{caption}</span>
      </div>
    </div>
  );
}

export function TrancheBars({ items }: { items: Tranche[] }) {
  return (
    <>
      <div className="da-cols">
        {items.map((item, index) => (
          <div className="da-col" key={item.roman}>
            <div
              className={`da-tranche${item.fill === 0 ? " is-locked" : ""}`}
              style={{ height: `${Math.max(20, item.pct * 5.2)}px` }}
              title={`Tranche ${item.roman}, ${item.pct}%, ${item.state}`}
              role="img"
              aria-label={`Tranche ${item.roman}, ${item.pct} percent, ${item.state}`}
            >
              <i
                style={{
                  transform: `scaleY(${item.fill})`,
                  animationDelay: `${0.3 + index * 0.14}s`
                }}
              />
            </div>
            <div className="da-col-label">
              <b>{item.roman}</b>
              <em className={item.fill < 1 ? "muted" : ""}>{item.state}</em>
            </div>
          </div>
        ))}
      </div>
      <p className="da-cols-note">Bar height is share of the raise. Fill is release progress.</p>
    </>
  );
}

export function VoteBar({
  value,
  quorum = 50,
  label
}: {
  value: number;
  quorum?: number;
  label: string;
}) {
  const safe = Math.max(0, Math.min(100, value));
  const quorumSafe = Math.max(0, Math.min(100, quorum));
  return (
    <div
      className="da-vote-bar"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={safe}
      aria-valuetext={`${safe} percent approval, quorum ${quorumSafe} percent`}
      aria-label={label}
    >
      <i style={{ width: `${safe}%` }} />
      <b className="da-quorum" style={{ left: `${quorumSafe}%` }} title={`Quorum ${quorumSafe}%`} />
    </div>
  );
}

export function VoteActions({
  choice,
  onVote
}: {
  choice: "approve" | "hold" | null;
  onVote: (choice: "approve" | "hold") => void;
}) {
  return (
    <div className="da-vote-actions">
      <button
        type="button"
        className={`btn da-btn-small${choice === "approve" ? " da-btn-done" : ""}`}
        onClick={() => onVote("approve")}
        disabled={choice !== null}
        aria-pressed={choice === "approve"}
      >
        {choice === "approve" ? "Approved" : "Approve"}
      </button>
      <button
        type="button"
        className={`btn da-btn-pearl da-btn-small${choice === "hold" ? " da-btn-done" : ""}`}
        onClick={() => onVote("hold")}
        disabled={choice !== null}
        aria-pressed={choice === "hold"}
      >
        {choice === "hold" ? "Held" : "Hold"}
      </button>
    </div>
  );
}

export function votePercent(vote: Vote, choice: "approve" | "hold" | null) {
  if (choice === "approve") return Math.min(100, vote.pct + 3);
  if (choice === "hold") return Math.max(0, vote.pct - 2);
  return vote.pct;
}

export function chartStyle(height: number): CSSProperties {
  return { ["--chart-height" as string]: `${height}px` } as CSSProperties;
}
