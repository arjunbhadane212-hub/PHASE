import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useMode } from '../contexts/ModeContext';
import { AnimatePresence, motion } from 'framer-motion';
import { BarChart, Bar, PieChart, Pie, LineChart, Line, AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, CartesianGrid } from 'recharts';
import { BarChart3, PieChart as PieChartIcon, TrendingUp, AreaChartIcon, Columns3, Gem, Zap, CheckSquare, Loader2 } from '../components/icons';
import { supabase } from '../lib/supabaseClient';
import { themedChartColors } from '../lib/chartColors';
import { SPRING, EASE, fadeUp, staggerParent } from '../lib/motion';

const CHART_TYPES = [
  { id: 'bar', icon: BarChart3, label: 'Bar' },
  { id: 'pie', icon: PieChartIcon, label: 'Pie' },
  { id: 'line', icon: TrendingUp, label: 'Trend' },
  { id: 'area', icon: AreaChartIcon || TrendingUp, label: 'Area' },
  { id: 'column', icon: Columns3 || BarChart3, label: 'Column' },
];

// Fixed metric identity palette — same surfaces Home uses, constant in both
// themes (colored surface + dark ink text is the only way cyan/lime stay legible
// in light AND dark). Each metric's tile color == its chart-series color.
//   Gems = cyan · XP = purple · Tasks = lime
const METRIC = {
  gems:  { surface: '#9DD3F7', ink: '#0B2E45' }, // cyan  (Home streak-hero cyan)
  xp:    { surface: '#FFD25E', ink: '#4A3500' }, // purple (v2 accent)
  tasks: { surface: '#D4F36B', ink: '#2B3A06' }, // lime  (Home success/completed)
};


// Dates are the user's LOCAL calendar days — the same ones complete_habit is
// given (p_client_date) and Home uses — never UTC, or a day boundary shifts by
// the user's UTC offset.
const pad2 = (n) => String(n).padStart(2, '0');
const localDateStr = (d = new Date()) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const fmtDay = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

// Base per-completion rewards by difficulty (mirrors complete_habit).
const REWARD = { easy: { xp: 10, gems: 5 }, medium: { xp: 25, gems: 10 }, hard: { xp: 50, gems: 20 } };

