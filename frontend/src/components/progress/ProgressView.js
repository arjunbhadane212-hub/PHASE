import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart, Bar, AreaChart, Area, PieChart, Pie, XAxis, Tooltip,
  ResponsiveContainer, Cell, ReferenceLine, LabelList,
} from 'recharts';
import {
  BarChart3, TrendingUp, PieChart as PieChartIcon, Columns3,
  Gem, Zap, CheckSquare, Loader2, Flame, Trophy, ArrowUp, ArrowDown, Clock,
} from '../icons';
import { themedChartColors } from '../../lib/chartColors';

// ─────────────────────────────────────────────────────────────────────────────
// Progress — the trophy wall, not a dashboard. The job of this screen is pride
// and momentum: a big consistency ring you fill, a line of effort that climbs,
// and copy that reacts to how the week actually went. Flat UI-v3 colour, bold
// type, no glow (see memory "no neon glow").
// ─────────────────────────────────────────────────────────────────────────────

// Fixed metric identity — each metric's tile colour == its chart-series colour,
// constant in both themes (coloured surface + dark ink is the only way these stay
// legible in light AND dark).  Gems = sky · XP = sun · Tasks = lime.
const METRIC = {
  gems:  { surface: '#9DD3F7', ink: '#0B2E45' },
  xp:    { surface: '#FFD25E', ink: '#4A3500' },
  tasks: { surface: '#D4F36B', ink: '#2B3A06' },
};

// Each lens answers a different question about the SAME data — that is the point
// of having more than one. Rhythm (when), Momentum (climbing?), Consistency
// (how often), Mix (made of what).
const LENSES = [
  { id: 'rhythm',   icon: BarChart3,     label: 'Rhythm' },
  { id: 'momentum', icon: TrendingUp,    label: 'Momentum' },
  { id: 'grid',     icon: Columns3,      label: 'Consistency' },
  { id: 'mix',      icon: PieChartIcon,  label: 'Mix' },
];

