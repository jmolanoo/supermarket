import { useState } from 'react';
import { formatCurrency } from '../../utils/formatCurrency';

const DONUT_COLORS = ['#1f4d2a', '#8ed472', '#2f9e44', '#bfecac'];

export function SalesTimelineChart({ data = [] }) {
  const [metric, setMetric] = useState('revenue');
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (!data || data.length === 0) {
    return <p className="text-muted mb-0">Sin datos de ventas registrados.</p>;
  }

  const values = data.map((d) => (metric === 'revenue' ? Number(d.revenue || 0) : Number(d.ordersCount || 0)));
  const maxVal = Math.max(...values, 1);

  const width = 680;
  const height = 210;
  const padBottom = 28;
  const padTop = 14;
  const usableHeight = height - padBottom - padTop;
  const barStep = width / data.length;
  const barWidth = Math.max(8, barStep * 0.66);

  const activePoint = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div>
          <h5 className="fw-bold mb-0">Tendencia de ventas (últimos 30 días)</h5>
          <small className="text-muted">
            {activePoint
              ? `${activePoint.date}: ${formatCurrency(activePoint.revenue)} · ${activePoint.ordersCount} pedido(s)`
              : 'Pasa el cursor sobre cualquier día para ver el detalle exacto'}
          </small>
        </div>

        <div className="btn-group btn-group-sm" role="group">
          <button
            type="button"
            className={`btn ${metric === 'revenue' ? 'btn-primary' : 'btn-outline-secondary'}`}
            onClick={() => setMetric('revenue')}
          >
            Ingresos ($)
          </button>
          <button
            type="button"
            className={`btn ${metric === 'orders' ? 'btn-primary' : 'btn-outline-secondary'}`}
            onClick={() => setMetric('orders')}
          >
            Pedidos
          </button>
        </div>
      </div>

      <div className="w-100 overflow-hidden">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-100" style={{ maxHeight: '220px' }}>
          {[0.25, 0.5, 0.75, 1].map((frac) => {
            const y = padTop + usableHeight * (1 - frac);
            return (
              <line
                key={frac}
                x1={0}
                y1={y}
                x2={width}
                y2={y}
                stroke="rgba(20,51,27,0.08)"
                strokeDasharray="3 3"
              />
            );
          })}

          {data.map((pt, idx) => {
            const val = metric === 'revenue' ? Number(pt.revenue || 0) : Number(pt.ordersCount || 0);
            const barH = val > 0 ? Math.max(4, (val / maxVal) * usableHeight) : 2;
            const x = idx * barStep + (barStep - barWidth) / 2;
            const y = padTop + usableHeight - barH;
            const isActive = hoveredIdx === idx;
            const showLabel = idx % 5 === 0 || idx === data.length - 1;

            return (
              <g
                key={pt.date}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={barH}
                  rx={5}
                  className="admin-chart-bar"
                  fill={val === 0 ? '#e4eee0' : isActive ? '#14331b' : '#409152'}
                />
                {showLabel && (
                  <text
                    x={x + barWidth / 2}
                    y={height - 8}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#55705a"
                    fontWeight="600"
                  >
                    {pt.date}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export function PaymentDonutChart({ data = [], totalRevenue = 0 }) {
  if (!data || data.length === 0) {
    return <p className="text-muted mb-0">Sin ventas completadas aún.</p>;
  }

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let accumulated = 0;

  return (
    <div className="d-flex flex-column align-items-center">
      <svg viewBox="0 0 160 160" style={{ width: '165px', height: '165px' }}>
        <circle cx="80" cy="80" r={radius} fill="none" stroke="#eef5eb" strokeWidth="22" />
        {data.map((slice, idx) => {
          const pct = Math.max(0, Math.min(100, Number(slice.sharePercent || 0)));
          const segLen = (pct / 100) * circumference;
          const offset = circumference - (accumulated / 100) * circumference;
          accumulated += pct;
          return (
            <circle
              key={slice.method}
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke={DONUT_COLORS[idx % DONUT_COLORS.length]}
              strokeWidth="22"
              strokeDasharray={`${segLen} ${circumference}`}
              strokeDashoffset={offset}
              transform="rotate(-90 80 80)"
            />
          );
        })}
        <text x="80" y="76" textAnchor="middle" fontSize="10" fill="#55705a" fontWeight="700">
          INGRESOS
        </text>
        <text x="80" y="94" textAnchor="middle" fontSize="13" fill="#14331b" fontWeight="800">
          {formatCurrency(totalRevenue)}
        </text>
      </svg>

      <div className="w-100 d-grid gap-2 mt-2">
        {data.map((slice, idx) => (
          <div key={slice.method} className="d-flex align-items-center justify-content-between small">
            <div className="d-flex align-items-center gap-2">
              <span
                className="rounded-circle d-inline-block"
                style={{
                  width: '10px',
                  height: '10px',
                  backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length],
                }}
              />
              <span className="fw-semibold text-dark">{slice.method}</span>
              <span className="text-muted">({slice.ordersCount})</span>
            </div>
            <div className="text-end">
              <span className="fw-bold text-dark">{slice.sharePercent}%</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CategorySalesBars({ data = [] }) {
  if (!data || data.length === 0) {
    return <p className="text-muted mb-0">Sin ventas por categoría registradas.</p>;
  }

  const maxRev = Math.max(...data.map((d) => Number(d.revenue || 0)), 1);

  return (
    <div className="d-grid gap-3">
      {data.map((item) => {
        const widthPct = Math.max(6, Math.round((Number(item.revenue || 0) / maxRev) * 100));
        return (
          <div key={item.categoryName}>
            <div className="d-flex justify-content-between align-items-center small mb-1">
              <span className="fw-bold text-dark">{item.categoryName}</span>
              <span className="text-muted">
                <strong>{item.unitsSold}</strong> uds ·{' '}
                <strong className="text-dark">{formatCurrency(item.revenue)}</strong> ({item.sharePercent}%)
              </span>
            </div>
            <div className="pw-strength-track" style={{ height: '9px' }}>
              <div
                className="pw-strength-fill"
                style={{
                  width: `${widthPct}%`,
                  backgroundColor: '#2f9e44',
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