// Chart height tracks the viewport so the whole page fits one screen on a phone
// (no scrolling in the installed app) while staying generous on desktop.
function useChartHeight() {
  const calc = () => {
    if (typeof window === 'undefined') return 240;
    return Math.max(190, Math.min(300, Math.round(window.innerHeight * 0.34)));
  };
  const [h, setH] = useState(calc);
  useEffect(() => {
    const onResize = () => setH(calc());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return h;
}

export default function ProgressPage() {
  const { user } = useAuth();
  const { isGameMode } = useMode();
  const showXp = isGameMode; // Focus Mode has no XP
  const [range, setRange] = useState('weekly');
  const [chartType, setChartType] = useState('bar');
  const [data, setData] = useState(null);
  const chartHeight = useChartHeight();
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      if (range === 'daily') {
        const now = new Date();
        const today = localDateStr(now);
        const [{ data: log }, { data: comps }] = await Promise.all([
          supabase.from('daily_logs').select('*').eq('user_id', user.id).eq('log_date', today).maybeSingle(),
          // Only genuinely completed sessions — abandoned Focus sessions are
          // stored as status='failed' and must not count as done.
          supabase.from('habit_completions').select('habits(time_of_day, difficulty)')
            .eq('user_id', user.id).eq('completed_date', today).eq('status', 'completed'),
        ]);
        const slot = {
          morning: { completed: 0, xp: 0, gems: 0 },
          afternoon: { completed: 0, xp: 0, gems: 0 },
          night: { completed: 0, xp: 0, gems: 0 },
        };
        (comps || []).forEach(c => {
          const t = c.habits?.time_of_day;
          if (!t || !slot[t]) return;
          const r = REWARD[c.habits?.difficulty] || { xp: 0, gems: 0 };
          slot[t].completed += 1; slot[t].xp += r.xp; slot[t].gems += r.gems;
        });
        const logXp = log?.xp_earned_today ?? 0;
        const logGems = log?.gems_earned_today ?? 0;
        const slotXp = slot.morning.xp + slot.afternoon.xp + slot.night.xp;
        const slotGems = slot.morning.gems + slot.afternoon.gems + slot.night.gems;
        setData({
          periodLabel: `Today · ${fmtDay(now)}`,
          xp_earned_today: logXp,
          gems_earned_today: logGems,
          completed_habits: Array.isArray(log?.habits_completed) ? log.habits_completed.length : (comps?.length ?? 0),
          slotsApprox: slotXp !== logXp || slotGems !== logGems,
          morning: slot.morning,
          afternoon: slot.afternoon,
          night: slot.night,
        });
      } else if (range === 'weekly') {
        // Last 7 local days, one bar per day (oldest -> newest, left -> right)
        const days = 7;
        const now = new Date();
        const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1));
        const startStr = localDateStr(start);
        const todayStr = localDateStr(now);

        const { data: logs, error } = await supabase
          .from('daily_logs')
          .select('*')
          .eq('user_id', user.id)
          .gte('log_date', startStr)
          .lte('log_date', todayStr);
        if (error) throw error;

        const byDate = {};
        (logs || []).forEach(l => { byDate[l.log_date] = l; });

        const daily_data = [];
        let total_xp = 0, total_gems = 0, total_tasks = 0;
        for (let i = 0; i < days; i++) {
          const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
          const l = byDate[localDateStr(d)];
          const xp = l?.xp_earned_today ?? 0;
          const gems = l?.gems_earned_today ?? 0;
          const completed = Array.isArray(l?.habits_completed) ? l.habits_completed.length : 0;
          total_xp += xp; total_gems += gems; total_tasks += completed;
          daily_data.push({ day: d.toLocaleDateString('en-US', { weekday: 'short' }), xp, gems, completed });
        }
        setData({ periodLabel: `Last 7 days · ${fmtDay(start)} – ${fmtDay(now)}`, total_xp, total_gems, total_tasks, daily_data });
      } else {
        // Monthly: last 6 calendar months (current month is partial), one bar per month
        const MONTHS = 6;
        const now = new Date();
        const start = new Date(now.getFullYear(), now.getMonth() - (MONTHS - 1), 1);
        const startStr = localDateStr(start);
        const todayStr = localDateStr(now);

        const { data: logs, error } = await supabase
          .from('daily_logs')
          .select('*')
          .eq('user_id', user.id)
          .gte('log_date', startStr)
          .lte('log_date', todayStr);
        if (error) throw error;

        // Aggregate each day's log into its calendar month (YYYY-MM)
        const byMonth = {};
        (logs || []).forEach(l => {
          const key = String(l.log_date).slice(0, 7);
          if (!byMonth[key]) byMonth[key] = { xp: 0, gems: 0, tasks: 0 };
          byMonth[key].xp += l.xp_earned_today ?? 0;
          byMonth[key].gems += l.gems_earned_today ?? 0;
          byMonth[key].tasks += Array.isArray(l.habits_completed) ? l.habits_completed.length : 0;
        });

        const daily_data = [];
        let total_xp = 0, total_gems = 0, total_tasks = 0;
        for (let i = 0; i < MONTHS; i++) {
          const d = new Date(start.getFullYear(), start.getMonth() + i, 1);
          const key = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
          const b = byMonth[key] || { xp: 0, gems: 0, tasks: 0 };
          total_xp += b.xp; total_gems += b.gems; total_tasks += b.tasks;
          daily_data.push({ day: d.toLocaleDateString('en-US', { month: 'short' }), xp: b.xp, gems: b.gems, completed: b.tasks });
        }
        const startLabel = start.toLocaleDateString('en-US', { month: 'short' });
        const endLabel = now.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        setData({ periodLabel: `Last 6 months · ${startLabel} – ${endLabel}`, total_xp, total_gems, total_tasks, daily_data });
      }
    } catch (e) {
      console.error('Failed to fetch progress', e);
    } finally {
      setLoading(false);
    }
  }, [range, user?.id]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const gemsEarned = range === 'daily' ? (data?.gems_earned_today ?? 0) : (data?.total_gems ?? 0);
  const xpEarned = range === 'daily' ? (data?.xp_earned_today ?? 0) : (data?.total_xp ?? 0);
  const tasksDone = range === 'daily' ? (data?.completed_habits ?? 0) : (data?.total_tasks ?? 0);

  // Slot chart uses each habit's real difficulty rewards (not a flat 25/10).
  const slotRow = (name, s) => ({ name, xp: s?.xp ?? 0, gems: s?.gems ?? 0, tasks: s?.completed ?? 0 });
  const chartData = range === 'daily'
    ? [slotRow('Morning', data?.morning), slotRow('Afternoon', data?.afternoon), slotRow('Night', data?.night)]
    : (data?.daily_data ?? []).map(d => ({
        name: d.day,
        xp: d.xp,
        gems: d.gems ?? 0,
        tasks: d.completed,
      }));

  return (
    <div className="min-h-screen p-4 sm:p-6 lg:p-8 pb-24 md:pb-8" data-testid="progress-page">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-xl sm:text-2xl font-display font-extrabold text-[color:var(--gm-ink)] tracking-[-0.01em] mb-3 sm:mb-5">Progress</h1>

        {/* Time Range Toggle — active pill is solid cyan (Home hero accent) */}
        <div className="inline-flex items-center gap-2 mb-4 sm:mb-6" data-testid="range-toggle">
          {['daily', 'weekly', 'monthly'].map(r => (
            <button key={r} onClick={() => setRange(r)}
              className={`relative px-4 py-2 rounded-full font-label text-[15px] capitalize transition-colors duration-500 ${
                range === r ? 'text-[#2B3A06]' : 'text-[color:var(--gm-muted)] hover:text-[color:var(--gm-ink)]'
              }`} data-testid={`range-${r}`}>
              {range === r && <motion.span layoutId="progress-range-pill" className="absolute inset-0 rounded-full bg-[#D4F36B]" transition={SPRING} />}
              <span className="relative">{r}</span>
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 text-[color:var(--gm-muted)] animate-spin" /></div>
        ) : (
          <>
            {/* Stat Cards — solid metric-identity surfaces (cyan / purple / lime) */}
            <p className="font-label text-[12px] font-bold uppercase tracking-[0.08em] text-[color:var(--gm-muted)] mb-2 sm:mb-3" data-testid="period-label">{data?.periodLabel}</p>
            <motion.div key={range} variants={staggerParent(0.08, 0)} initial="hidden" animate="show"
              className={`grid ${showXp ? 'grid-cols-3' : 'grid-cols-2'} gap-3 sm:gap-4 mb-4 sm:mb-6`} data-testid="stat-cards">
              <motion.div variants={fadeUp}><StatCard icon={<Gem className="w-5 h-5" />} value={gemsEarned} label="Gems Earned" tone={METRIC.gems} /></motion.div>
              {showXp && <motion.div variants={fadeUp}><StatCard icon={<Zap className="w-5 h-5" />} value={xpEarned} label="XP Earned" tone={METRIC.xp} /></motion.div>}
              <motion.div variants={fadeUp}><StatCard icon={<CheckSquare className="w-5 h-5" />} value={tasksDone} label="Tasks Done" tone={METRIC.tasks} /></motion.div>
            </motion.div>

            {/* Chart Type Toolbar — active pill is solid lime (success accent) */}
            <div className="flex items-center gap-1 mb-3 sm:mb-4" data-testid="chart-toolbar">
              {CHART_TYPES.map(({ id, icon: Icon, label }) => (
                <button key={id} onClick={() => setChartType(id)} title={label}
                  className={`relative p-2.5 rounded-full transition-colors duration-500 ${
                    chartType === id ? 'text-[#2B3A06]' : 'text-[color:var(--gm-muted)] hover:text-[color:var(--gm-ink)]'
                  }`} data-testid={`chart-${id}`}>
                  {chartType === id && <motion.span layoutId="progress-chart-pill" className="absolute inset-0 rounded-full bg-[#D4F36B]" transition={SPRING} />}
                  <Icon className="relative w-5 h-5" />
                </button>
              ))}
            </div>

            {/* Chart */}
            <div className="rounded-2xl bg-[color:var(--gm-card)] p-3 sm:p-5" data-testid="progress-chart">
              <AnimatePresence mode="wait">
                <motion.div key={chartType}
                  initial={{ opacity: 0, scale: 0.94, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: -8 }} transition={{ duration: 0.5, ease: EASE }}>
                  <ChartRenderer type={chartType} data={chartData} showXp={showXp} height={chartHeight} />
                </motion.div>
              </AnimatePresence>
            </div>
            {range === 'daily' && data?.slotsApprox && (
              <p className="mt-3 text-xs text-[color:var(--gm-muted)]" data-testid="slot-note">
                Time-of-day bars use each habit's base rewards; boosts and level-up bonuses are only in the totals above.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon, value, label, tone }) {
  return (
    <div className="rounded-2xl p-3 sm:p-5 text-center" style={{ backgroundColor: tone.surface }} data-testid={`stat-${label.toLowerCase().replace(/\s/g, '-')}`}>
      <div className="flex justify-center mb-1.5 sm:mb-2" style={{ color: tone.ink }}>{icon}</div>
      <p className="text-2xl sm:text-4xl font-display font-black leading-none tracking-[-0.02em] tabular-nums" style={{ color: tone.ink }}>{value}</p>
      <p className="mt-1.5 sm:mt-2 font-label text-[11px] sm:text-[13px] font-bold uppercase tracking-[0.08em]" style={{ color: tone.ink, opacity: 0.72 }}>{label}</p>
    </div>
  );
}

function xAxisProps(c) {
  // Every category has few enough ticks (3 daily / 7 weekly / 6 monthly) to show all labels
  return {
    dataKey: 'name',
    stroke: c.muted,
    tick: { fill: c.muted, fontSize: 11, fontFamily: 'Figtree, sans-serif' },
    tickLine: false,
    axisLine: false,
    interval: 0,
  };
}

function yAxisProps(c) {
  return {
    stroke: c.muted,
    tick: { fill: c.muted, fontSize: 11, fontFamily: 'Figtree, sans-serif' },
    tickLine: false,
    axisLine: false,
    allowDecimals: false,
  };
}

function tooltipProps(c) {
  return {
    contentStyle: { background: c.card, border: 'none', borderRadius: 12, color: c.ink, boxShadow: 'none' },
    labelStyle: { color: c.muted, fontFamily: 'Figtree, sans-serif', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.08em' },
    itemStyle: { color: c.ink },
    cursor: { fill: c.track, opacity: 0.4 },
  };
}

function EmptyChart({ height = 260 }) {
  return (
    <div className="flex flex-col items-center justify-center text-center" style={{ height }} data-testid="chart-empty">
      <p className="text-sm text-[color:var(--gm-muted)]">No activity in this period yet</p>
      <p className="text-xs text-[color:var(--gm-muted)] opacity-70 mt-1">Complete habits to see your progress here.</p>
    </div>
  );
}

function ChartRenderer({ type, data, showXp = true, height = 260 }) {
  const c = themedChartColors();
  const xProps = xAxisProps(c);
  const yProps = yAxisProps(c);
  const tProps = tooltipProps(c);

  // Data marks use the fixed metric identity (matches the stat tiles).
  const XP = METRIC.xp.surface, GEMS = METRIC.gems.surface, TASKS = METRIC.tasks.surface;

  const hasData = Array.isArray(data) && data.some(d => (showXp ? (d.xp || 0) : 0) + (d.gems || 0) + (d.tasks || 0) > 0);
  if (!hasData) return <EmptyChart height={height} />;

  if (type === 'pie') {
    const pieData = [
      { name: 'Gems', value: data.reduce((s, d) => s + d.gems, 0), fill: GEMS },
      ...(showXp ? [{ name: 'XP', value: data.reduce((s, d) => s + d.xp, 0), fill: XP }] : []),
      { name: 'Tasks', value: data.reduce((s, d) => s + d.tasks, 0), fill: TASKS },
    ].filter(d => d.value > 0);
    return (
      <ResponsiveContainer width="100%" height={height}>
        <PieChart>
          <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, value }) => `${name}: ${value}`}>
            {pieData.map((e, i) => <Cell key={i} fill={e.fill} />)}
          </Pie>
          <Tooltip {...tProps} />
        </PieChart>
      </ResponsiveContainer>
    );
  }

  if (type === 'line') {
    return (
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke={c.track} />
          <XAxis {...xProps} />
          <YAxis {...yProps} />
          <Tooltip {...tProps} />
          {showXp && <Line type="monotone" dataKey="xp" stroke={XP} strokeWidth={2} dot={{ fill: XP, r: 3 }} activeDot={{ r: 5 }} name="XP" />}
          <Line type="monotone" dataKey="gems" stroke={GEMS} strokeWidth={2} dot={{ fill: GEMS, r: 3 }} activeDot={{ r: 5 }} name="Gems" />
          <Line type="monotone" dataKey="tasks" stroke={TASKS} strokeWidth={2} dot={{ fill: TASKS, r: 3 }} activeDot={{ r: 5 }} name="Tasks" />
        </LineChart>
      </ResponsiveContainer>
    );
  }

  if (type === 'area') {
    return (
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={data}>
          <defs>
            <linearGradient id="areaXp" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={XP} stopOpacity={0.35} />
              <stop offset="100%" stopColor={XP} stopOpacity={0} />
            </linearGradient>
            <linearGradient id="areaGems" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={GEMS} stopOpacity={0.35} />
              <stop offset="100%" stopColor={GEMS} stopOpacity={0} />
            </linearGradient>
            <linearGradient id="areaTasks" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={TASKS} stopOpacity={0.35} />
              <stop offset="100%" stopColor={TASKS} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={c.track} />
          <XAxis {...xProps} />
          <YAxis {...yProps} />
          <Tooltip {...tProps} />
          {showXp && <Area type="monotone" dataKey="xp" fill="url(#areaXp)" stroke={XP} strokeWidth={2} name="XP" />}
          <Area type="monotone" dataKey="gems" fill="url(#areaGems)" stroke={GEMS} strokeWidth={2} name="Gems" />
          <Area type="monotone" dataKey="tasks" fill="url(#areaTasks)" stroke={TASKS} strokeWidth={2} name="Tasks" />
        </AreaChart>
      </ResponsiveContainer>
    );
  }

  if (type === 'column') {
    return (
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} barCategoryGap="20%">
          <XAxis {...xProps} />
          <YAxis {...yProps} />
          <Tooltip {...tProps} />
          {showXp && <Bar dataKey="xp" fill={XP} radius={[8, 8, 0, 0]} name="XP" />}
          <Bar dataKey="gems" fill={GEMS} radius={[8, 8, 0, 0]} name="Gems" />
          <Bar dataKey="tasks" fill={TASKS} radius={[8, 8, 0, 0]} name="Tasks" />
        </BarChart>
      </ResponsiveContainer>
    );
  }

  // Default: bar
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data}>
        <XAxis {...xProps} />
        <YAxis {...yProps} />
        <Tooltip {...tProps} />
        {showXp && <Bar dataKey="xp" fill={XP} radius={[8, 8, 0, 0]} name="XP" />}
        <Bar dataKey="gems" fill={GEMS} radius={[8, 8, 0, 0]} name="Gems" />
        <Bar dataKey="tasks" fill={TASKS} radius={[8, 8, 0, 0]} name="Tasks" />
      </BarChart>
    </ResponsiveContainer>
  );
}