function useChartHeight() {
  const calc = () => {
    if (typeof window === 'undefined') return 220;
    return Math.max(180, Math.min(280, Math.round(window.innerHeight * 0.30)));
  };
  const [h, setH] = useState(calc);
  useEffect(() => {
    const onResize = () => setH(calc());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return h;
}

function pickHeadline({ mode, range, activeUnits, totalTasks, deltaActive, strongest }) {
  const noun = range === 'daily' ? 'time slot' : range === 'weekly' ? 'day' : 'month';
  const nounP = range === 'daily' ? 'time slots' : range === 'weekly' ? 'days' : 'months';
  const n = (x) => (x === 1 ? noun : nounP);
  const game = mode === 'game';

  if (totalTasks === 0 && activeUnits === 0) {
    return game ? "Blank slate. Go put something on the board." : "A quiet stretch. Begin when you're ready.";
  }
  if (strongest) {
    return game ? 'Strongest stretch yet — keep it loud.' : 'A little stronger than before. Nice work.';
  }
  if (deltaActive != null && deltaActive > 0) {
    return game
      ? `Up ${deltaActive} ${n(deltaActive)} on last time. Keep climbing.`
      : `${deltaActive} more ${n(deltaActive)} than before. Steady.`;
  }
  return game
    ? `${activeUnits} ${n(activeUnits)} on the board — momentum's yours.`
    : `Showed up on ${activeUnits} ${n(activeUnits)}. Quietly building.`;
}

export default function ProgressView({ mode = 'game', range = 'weekly', onRangeChange, loading, data, SPRING, EASE }) {
  const [lens, setLens] = useState('rhythm');
  const chartHeight = useChartHeight();
  const showXp = mode === 'game';

  const totals = data?.totals || { xp: 0, gems: 0, tasks: 0 };
  const prev = data?.prev || null;
  const chartData = data?.chartData || [];
  const activeUnits = data?.activeUnits ?? 0;
  const totalUnits = data?.totalUnits ?? (range === 'daily' ? 3 : range === 'weekly' ? 7 : 6);
  const prevActiveUnits = data?.prevActiveUnits ?? null;
  const deltaActive = prevActiveUnits == null ? null : activeUnits - prevActiveUnits;
  const strongest = !!prev && totals.tasks > 0 && totals.tasks > (prev.tasks ?? 0);
  const bestDay = data?.bestDay && data.bestDay.tasks > 0 ? data.bestDay : null;

  const unitNoun = data?.unitNoun || (range === 'weekly' ? 'day' : range === 'monthly' ? 'month' : 'slot');
  const headline = pickHeadline({ mode, range, activeUnits, totalTasks: totals.tasks, deltaActive, strongest });

  return (
    <div className="min-h-screen p-4 sm:p-6 lg:p-8 pb-24 md:pb-8" data-testid="progress-page">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-xl sm:text-2xl font-display font-extrabold text-[color:var(--gm-ink)] tracking-[-0.01em] mb-3 sm:mb-5">Progress</h1>

        {/* Period toggle */}
        <div className="inline-flex items-center gap-1.5 mb-4 sm:mb-6" data-testid="range-toggle">
          {['daily', 'weekly', 'monthly'].map(r => (
            <button key={r} onClick={() => onRangeChange?.(r)}
              className={`relative px-4 py-2 rounded-full font-label text-[15px] capitalize transition-colors duration-500 ${
                range === r ? 'text-[#2B3A06]' : 'text-[color:var(--gm-muted)] hover:text-[color:var(--gm-ink)]'
              }`} data-testid={`range-${r}`}>
              {range === r && <motion.span layoutId="progress-range-pill" className="absolute inset-0 rounded-full bg-[#D4F36B]" transition={SPRING} />}
              <span className="relative">{r}</span>
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-24"><Loader2 className="w-8 h-8 text-[color:var(--gm-muted)] animate-spin" /></div>
        ) : (
          <motion.div key={`${mode}-${range}`} initial="hidden" animate="show"
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07, delayChildren: 0.02 } } }}>

            {/* ── HERO: consistency ring + reactive headline ─────────────────── */}
            <motion.div variants={block}
              className="rounded-[26px] bg-[color:var(--gm-card)] p-5 sm:p-6 mb-3 sm:mb-4 flex items-center gap-5 sm:gap-7"
              data-testid="progress-hero">
              <ConsistencyRing active={activeUnits} total={totalUnits} EASE={EASE} />
              <div className="min-w-0 flex-1">
                <p className="font-label text-[12px] font-bold uppercase tracking-[0.1em] text-[color:var(--gm-muted)]" data-testid="period-label">
                  {data?.periodLabel}{data?.periodSub ? ` · ${data.periodSub}` : ''}
                </p>
                <p className="mt-1.5 font-display font-extrabold text-[color:var(--gm-ink)] leading-[1.08] text-[19px] sm:text-[23px] tracking-[-0.01em]">
                  {headline}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <MomentumChip deltaActive={deltaActive} unitNoun={unitNoun} />
                  {bestDay && (
                    <span className="inline-flex items-center gap-1.5 h-7 pl-2 pr-3 rounded-full bg-[color:var(--gm-badge)] text-[color:var(--gm-ink)] text-[12px] font-bold" data-testid="best-day">
                      <Trophy className="w-3.5 h-3.5" style={{ color: METRIC.xp.ink }} />
                      Best {unitNoun}: {bestDay.name}
                    </span>
                  )}
                </div>
              </div>
            </motion.div>

            {/* ── Metric tiles with movement vs last period ──────────────────── */}
            <motion.div variants={block}
              className={`grid ${showXp ? 'grid-cols-3' : 'grid-cols-2'} gap-2.5 sm:gap-3 mb-4 sm:mb-5`} data-testid="stat-cards">
              <StatTile icon={<Gem className="w-5 h-5" />} value={totals.gems} prev={prev?.gems} label="Gems" tone={METRIC.gems} />
              {showXp && <StatTile icon={<Zap className="w-5 h-5" />} value={totals.xp} prev={prev?.xp} label="XP" tone={METRIC.xp} />}
              <StatTile icon={showXp ? <CheckSquare className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                value={totals.tasks} prev={prev?.tasks} label={showXp ? 'Tasks' : 'Sessions'} tone={METRIC.tasks} />
            </motion.div>

            {/* ── Lens toggle ────────────────────────────────────────────────── */}
            <motion.div variants={block} className="flex items-center gap-1 mb-3" data-testid="lens-toolbar">
              {LENSES.map(({ id, icon: Icon, label }) => (
                <button key={id} onClick={() => setLens(id)}
                  className={`relative flex items-center gap-1.5 h-9 px-3 rounded-full font-label text-[13px] font-bold transition-colors duration-500 ${
                    lens === id ? 'text-[#2B3A06]' : 'text-[color:var(--gm-muted)] hover:text-[color:var(--gm-ink)]'
                  }`} data-testid={`lens-${id}`} title={label}>
                  {lens === id && <motion.span layoutId="progress-lens-pill" className="absolute inset-0 rounded-full bg-[#D4F36B]" transition={SPRING} />}
                  <Icon className="relative w-4 h-4" />
                  <span className="relative hidden sm:inline">{label}</span>
                </button>
              ))}
            </motion.div>

            {/* ── Chart card ─────────────────────────────────────────────────── */}
            <motion.div variants={block} className="rounded-[26px] bg-[color:var(--gm-card)] p-4 sm:p-5" data-testid="progress-chart">
              <AnimatePresence mode="wait">
                <motion.div key={lens}
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.4, ease: EASE }}>
                  <LensRenderer lens={lens} data={chartData} showXp={showXp} height={chartHeight}
                    range={range} totals={totals} unitNoun={unitNoun} activeUnits={activeUnits} totalUnits={totalUnits} EASE={EASE} />
                </motion.div>
              </AnimatePresence>
            </motion.div>

            {range === 'daily' && data?.slotsApprox && (
              <p className="mt-3 text-xs text-[color:var(--gm-muted)]" data-testid="slot-note">
                Time-of-day bars use each habit's base rewards; boosts and level-up bonuses are only in the totals above.
              </p>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
}

const block = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } } };

