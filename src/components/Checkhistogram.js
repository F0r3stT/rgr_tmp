import React, { useState, useMemo, useRef } from 'react';
import './Checkhistogram.css';

const PERIODS = [
  { label: '7 дн.',   value: 7 },
  { label: '30 дн.',  value: 30 },
  { label: '90 дн.',  value: 90 },
  { label: '180 дн.', value: 180 },
  { label: '365 дн.', value: 365 },
];

const STATUS_COLORS = {
  ok:      { bar: '#2ecc71', label: 'В норме' },
  warning: { bar: '#f1c40f', label: 'Скоро' },
  overdue: { bar: '#e74c3c', label: 'Просрочено' },
};

const getStatus = (nextCheckDate) => {
  if (!nextCheckDate) return 'overdue';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const checkDate = new Date(nextCheckDate);
  checkDate.setHours(0, 0, 0, 0);
  const days = Math.round((checkDate - today) / (1000 * 60 * 60 * 24));
  if (days < 0) return 'overdue';
  if (days <= 30) return 'warning';
  return 'ok';
};

const toInputDate = (date) => date.toISOString().slice(0, 10);

/* ─── Rich Tooltip ─── */
const Tooltip = ({ bucket, position, visible }) => {
  if (!visible || !bucket) return null;
  const allItems = [
    ...bucket.items.ok,
    ...bucket.items.warning,
    ...bucket.items.overdue,
  ];

  return (
    <div
      className="histo-tooltip"
      style={{ left: position.x, top: position.y }}
    >
      <div className="histo-tooltip-date">{bucket.labelFull}</div>
      {allItems.length === 0 ? (
        <div className="histo-tooltip-empty">Нет проверок</div>
      ) : (
        <ul className="histo-tooltip-list">
          {allItems.map((item, i) => (
            <li key={i} className="histo-tooltip-item">
              <span
                className="histo-tooltip-dot"
                style={{ background: STATUS_COLORS[item.status].bar }}
              />
              <div className="histo-tooltip-info">
                <span className="histo-tooltip-name">{item.name}</span>
                <span className="histo-tooltip-checkdate">
                  Проверка: {new Date(item.lastCheckDate).toLocaleDateString('ru-RU')}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

/* ─── Main Component ─── */
const CheckHistogram = ({ items }) => {
  const todayRef = new Date();
  todayRef.setHours(0, 0, 0, 0);

  const [activePeriod, setActivePeriod] = useState(30);
  const [customFrom, setCustomFrom]     = useState('');
  const [customTo, setCustomTo]         = useState('');
  const [isCustom, setIsCustom]         = useState(false);
  const [tooltip, setTooltip]           = useState({ visible: false, bucket: null, position: { x: 0, y: 0 } });
  const chartRef = useRef(null);

  /* Resolve active date range */
  const { fromDate, toDate } = useMemo(() => {
    if (isCustom && customFrom && customTo) {
      return { fromDate: new Date(customFrom), toDate: new Date(customTo) };
    }
    const from = new Date(todayRef);
    from.setDate(from.getDate() - activePeriod);
    return { fromDate: from, toDate: todayRef };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePeriod, isCustom, customFrom, customTo]);

  const periodDays = useMemo(() => {
    if (!fromDate || !toDate) return 30;
    return Math.max(1, Math.round((toDate - fromDate) / (1000 * 60 * 60 * 24)));
  }, [fromDate, toDate]);

  /* Build buckets */
  const { buckets, maxCount } = useMemo(() => {
    if (!fromDate || !toDate || toDate < fromDate) return { buckets: [], maxCount: 1 };

    const raw = periodDays <= 14 ? periodDays
      : periodDays <= 60  ? Math.ceil(periodDays / 2)
      : periodDays <= 180 ? Math.ceil(periodDays / 7)
      : Math.ceil(periodDays / 14);

    const capped     = Math.min(raw, 60);
    const bucketSize = Math.ceil(periodDays / capped);

    const buckets = Array.from({ length: capped }, (_, i) => {
      const start = new Date(fromDate);
      start.setDate(fromDate.getDate() + i * bucketSize);
      const end = new Date(start);
      end.setDate(start.getDate() + bucketSize - 1);

      const fmt = (d, opts) => d.toLocaleDateString('ru-RU', opts);
      const short = fmt(start, { day: '2-digit', month: '2-digit' });
      const full  = bucketSize === 1
        ? fmt(start, { day: '2-digit', month: '2-digit', year: 'numeric' })
        : `${short} – ${fmt(end, { day: '2-digit', month: '2-digit' })}`;

      return { start, end, label: short, labelFull: full, items: { ok: [], warning: [], overdue: [] } };
    });

    items.forEach(item => {
      if (!item.lastCheckDate) return;
      const d = new Date(item.lastCheckDate);
      d.setHours(0, 0, 0, 0);
      if (d < fromDate || d > toDate) return;

      const idx = Math.min(
        Math.floor((d - fromDate) / (1000 * 60 * 60 * 24 * bucketSize)),
        capped - 1
      );
      if (idx >= 0) {
        const status = getStatus(item.nextCheckDate);
        buckets[idx].items[status].push({ ...item, status });
      }
    });

    const maxCount = Math.max(
      1,
      ...buckets.map(b => b.items.ok.length + b.items.warning.length + b.items.overdue.length)
    );
    return { buckets, maxCount };
  }, [items, fromDate, toDate, periodDays]);

  const totalInPeriod = buckets.reduce(
    (s, b) => s + b.items.ok.length + b.items.warning.length + b.items.overdue.length, 0
  );

  /* Tooltip handlers */
  const handleBarEnter = (e, bucket) => {
    const rect      = e.currentTarget.getBoundingClientRect();
    const chartRect = chartRef.current?.getBoundingClientRect();
    if (!chartRect) return;
    setTooltip({
      visible: true,
      bucket,
      position: {
        x: rect.left - chartRect.left + rect.width / 2,
        y: rect.top  - chartRect.top  - 8,
      },
    });
  };
  const handleBarLeave = () => setTooltip(t => ({ ...t, visible: false }));

  /* Period button */
  const handlePeriodClick = (val) => {
    setActivePeriod(val);
    setIsCustom(false);
  };

  /* Custom range apply */
  const canApply = customFrom && customTo && new Date(customFrom) <= new Date(customTo);
  const handleApply = () => { if (canApply) setIsCustom(true); };

  const labelStep = buckets.length <= 12 ? 1
    : buckets.length <= 30 ? 3
    : Math.ceil(buckets.length / 10);

  const MAX_H = 150;

  return (
    <div className="histogram-panel">
      {/* ── Header ── */}
      <div className="histogram-header">
        <div>
          <h3 className="histogram-title">Проверки огнетушителей</h3>
          <p className="histogram-subtitle">
            {totalInPeriod > 0
              ? `${totalInPeriod} проверок за выбранный период`
              : 'Нет проверок за выбранный период'}
          </p>
        </div>

        <div className="histogram-controls">
          {/* Quick periods */}
          <div className="period-selector">
            {PERIODS.map(p => (
              <button
                key={p.value}
                className={`period-btn${!isCustom && activePeriod === p.value ? ' active' : ''}`}
                onClick={() => handlePeriodClick(p.value)}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Custom range */}
          <div className="custom-range">
            <div className="date-field">
              <label>От</label>
              <input
                type="date"
                value={customFrom}
                max={customTo || toInputDate(todayRef)}
                onChange={e => { setCustomFrom(e.target.value); setIsCustom(false); }}
              />
            </div>
            <span className="range-dash">—</span>
            <div className="date-field">
              <label>До</label>
              <input
                type="date"
                value={customTo}
                min={customFrom}
                max={toInputDate(todayRef)}
                onChange={e => { setCustomTo(e.target.value); setIsCustom(false); }}
              />
            </div>
            <button
              className={`period-btn apply-btn${isCustom ? ' active' : ''}`}
              onClick={handleApply}
              disabled={!canApply}
            >
              Применить
            </button>
          </div>
        </div>
      </div>

      {/* ── Legend ── */}
      <div className="histogram-legend">
        {Object.entries(STATUS_COLORS).map(([key, val]) => (
          <span key={key} className="legend-item">
            <span className="legend-dot" style={{ background: val.bar }} />
            {val.label}
          </span>
        ))}
      </div>

      {/* ── Chart ── */}
      <div className="histogram-chart-wrapper" ref={chartRef}>
        <Tooltip bucket={tooltip.bucket} position={tooltip.position} visible={tooltip.visible} />

        <div className="histogram-chart">
          {buckets.map((bucket, i) => {
            const total = bucket.items.ok.length + bucket.items.warning.length + bucket.items.overdue.length;
            const barH  = total === 0 ? 0 : Math.max(6, Math.round((total / maxCount) * MAX_H));

            return (
              <div key={i} className="histogram-col">
                <div className="bar-wrapper" style={{ height: MAX_H }}>
                  {total === 0 ? (
                    <div className="bar-empty" />
                  ) : (
                    <div
                      className="bar-stack"
                      style={{ height: barH }}
                      onMouseEnter={e => handleBarEnter(e, bucket)}
                      onMouseLeave={handleBarLeave}
                    >
                      {(['overdue', 'warning', 'ok']).map(st => (
                        bucket.items[st].length > 0 && (
                          <div
                            key={st}
                            className="bar-segment"
                            style={{
                              height: `${(bucket.items[st].length / total) * 100}%`,
                              background: STATUS_COLORS[st].bar,
                            }}
                          />
                        )
                      ))}
                      <div className="bar-count">{total}</div>
                    </div>
                  )}
                </div>
                {i % labelStep === 0 && (
                  <div className="bar-label">{bucket.label}</div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default CheckHistogram;