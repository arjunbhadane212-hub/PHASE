import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useMode } from '../contexts/ModeContext';
import { supabase } from '../lib/supabaseClient';
import { SPRING, EASE } from '../lib/motion';
import ProgressView from '../components/progress/ProgressView';

// Dates are the user's LOCAL calendar days — the same ones complete_habit is
// given (p_client_date) and Home uses — never UTC, or a day boundary shifts by
// the user's UTC offset.
const pad2 = (n) => String(n).padStart(2, '0');
const localDateStr = (d = new Date()) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const fmtDay = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

// Base per-completion rewards by difficulty (mirrors complete_habit).
const REWARD = { easy: { xp: 10, gems: 5 }, medium: { xp: 25, gems: 10 }, hard: { xp: 50, gems: 20 } };

const logXp = (l) => l?.xp_earned_today ?? 0;
const logGems = (l) => l?.gems_earned_today ?? 0;
const logTasks = (l) => (Array.isArray(l?.habits_completed) ? l.habits_completed.length : 0);
const isActive = (row) => (row.xp || 0) + (row.gems || 0) + (row.tasks || 0) > 0;
const sumRows = (rows) => rows.reduce(
  (a, r) => ({ xp: a.xp + (r.xp || 0), gems: a.gems + (r.gems || 0), tasks: a.tasks + (r.tasks || 0) }),
  { xp: 0, gems: 0, tasks: 0 },
);
const bestOf = (rows) => rows.reduce((best, r) => (r.tasks > (best?.tasks ?? 0) ? r : best), null);