// ── Consistency ring: fills from zero, big count in the middle ───────────────
function ConsistencyRing({ active, total, EASE }) {
  const size = 104, stroke = 12, r = (size - stroke) / 2, C = 2 * Math.PI * r;
  const pct = total > 0 ? Math.min(1, active / total) : 0;
  const lime = METRIC.tasks.surface;
  const full = pct >= 1 && total > 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} data-testid="consistency-ring">
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--gm-track)" strokeWidth={stroke} />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={lime} strokeWidth={stroke}
          strokeLinecap="round" strokeDasharray={C}
          initial={{ strokeDashoffset: C }} animate={{ strokeDashoffset: C * (1 - pct) }}
          transition={{ duration: 0.9, ease: EASE, delay: 0.1 }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {full ? <Flame className="w-6 h-6 mb-0.5" style={{ color: METRIC.tasks.ink }} /> : null}
        <span className="font-display font-black text-[color:var(--gm-ink)] leading-none tabular-nums text-[26px]">{active}</span>
        <span className="font-label text-[11px] font-bold text-[color:var(--gm-muted)] tabular-nums">of {total}</span>
      </div>
    </div>
  );
}

function MomentumChip({ deltaActive, unitNoun }) {
  if (deltaActive == null) {
    return <span className="inline-flex items-center h-7 px-3 rounded-full bg-[color:var(--gm-badge)] text-[color:var(--gm-muted)] text-[12px] font-bold">Fresh start</span>;
  }
  if (deltaActive > 0) {
    return (
      <span className="inline-flex items-center gap-1 h-7 pl-2 pr-3 rounded-full text-[12px] font-bold" style={{ backgroundColor: METRIC.tasks.surface, color: METRIC.tasks.ink }} data-testid="momentum-chip">
        <ArrowUp className="w-3.5 h-3.5" /> +{deltaActive} {deltaActive === 1 ? unitNoun : `${unitNoun}s`} vs last time
      </span>
    );
  }
  if (deltaActive < 0) {
    return (
      <span className="inline-flex items-center gap-1 h-7 pl-2 pr-3 rounded-full bg-[color:var(--gm-badge)] text-[color:var(--gm-muted)] text-[12px] font-bold" data-testid="momentum-chip">
        <ArrowDown className="w-3.5 h-3.5" /> {deltaActive} vs last time
      </span>
    );
  }
  return <span className="inline-flex items-center h-7 px-3 rounded-full bg-[color:var(--gm-badge)] text-[color:var(--gm-ink)] text-[12px] font-bold" data-testid="momentum-chip">On pace with last time</span>;
}

