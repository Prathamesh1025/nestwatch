import { useState } from "react";

export function MonthlyTrendChart({ data = [], role = "parent" }) {
  const [hovered, setHovered] = useState(null);
  const metricLabel = role === "sitter" ? "Earnings" : "Spend";

  if (!data.length) {
    return <p className="muted text-sm">No monthly activity yet.</p>;
  }

  const maxAmount = Math.max(...data.map((d) => d.amount), 500);
  const width = 520;
  const height = 210;
  const padX = 36;
  const padTop = 20;
  const padBottom = 34;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;
  const step = plotW / data.length;
  const barW = Math.min(34, step * 0.48);

  const linePoints = data
    .map((d, idx) => {
      const cx = padX + step * idx + step / 2;
      const cy = padTop + plotH - (d.amount / maxAmount) * plotH;
      return `${cx},${cy}`;
    })
    .join(" ");

  return (
    <div className="chart-wrap">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="svg-chart"
        role="img"
        aria-label={`6-month ${metricLabel.toLowerCase()} chart`}
      >
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padTop + plotH * (1 - t);
          return (
            <g key={t}>
              <line x1={padX} x2={width - padX} y1={y} y2={y} className="chart-grid" />
              {t > 0 && (
                <text x={padX - 6} y={y + 4} textAnchor="end" className="chart-axis">
                  ₹{Math.round((maxAmount * t) / 100) * 100}
                </text>
              )}
            </g>
          );
        })}

        {data.map((d, idx) => {
          const cx = padX + step * idx + step / 2;
          const barH = Math.max(4, (d.amount / maxAmount) * plotH);
          const y = padTop + plotH - barH;
          const isHot = hovered === idx;
          return (
            <g
              key={d.month}
              className="chart-col"
              onMouseEnter={() => setHovered(idx)}
              onMouseLeave={() => setHovered(null)}
            >
              <rect
                x={cx - barW / 2}
                y={y}
                width={barW}
                height={barH}
                rx={7}
                className={isHot ? "chart-bar active" : "chart-bar"}
              />
              <text x={cx} y={height - 10} textAnchor="middle" className="chart-label">
                {d.label}
              </text>
            </g>
          );
        })}

        <polyline fill="none" points={linePoints} className="chart-line" />

        {data.map((d, idx) => {
          const cx = padX + step * idx + step / 2;
          const cy = padTop + plotH - (d.amount / maxAmount) * plotH;
          return (
            <circle
              key={`dot-${d.month}`}
              cx={cx}
              cy={cy}
              r={hovered === idx ? 5.5 : 3.5}
              className="chart-dot"
              onMouseEnter={() => setHovered(idx)}
              onMouseLeave={() => setHovered(null)}
            />
          );
        })}
      </svg>

      <div className="chart-footer">
        {hovered !== null ? (
          <div className="chart-tooltip-bar">
            <strong>{data[hovered].full_label}</strong>
            <span>
              ₹{Math.round(data[hovered].amount).toLocaleString("en-IN")} {metricLabel.toLowerCase()}
            </span>
            <span>{data[hovered].bookings} bookings</span>
            <span>{data[hovered].hours} hrs</span>
          </div>
        ) : (
          <span className="muted text-sm">
            Hover any month bar to inspect {metricLabel.toLowerCase()}, bookings, and care hours.
          </span>
        )}
      </div>
    </div>
  );
}

export function StatusDonutChart({ breakdown = {} }) {
  const [activeKey, setActiveKey] = useState(null);

  const segments = [
    { key: "completed", label: "Completed", color: "#1D6F5D" },
    { key: "accepted", label: "Accepted", color: "#2D8A73" },
    { key: "pending", label: "Pending", color: "#E89B2D" },
    { key: "cancelled", label: "Cancelled", color: "#94A3B8" },
    { key: "declined", label: "Declined", color: "#C84B5E" },
  ].map((s) => ({ ...s, value: breakdown[s.key] || 0 }));

  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  let offset = 0;

  return (
    <div className="donut-wrap">
      <div className="donut-svg-box">
        <svg viewBox="0 0 150 150" className="donut-svg" role="img" aria-label="Booking statuses">
          <circle cx="75" cy="75" r={radius} fill="none" stroke="#EDF2F3" strokeWidth="18" />
          {total > 0 &&
            segments.map((seg) => {
              if (!seg.value) return null;
              const len = (seg.value / total) * circumference;
              const dashArray = `${len} ${circumference - len}`;
              const dashOffset = -offset;
              offset += len;
              return (
                <circle
                  key={seg.key}
                  cx="75"
                  cy="75"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={activeKey === seg.key ? 21 : 18}
                  strokeDasharray={dashArray}
                  strokeDashoffset={dashOffset}
                  transform="rotate(-90 75 75)"
                  style={{ transition: "stroke-width 0.18s ease", cursor: "pointer" }}
                  onMouseEnter={() => setActiveKey(seg.key)}
                  onMouseLeave={() => setActiveKey(null)}
                />
              );
            })}
        </svg>
        <div className="donut-center">
          <strong>{total}</strong>
          <span>Total</span>
        </div>
      </div>

      <div className="donut-legend">
        {segments.map((seg) => (
          <div
            key={seg.key}
            className={`legend-item ${activeKey === seg.key ? "active" : ""}`}
            onMouseEnter={() => setActiveKey(seg.key)}
            onMouseLeave={() => setActiveKey(null)}
          >
            <span className="legend-dot" style={{ background: seg.color }} />
            <span className="legend-label">{seg.label}</span>
            <strong className="legend-val">{seg.value}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}