export default function ProgressPage() {
  const { user } = useAuth();
  const { isGameMode } = useMode();
  const [range, setRange] = useState('weekly');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const now = new Date();

      if (range === 'daily') {
        // Today's three time-of-day slots + yesterday's totals (for the delta).
        const today = localDateStr(now);
        const yday = localDateStr(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
        const [{ data: log }, { data: comps }, { data: ylog }] = await Promise.all([
          supabase.from('daily_logs').select('*').eq('user_id', user.id).eq('log_date', today).maybeSingle(),
          // Only genuinely completed sessions — abandoned Focus sessions are
          // stored as status='failed' and must not count as done.
          supabase.from('habit_completions').select('habits(time_of_day, difficulty)')
            .eq('user_id', user.id).eq('completed_date', today).eq('status', 'completed'),
          supabase.from('daily_logs').select('*').eq('user_id', user.id).eq('log_date', yday).maybeSingle(),
        ]);
        const slot = {
          Morning: { name: 'Morning', xp: 0, gems: 0, tasks: 0 },
          Afternoon: { name: 'Afternoon', xp: 0, gems: 0, tasks: 0 },
          Night: { name: 'Night', xp: 0, gems: 0, tasks: 0 },
        };
        const KEY = { morning: 'Morning', afternoon: 'Afternoon', night: 'Night' };
        (comps || []).forEach(c => {
          const k = KEY[c.habits?.time_of_day];
          if (!k) return;
          const r = REWARD[c.habits?.difficulty] || { xp: 0, gems: 0 };
          slot[k].tasks += 1; slot[k].xp += r.xp; slot[k].gems += r.gems;
        });
        const chartData = [slot.Morning, slot.Afternoon, slot.Night];
        // Trust the log totals for the headline numbers (they include boosts).
        const totals = { xp: logXp(log), gems: logGems(log), tasks: logTasks(log) };
        const slotTotals = sumRows(chartData);
        setData({
          periodLabel: 'Today', periodSub: fmtDay(now),
          chartData, totals, prev: { xp: logXp(ylog), gems: logGems(ylog), tasks: logTasks(ylog) },
          totalUnits: 3, unitNoun: 'slot',
          activeUnits: chartData.filter(isActive).length,
          prevActiveUnits: null,
          bestDay: bestOf(chartData),
          slotsApprox: slotTotals.xp !== totals.xp || slotTotals.gems !== totals.gems,
        });
      } else if (range === 'weekly') {
        // Fetch 14 days so this week and last week come from one query.
        const windowDays = 7;
        const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (windowDays * 2 - 1));
        const { data: logs, error } = await supabase
          .from('daily_logs').select('*').eq('user_id', user.id)
          .gte('log_date', localDateStr(start)).lte('log_date', localDateStr(now));
        if (error) throw error;
        const byDate = {};
        (logs || []).forEach(l => { byDate[l.log_date] = l; });

        const build = (offsetDays) => {
          const rows = [];
          for (let i = 0; i < windowDays; i++) {
            const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (windowDays - 1) - offsetDays + i);
            const l = byDate[localDateStr(d)];
            rows.push({ name: d.toLocaleDateString('en-US', { weekday: 'short' }), xp: logXp(l), gems: logGems(l), tasks: logTasks(l) });
          }
          return rows;
        };
        const cur = build(0), prevRows = build(windowDays);
        const startThis = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (windowDays - 1));
        setData({
          periodLabel: 'This week', periodSub: `${fmtDay(startThis)} – ${fmtDay(now)}`,
          chartData: cur, totals: sumRows(cur), prev: sumRows(prevRows),
          totalUnits: windowDays, unitNoun: 'day',
          activeUnits: cur.filter(isActive).length,
          prevActiveUnits: prevRows.filter(isActive).length,
          bestDay: bestOf(cur), slotsApprox: false,
        });
      } else {
        // Monthly: last 6 months vs the 6 before — fetch 12 months in one query.
        const windowMonths = 6;
        const start = new Date(now.getFullYear(), now.getMonth() - (windowMonths * 2 - 1), 1);
        const { data: logs, error } = await supabase
          .from('daily_logs').select('*').eq('user_id', user.id)
          .gte('log_date', localDateStr(start)).lte('log_date', localDateStr(now));
        if (error) throw error;
        const byMonth = {};
        (logs || []).forEach(l => {
          const key = String(l.log_date).slice(0, 7);
          if (!byMonth[key]) byMonth[key] = { xp: 0, gems: 0, tasks: 0 };
          byMonth[key].xp += logXp(l); byMonth[key].gems += logGems(l); byMonth[key].tasks += logTasks(l);
        });
        const build = (offsetMonths) => {
          const rows = [];
          for (let i = 0; i < windowMonths; i++) {
            const d = new Date(now.getFullYear(), now.getMonth() - (windowMonths - 1) - offsetMonths + i, 1);
            const key = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
            const b = byMonth[key] || { xp: 0, gems: 0, tasks: 0 };
            rows.push({ name: d.toLocaleDateString('en-US', { month: 'short' }), ...b });
          }
          return rows;
        };
        const cur = build(0), prevRows = build(windowMonths);
        const startThis = new Date(now.getFullYear(), now.getMonth() - (windowMonths - 1), 1);
        setData({
          periodLabel: 'Last 6 months',
          periodSub: `${startThis.toLocaleDateString('en-US', { month: 'short' })} – ${now.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`,
          chartData: cur, totals: sumRows(cur), prev: sumRows(prevRows),
          totalUnits: windowMonths, unitNoun: 'month',
          activeUnits: cur.filter(isActive).length,
          prevActiveUnits: prevRows.filter(isActive).length,
          bestDay: bestOf(cur), slotsApprox: false,
        });
      }
    } catch (e) {
      console.error('Failed to fetch progress', e);
    } finally {
      setLoading(false);
    }
  }, [range, user?.id]);

  useEffect(() => { fetchData(); }, [fetchData]);

  return (
    <ProgressView
      mode={isGameMode ? 'game' : 'focus'}
      range={range}
      onRangeChange={setRange}
      loading={loading}
      data={data}
      SPRING={SPRING}
      EASE={EASE}
    />
  );
}