// ── Stat tile: value + movement badge ────────────────────────────────────────
function StatTile({ icon, value, prev, label, tone }) {
  const delta = prev == null ? null : value - prev;
  return (
    <div className="rounded-[20px] p-3.5 sm:p-4" style={{ backgroundColor: tone.surface }} data-testid={`stat-${label.toLowerCase()}`}>
      <div className="flex items-center justify-between" style={{ color: tone.ink }}>
        {icon}
        {delta != null && delta !== 0 && (
          <span className="inline-flex items-center gap-0.5 text-[11px] font-bold tabular-nums" style={{ color: tone.ink, opacity: 0.8 }}>
            {delta > 0 ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />}{Math.abs(delta)}
          </span>
        )}
      </div>
      <p className="mt-2 text-3xl sm:text-4xl font-display font-black leading-none tracking-[-0.02em] tabular-nums" style={{ color: tone.ink }}>{value}</p>
      <p className="mt-1.5 font-label text-[12px] font-bold tracking-[0.02em]" style={{ color: tone.ink, opacity: 0.72 }}>{label}</p>
    </div>
  );
}

// ── Shared chart frame props ─────────────────────────────────────────────────
const xAxisProps = (c) => ({ dataKey: 'name', stroke: c.muted, tick: { fill: c.muted, fontSize: 11, fontFamily: 'Figtree, sans-serif' }, tickLine: false, axisLine: false, interval: 0 });
const tooltipProps = (c) => ({ contentStyle: { background: c.card, border: `1px solid ${c.track}`, borderRadius: 12, color: c.ink, boxShadow: 'none' }, labelStyle: { color: c.muted, fontFamily: 'Figtree, sans-serif', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.08em' }, itemStyle: { color: c.ink }, cursor: { fill: c.track, opacity: 0.4 } });

function EmptyState({ height, unitNoun, mode }) {
  return (
    <div className="flex flex-col items-center justify-center text-center gap-1.5" style={{ height }} data-testid="chart-empty">
      <Flame className="w-7 h-7 text-[color:var(--gm-muted)] opacity-50" />
      <p className="text-sm font-bold text-[color:var(--gm-ink)]">Your story starts here</p>
      <p className="text-xs text-[color:var(--gm-muted)]">
        {mode === 'game' ? `Clear one task to light up this ${unitNoun}.` : `Finish one session to light up this ${unitNoun}.`}
      </p>
    </div>
  );
}

function LensRenderer({ lens, data, showXp, height, range, totals, unitNoun, activeUnits, totalUnits, EASE }) {
  const c = themedChartColors();
  const mode = showXp ? 'game' : 'focus';
  const XP = METRIC.xp.surface, GEMS = METRIC.gems.surface, TASKS = METRIC.tasks.surface;

  const hasData = Array.isArray(data) && data.some(d => (d.xp || 0) + (d.gems || 0) + (d.tasks || 0) > 0);
  if (!hasData) return <EmptyState height={height} unitNoun={unitNoun} mode={mode} />;

  // Signature series — the one metric each lens leads with (game: XP, focus:
  // sessions). Keeping one scale per axis stops a big XP bar from flattening a
  // tiny tasks bar, which is exactly what made the old chart unreadable.
  const key = showXp ? 'xp' : 'tasks';
  const color = showXp ? XP : TASKS;
  const sigLabel = showXp ? 'XP' : 'Sessions';

  // ── CONSISTENCY GRID — fill in the squares ─────────────────────────────────
  if (lens === 'grid') {
    const max = Math.max(1, ...data.map(d => d.tasks || 0));
    return (
      <div style={{ minHeight: height }} className="flex flex-col justify-center" data-testid="lens-grid-view">
        <div className={`grid gap-2 ${data.length <= 3 ? 'grid-cols-3' : data.length <= 6 ? 'grid-cols-6' : 'grid-cols-7'}`}>
          {data.map((d, i) => {
            const t = d.tasks || 0;
            const on = (d.xp || 0) + (d.gems || 0) + t > 0;
            const intensity = on ? 0.35 + 0.65 * (t / max) : 0;
            return (
              <motion.div key={i} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.03 * i, duration: 0.4, ease: EASE }} className="flex flex-col items-center gap-1.5">
                <div className="w-full rounded-[14px] flex items-center justify-center aspect-square"
                  style={{ backgroundColor: on ? TASKS : 'var(--gm-track)', opacity: on ? Math.max(0.28, intensity) : 1 }}>
                  <span className="font-display font-black text-[15px] sm:text-[17px] tabular-nums"
                    style={{ color: on ? METRIC.tasks.ink : 'var(--gm-muted)' }}>{t}</span>
                </div>
                <span className="font-label text-[10px] sm:text-[11px] font-bold text-[color:var(--gm-muted)] truncate max-w-full">{d.name}</span>
              </motion.div>
            );
          })}
        </div>
        <p className="mt-4 text-center text-xs text-[color:var(--gm-muted)]">
          Lit up <span className="font-bold text-[color:var(--gm-ink)]">{activeUnits}</span> of {totalUnits} {unitNoun}s
          {showXp ? ' · tasks' : ' · sessions'} per {unitNoun}
        </p>
      </div>
    );
  }

  // ── MIX — what the effort is made of ───────────────────────────────────────
  if (lens === 'mix') {
    const pieData = [
      { name: 'Gems', value: totals.gems, fill: GEMS, ink: METRIC.gems.ink },
      ...(showXp ? [{ name: 'XP', value: totals.xp, fill: XP, ink: METRIC.xp.ink }] : []),
      { name: showXp ? 'Tasks' : 'Sessions', value: totals.tasks, fill: TASKS, ink: METRIC.tasks.ink },
    ].filter(d => d.value > 0);
    const grand = pieData.reduce((s, d) => s + d.value, 0);
    return (
      <div className="relative flex items-center" data-testid="lens-mix-view">
        <ResponsiveContainer width="100%" height={height}>
          <PieChart>
            <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={Math.round(height * 0.26)} outerRadius={Math.round(height * 0.42)} paddingAngle={3} stroke="none" startAngle={90} endAngle={-270}>
              {pieData.map((e, i) => <Cell key={i} fill={e.fill} />)}
            </Pie>
            <Tooltip {...tooltipProps(c)} />
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none">
          <p className="font-display font-black text-[color:var(--gm-ink)] leading-none text-[30px] tabular-nums">{grand}</p>
          <p className="font-label text-[11px] font-bold uppercase tracking-[0.08em] text-[color:var(--gm-muted)] mt-1">earned</p>
        </div>
      </div>
    );
  }

  // ── MOMENTUM — a line that only climbs (cumulative signature metric) ────────
  if (lens === 'momentum') {
    let run = 0;
    const cum = data.map(d => { run += (d[key] || 0); return { name: d.name, value: run }; });
    return (
      <div data-testid="lens-momentum-view">
        <ResponsiveContainer width="100%" height={height}>
          <AreaChart data={cum} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
            <defs>
              <linearGradient id="momoFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.5} />
                <stop offset="100%" stopColor={color} stopOpacity={0.04} />
              </linearGradient>
            </defs>
            <XAxis {...xAxisProps(c)} />
            <Tooltip {...tooltipProps(c)} />
            <Area type="monotone" dataKey="value" stroke={color} strokeWidth={3} fill="url(#momoFill)" name={`Total ${sigLabel}`} dot={false} activeDot={{ r: 5, fill: color }} />
          </AreaChart>
        </ResponsiveContainer>
        <p className="mt-1 text-center text-xs text-[color:var(--gm-muted)]">Running {sigLabel.toLowerCase()} across the {range === 'monthly' ? 'months' : range === 'weekly' ? 'week' : 'day'}</p>
      </div>
    );
  }

  // ── RHYTHM (default) — when did you show up, single clean series ────────────
  const avg = data.reduce((s, d) => s + (d[key] || 0), 0) / data.length;
  return (
    <div data-testid="lens-rhythm-view">
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} margin={{ top: 18, right: 8, left: 8, bottom: 0 }} barCategoryGap="22%">
          <XAxis {...xAxisProps(c)} />
          <Tooltip {...tooltipProps(c)} />
          {avg > 0 && <ReferenceLine y={avg} stroke={c.muted} strokeDasharray="4 4" strokeOpacity={0.5} />}
          <Bar dataKey={key} fill={color} radius={[10, 10, 4, 4]} name={sigLabel} maxBarSize={56}>
            <LabelList dataKey={key} position="top" formatter={(v) => (v > 0 ? v : '')}
              style={{ fill: c.ink, fontSize: 11, fontWeight: 800, fontFamily: 'Bricolage Grotesque, sans-serif' }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <p className="mt-1 text-center text-xs text-[color:var(--gm-muted)]">{sigLabel} per {unitNoun} · dashed line is your average</p>
    </div>
  );
}
