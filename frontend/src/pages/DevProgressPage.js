import { useState } from 'react';
import ProgressView from '../components/progress/ProgressView';
import { SPRING, EASE } from '../lib/motion';

// Dev-only Progress sheet (/dev/progress): the redesigned screen with mock data,
// so the pride-framing, lenses and empty/sparse states can be reviewed in both
// modes and both themes without a login or real history.

const sum = (rows) => rows.reduce((a, r) => ({ xp: a.xp + r.xp, gems: a.gems + r.gems, tasks: a.tasks + r.tasks }), { xp: 0, gems: 0, tasks: 0 });
const active = (rows) => rows.filter(r => r.xp + r.gems + r.tasks > 0).length;
const best = (rows) => rows.reduce((b, r) => (r.tasks > (b?.tasks ?? 0) ? r : b), null);

const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SLOTS = ['Morning', 'Afternoon', 'Night'];

// task counts per unit for each scenario; xp = tasks*25, gems = tasks*10 (medium reward feel)
const SCEN = {
  sparse: { weekly: [0, 0, 0, 0, 2, 0, 0], monthly: [0, 0, 0, 1, 3, 2], daily: [1, 0, 1], prevShift: 0 },
  rich:   { weekly: [3, 4, 2, 5, 4, 6, 3], monthly: [8, 14, 11, 19, 22, 17], daily: [2, 3, 2], prevShift: -1 },
};

function mock(range, scen, mode) {
  const labels = range === 'weekly' ? WEEK : range === 'monthly' ? MON : SLOTS;
  const counts = SCEN[scen][range];
  const toRows = (cs) => cs.map((t, i) => ({ name: labels[i], tasks: t, xp: mode === 'game' ? t * 25 : 0, gems: t * 10 }));
  const cur = toRows(counts);
  // previous period: nudge every unit down a touch so "rich" shows upward momentum
  const prevCounts = counts.map(t => Math.max(0, t + SCEN[scen].prevShift));
  const prevRows = toRows(prevCounts);
  const unitNoun = range === 'weekly' ? 'day' : range === 'monthly' ? 'month' : 'slot';
  const label = range === 'weekly' ? 'This week' : range === 'monthly' ? 'Last 6 months' : 'Today';
  const sub = range === 'weekly' ? 'Nov 29 – Dec 5' : range === 'monthly' ? 'Jul – Dec 2026' : 'Dec 5';
  return {
    periodLabel: label, periodSub: sub,
    chartData: cur, totals: sum(cur), prev: sum(prevRows),
    totalUnits: counts.length, unitNoun,
    activeUnits: active(cur), prevActiveUnits: active(prevRows),
    bestDay: best(cur), slotsApprox: false,
  };
}

export default function DevProgressPage() {
  const [dark, setDark] = useState(() => !document.documentElement.classList.contains('light-mode'));
  const [mode, setMode] = useState('game');
  const [scen, setScen] = useState('rich');
  const [range, setRange] = useState('weekly');

  const toggleDark = () => {
    const next = !dark; setDark(next);
    document.documentElement.classList.toggle('light-mode', !next);
    try { localStorage.setItem('lightMode', next ? 'false' : 'true'); } catch { /* preview only */ }
  };

  const Pill = ({ on, onClick, children }) => (
    <button onClick={onClick}
      className={`h-9 px-4 rounded-full text-[13px] font-bold transition ${on ? 'bg-[#D4F36B] text-[#2B3A06]' : 'bg-[var(--gm-card)] text-[var(--gm-muted)]'}`}>
      {children}
    </button>
  );

  return (
    <div className="min-h-screen bg-[var(--gm-bg)] text-[var(--gm-ink)]">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-5 flex flex-wrap items-center gap-2">
        <Pill on={mode === 'game'} onClick={() => setMode('game')}>Game</Pill>
        <Pill on={mode === 'focus'} onClick={() => setMode('focus')}>Focus</Pill>
        <span className="w-px h-6 bg-[var(--gm-track)] mx-1" />
        <Pill on={scen === 'rich'} onClick={() => setScen('rich')}>Rich</Pill>
        <Pill on={scen === 'sparse'} onClick={() => setScen('sparse')}>Sparse</Pill>
        <div className="ml-auto">
          <Pill on={false} onClick={toggleDark}>{dark ? 'Light' : 'Dark'} mode</Pill>
        </div>
      </div>
      <ProgressView mode={mode} range={range} onRangeChange={setRange} loading={false}
        data={mock(range, scen, mode)} SPRING={SPRING} EASE={EASE} />
    </div>
  );
}
