import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Volume2, VolumeX } from './icons';
import { fireRoast } from './RoastNotification';
import { toast } from 'sonner';
import { supabase } from '../lib/supabaseClient';
import { drainTitleUnlocks } from './profile/TitleUnlockToast';
import { useAuth } from '../contexts/AuthContext';
import { getAura, hexA, DEFAULT_GRACE_MS } from '../data/focusAuras';
import { createSoundEngine, getSound } from '../data/focusSounds';
import FullscreenPortal from './FullscreenPortal';

// One line is chosen at random when a session mounts and held for the whole
// session (see the useState(() => ...) below — random-once, not per-tick).
const ACTIVE_LINES = [
  "You're in it. Nothing else needs you right now.",
  "This is the work. Everything else can wait.",
  "Stay here. The focus is the whole point.",
  "One block, one thing. This is how it gets built.",
  "Nothing outside this timer needs you.",
  "You showed up. Now just stay.",
  "Deep work is rare — and you're doing it.",
  "The distractions will still be there. Let them wait.",
];

const COMPLETE_LINES = [
  "That's a real block of deep work. Most people never protect their time like that.",
  "You gave something your full attention. That's rarer than it sounds.",
  "Time you'll never wonder where it went.",
  "This is how the big things get done — one block at a time.",
  "You chose focus over everything else pulling at you. That counts.",
  "Another block behind you. This is what momentum looks like.",
  "Most people can't sit with one thing this long. You just did.",
  "Come back and do it again tomorrow.",
];

export default function FocusSession({ habit, duration, onComplete, onAbandon }) {
  const { user } = useAuth();
  const aura = getAura(user?.equipped_focus_aura);
  // Grace Extender (shop_items category 'focus_boost'): the highest tier owned
  // raises the tab-switch grace window below from the 3s default. Fetched once
  // on mount; the tab-switch effect reads it via a ref so a late-arriving value
  // doesn't force that effect to re-subscribe mid-session.
  const graceMsRef = useRef(DEFAULT_GRACE_MS);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await supabase
          .from('user_inventory')
          .select('quantity, shop_items!inner(key, metadata, category)')
          .eq('shop_items.category', 'focus_boost')
          .gt('quantity', 0);
        const best = (data || []).reduce((max, row) => {
          const ms = row.shop_items?.metadata?.grace_ms;
          return typeof ms === 'number' && ms > max ? ms : max;
        }, DEFAULT_GRACE_MS);
        if (!cancelled) graceMsRef.current = best;
      } catch { /* keep default */ }
    })();
    return () => { cancelled = true; };
  }, []);

  // Session Sound (shop_items category 'focus_sound'): ambient audio for the
  // active session only. Fades in on mount, fades out when the session
  // completes, is abandoned (unmount) or the sound is muted.
  const soundKey = user?.equipped_focus_sound || null;
  const hasSound = !!getSound(soundKey);
  const [soundMuted, setSoundMuted] = useState(false);
  const soundRef = useRef(null);
  useEffect(() => {
    if (!hasSound) return undefined;
    const engine = createSoundEngine(soundKey);
    soundRef.current = engine;
    engine?.start();
    return () => { engine?.stop(); soundRef.current = null; };
  }, [soundKey, hasSound]);
  useEffect(() => { soundRef.current?.setMuted(soundMuted); }, [soundMuted]);

  const totalSeconds = duration * 60;
  const startTimeRef = useRef(Date.now());
  // Wall-clock derived state — never tick-based, immune to tab/app
  // backgrounding throttling. We recompute from (now - start) every interval.
  const [now, setNow] = useState(() => Date.now());
  const [showAbandonModal, setShowAbandonModal] = useState(false);
  const [abandoning, setAbandoning] = useState(false);
  // Random-once: pick a motivational line index when the session mounts and
  // keep it for the whole session (lazy initializer, so it does not re-roll
  // on every tick re-render). Same index drives the active + completion lines.
  const [lineIndex] = useState(() => Math.floor(Math.random() * ACTIVE_LINES.length));
  // Random-once: pick ONE of the 5 full-screen timer styles for this session,
  // held for the whole session (same lazy-initializer pattern as lineIndex).
  const [styleIdx] = useState(() => Math.floor(Math.random() * 5));
  // Guards for the tab-switch penalty (see the visibility effect below).
  const penalizedRef = useRef(false);
  const showModalRef = useRef(false);
  useEffect(() => { showModalRef.current = showAbandonModal; }, [showAbandonModal]);

  const habitId = habit.habit_id ?? habit.id;

  // The session row. Until Oct 2026 the timer was purely client-side and
  // nothing was written down, which is why "hours tracked" had no source of
  // truth and the hours titles could never unlock. Now a session is a real row
  // and its duration is measured SERVER-SIDE from started_at/ended_at -- this
  // component never tells the server how long it ran.
  const sessionIdRef = useRef(null);
  const creditedRef = useRef(false);
  // `sessionReady` exists so the crediting effect below re-runs if the row
  // arrives AFTER the clock has already hit zero -- on a short session over a
  // slow connection the ref alone would still be null at that moment and the
  // session would silently never be credited. The ref is what the abandon
  // handlers read, since those fire from callbacks, not from render.
  const [sessionReady, setSessionReady] = useState(false);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await supabase.rpc('start_focus_session', {
          p_habit_id: habitId, p_planned_minutes: duration,
        });
        if (cancelled) return;
        sessionIdRef.current = data?.session_id ?? null;
        if (sessionIdRef.current) setSessionReady(true);
      } catch { /* a missing row only costs hours credit, never the session */ }
    })();
    return () => { cancelled = true; };
  }, [habitId, duration]);

  const elapsed = Math.min(totalSeconds, Math.floor((now - startTimeRef.current) / 1000));
  const secondsLeft = Math.max(0, totalSeconds - elapsed);
  const completed = elapsed >= totalSeconds;
  useEffect(() => { if (completed) soundRef.current?.stop(); }, [completed]);

  // Credit the session the instant the clock hits zero, NOT when the user taps
  // Back -- they may never tap it, and the work is already done. The ref guards
  // against the effect re-running; the RPC is idempotent regardless.
  useEffect(() => {
    if (!completed || !sessionReady || creditedRef.current || !sessionIdRef.current) return;
    creditedRef.current = true;
    (async () => {
      try {
        const { data } = await supabase.rpc('complete_focus_session', {
          p_session_id: sessionIdRef.current,
        });
        if (data?.newly_unlocked?.length) drainTitleUnlocks();
      } catch { /* ignore -- the session still ended for the user */ }
    })();
  }, [completed, sessionReady]);

  // Single tick loop. setInterval is throttled when backgrounded but our state
  // is derived from Date.now() so resuming always shows the correct value.
  useEffect(() => {
    if (completed) return undefined;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [completed]);

  // Page Visibility API (recompute): when the tab returns to the foreground,
  // force an immediate recompute so the wall-clock timer catches up. This is
  // separate from the penalty handler below and only refreshes the display.
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'visible') {
        setNow(Date.now());
      }
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('focus', onVis);
    window.addEventListener('pageshow', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('focus', onVis);
      window.removeEventListener('pageshow', onVis);
    };
  }, []);

  // Tab-switch / focus-loss penalty (section 5d). Leaving the tab while the
  // timer runs is treated as WORSE than a deliberate abandon: the timer stops,
  // the habit fails, and a larger gem penalty applies — automatically, with no
  // confirmation modal (the point is that walking away gets punished).
  useEffect(() => {
    // Tunable: brief flickers (an OS notification stealing focus for an instant,
    // a quick accidental alt-tab) shouldn't cost gems. Mirrors game_config
    // focus_tab_switch_grace_seconds on the server. Defaults to 3s; a purchased
    // Grace Extender (see graceMsRef above) raises it.
    let graceTimer = null;
    const clearGrace = () => { if (graceTimer) { clearTimeout(graceTimer); graceTimer = null; } };
    // True once the wall-clock timer has already reached zero.
    const naturallyDone = () => Date.now() - startTimeRef.current >= totalSeconds * 1000;

    const penalize = async () => {
      graceTimer = null;
      if (penalizedRef.current) return;   // already penalized, or a manual abandon is running
      if (showModalRef.current) return;   // resolving via the manual confirm modal instead
      if (!document.hidden) return;       // returned during the grace window
      if (naturallyDone()) return;        // session already finished — don't punish success
      penalizedRef.current = true;
      try {
        const { data: pen } = await supabase.rpc('abandon_focus_session', {
          p_habit_id: habitId, p_reason: 'tab_switch',
        });
        if (sessionIdRef.current) {
          await supabase.rpc('close_focus_session', { p_session_id: sessionIdRef.current });
        }
        const { data } = await supabase.rpc('check_roast', { p_event: 'tab_switch' });
        if (data?.roast) setTimeout(() => fireRoast(data.roast), 300);
        toast(`You left the tab — session ended · -${pen?.penalty ?? 45} gems`);
      } catch { /* ignore */ }
      onAbandon();
    };

    const onHiddenChange = () => {
      if (document.hidden) {
        if (penalizedRef.current || showModalRef.current || naturallyDone()) return;
        clearGrace();
        graceTimer = setTimeout(penalize, graceMsRef.current);
      } else {
        clearGrace();
      }
    };

    document.addEventListener('visibilitychange', onHiddenChange);
    return () => {
      clearGrace();
      document.removeEventListener('visibilitychange', onHiddenChange);
    };
  }, [habitId, totalSeconds, onAbandon]);

  // Update page title with timer; restore whatever the title was on unmount.
  const originalTitleRef = useRef(document.title);
  useEffect(() => {
    const mins = Math.floor(secondsLeft / 60);
    const secs = secondsLeft % 60;
    document.title = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')} — ${habit.habit_name}`;
  }, [secondsLeft, habit.habit_name]);
  useEffect(() => {
    const original = originalTitleRef.current;
    return () => { document.title = original; };
  }, []);

  // Session complete: the completion screen now persists until the user taps
  // "Back" (which calls onComplete). No auto-advance — a finished
  // deep-work block deserves to be seen, not flashed past.

  const handleAbandon = useCallback(async () => {
    setAbandoning(true);
    // Block the tab-switch handler from also firing if the tab loses focus
    // while this confirmed-abandon flow is resolving.
    penalizedRef.current = true;
    let penalty = 30;
    try {
      // Confirmed abandonment penalty (now live, per section 5c): deduct gems,
      // fail the habit, consume a Streak Shield if active (else break streak).
      const { data: pen } = await supabase.rpc('abandon_focus_session', {
        p_habit_id: habitId, p_reason: 'abandon',
      });
      // Abandoned sessions credit ZERO hours -- crediting partial time would
      // make start-abandon-repeat a faster route to an hours title than
      // actually sitting the sessions.
      if (sessionIdRef.current) {
        await supabase.rpc('close_focus_session', { p_session_id: sessionIdRef.current });
      }
      if (pen?.penalty != null) penalty = pen.penalty;
      // Roast within 5s — copy/timing already tuned, left as-is.
      const { data } = await supabase.rpc('check_roast', { p_event: 'abandon' });
      if (data?.roast) {
        setTimeout(() => fireRoast(data.roast), 500);
      }
    } catch { /* ignore */ }
    toast(`Session abandoned · -${penalty} gems`);
    onAbandon();
  }, [habitId, onAbandon]);

  // Build timer display string. Supports H:MM:SS for hour-long sessions.
  const hours = Math.floor(secondsLeft / 3600);
  const mins = Math.floor((secondsLeft % 3600) / 60);
  const secs = secondsLeft % 60;
  const timerStr = hours > 0
    ? `${hours}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
    : `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const charCount = timerStr.length;

  const progress = secondsLeft / totalSeconds;
  const circumference = 2 * Math.PI * 120;
  const strokeOffset = circumference * (1 - progress);

  // Completion screen — persists until the user taps "Back".
  if (completed) {
    // Stats are wired only from data this component actually holds: `duration`
    // (the session length) and the `habit` prop's real columns — xp_value (the
    // XP this habit awards, set at creation) and current_streak (the per-habit
    // streak already shown on the Home card). Any missing field is dropped
    // rather than faked, so the row never shows an invented number.
    const stats = [{ value: duration, label: 'Minutes' }];
    if (habit.xp_value != null) stats.push({ value: `+${habit.xp_value}`, label: 'XP' });
    if (habit.current_streak != null) stats.push({ value: habit.current_streak, label: 'Streak' });

    return (
      <FullscreenPortal>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="screen-fit z-[9999]"
        style={{ backgroundColor: '#D4F36B' }}
        data-testid="session-complete"
      >
        <div className="screen-fit-inner text-center">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
          className="w-16 h-16 rounded-[20px] flex items-center justify-center mb-6 flex-none"
          style={{ background: '#2B3A06' }}
        >
          <Check className="w-[30px] h-[30px] text-[#D4F36B]" strokeWidth={3} />
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="text-[26px] text-[#0F1210] text-center"
          style={{ fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 900, letterSpacing: '-0.01em' }}
        >
          {duration} minutes, done.
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="text-sm text-center mt-3 max-w-[280px]"
          style={{ fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 500, color: 'rgba(15,18,16,0.75)' }}
        >
          {COMPLETE_LINES[lineIndex]}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="flex items-start justify-center mt-8"
          style={{ gap: '28px' }}
        >
          {stats.map((s) => (
            <div key={s.label} className="flex flex-col items-center">
              <span
                className="text-[25px] text-[#0F1210] leading-none"
                style={{ fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 900 }}
              >
                {s.value}
              </span>
              <span
                className="text-[11px] uppercase mt-1.5"
                style={{ fontFamily: "'Bricolage Grotesque', sans-serif", letterSpacing: '0.1em', color: 'rgba(15,18,16,0.65)' }}
              >
                {s.label}
              </span>
            </div>
          ))}
        </motion.div>

        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          onClick={onComplete}
          className="mt-10 rounded-[14px] bg-[#0F1210] text-[#D4F36B]"
          style={{ fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 700, padding: '15px 28px' }}
          data-testid="back-to-phase-btn"
        >
          Back
        </motion.button>
        </div>
      </motion.div>
      </FullscreenPortal>
    );
  }

  // Shared number + label, reused by every timer style. The number keeps its
  // data-testid and the responsive font-size calc (driven by the --circle-size
  // / --digit-chars vars set on each style's container).
  const renderNumber = (color, extra = {}) => (
    <span
      className="font-black leading-none select-none"
      style={{
        fontFamily: "'Bricolage Grotesque', sans-serif",
        fontVariantNumeric: 'tabular-nums',
        letterSpacing: '-0.02em',
        color,
        fontSize: `calc(var(--circle-size) * 0.668 / (var(--digit-chars) * 0.55))`,
        maxWidth: 'calc(var(--circle-size) * 0.668)',
        textShadow: '0 1px 0 rgba(255,255,255,0.3)',
        willChange: 'transform',
        ...extra,
      }}
      data-testid="session-timer"
    >
      {timerStr}
    </span>
  );
  const renderRemaining = (color = aura.ink, opacity = 0.65) => (
    <span
      className="uppercase"
      style={{
        fontFamily: "'Bricolage Grotesque', sans-serif",
        fontSize: '11px',
        fontWeight: 700,
        letterSpacing: '0.15em',
        color,
        opacity,
        marginTop: '10px',
      }}
    >
      Remaining
    </span>
  );

  // CSS vars for the responsive number calc, per container size.
  const numberVars = (size) => ({ '--circle-size': size, '--digit-chars': charCount });

  let timerVisual;
  if (styleIdx === 1) {
    // Style 1 — Giant Number + chunky bar.
    timerVisual = (
      <div className="flex flex-col items-center w-full">
        <span
          className="font-black leading-none select-none text-center"
          style={{
            fontFamily: "'Bricolage Grotesque', sans-serif",
            fontVariantNumeric: 'tabular-nums',
            letterSpacing: '-0.02em',
            color: aura.ink,
            fontSize: 'min(24vw, 118px)',
            textShadow: '0 1px 0 rgba(255,255,255,0.3)',
          }}
          data-testid="session-timer"
        >
          {timerStr}
        </span>
        {renderRemaining()}
        <div
          className="mt-8"
          style={{ width: '100%', maxWidth: 'min(80vmin, 640px)', height: '26px', borderRadius: '999px', background: aura.track, overflow: 'hidden' }}
        >
          <div style={{ width: `${progress * 100}%`, height: '100%', borderRadius: '999px', background: aura.ink, transition: 'width 1s linear' }} />
        </div>
      </div>
    );
  } else if (styleIdx === 2) {
    // Style 2 — Breathing Orb (progress read from the countdown itself).
    const orbSize = 'min(76vmin, 300px)';
    timerVisual = (
      <>
        <style>{`
          @keyframes focus-orb-breathe { 0%,100% { transform: scale(1); } 50% { transform: scale(1.04); } }
          .focus-orb { animation: focus-orb-breathe 4s ease-in-out infinite; }
          @media (prefers-reduced-motion: reduce) { .focus-orb { animation: none; } }
        `}</style>
        <div
          className="focus-orb flex flex-col items-center justify-center rounded-full"
          style={{
            ...numberVars(orbSize),
            width: orbSize,
            height: orbSize,
            background: aura.orbBg,
            boxShadow: `0 0 0 12px ${hexA(aura.accent, 0.12)}, 0 30px 60px -20px rgba(15,18,16,0.5)`,
          }}
        >
          {renderNumber(aura.accent)}
          {renderRemaining(aura.accent, 0.65)}
        </div>
      </>
    );
  } else if (styleIdx === 3) {
    // Style 3 — Segmented Ticks. 48 marks; the first round(48*progress) are ink.
    const filled = Math.round(48 * progress);
    timerVisual = (
      <div
        className="relative flex flex-col items-center justify-center"
        style={{ ...numberVars('min(80vmin, 640px)'), width: 'min(80vmin, 640px)', height: 'min(80vmin, 640px)' }}
      >
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 280 280"
          style={{ filter: 'drop-shadow(0 10px 30px rgba(15,18,16,0.18))' }}
        >
          {Array.from({ length: 48 }).map((_, i) => (
            <line
              key={i}
              x1="140" y1="14" x2="140" y2="36"
              stroke={i < filled ? aura.ink : aura.track}
              strokeWidth="6"
              strokeLinecap="round"
              transform={`rotate(${i * 7.5} 140 140)`}
            />
          ))}
        </svg>
        {renderNumber(aura.ink)}
        {renderRemaining()}
      </div>
    );
  } else if (styleIdx === 4) {
    // Style 4 — Sweeping Pie (conic donut). Inner disc holds the number. The
    // disc is always filled with the aura's bright accent tint (by design all
    // four are light), so its number stays a fixed dark ink for contrast
    // regardless of which aura is equipped — this one spot doesn't use
    // aura.ink, since aura.ink flips to near-white for the dark 'glow' aura.
    const discSize = 'min(80vmin, 320px)';
    const innerSize = 'calc(min(80vmin, 320px) * 0.61)';
    timerVisual = (
      <div
        className="flex items-center justify-center rounded-full"
        style={{
          width: discSize,
          height: discSize,
          background: `conic-gradient(${aura.ink} 0turn ${progress}turn, ${aura.track} ${progress}turn 1turn)`,
          boxShadow: '0 20px 50px -18px rgba(15,18,16,0.4)',
          transition: 'background 1s linear',
        }}
      >
        <div
          className="flex flex-col items-center justify-center rounded-full"
          style={{ ...numberVars(innerSize), width: innerSize, height: innerSize, background: aura.accent }}
        >
          {renderNumber('#0F1210')}
          {renderRemaining('#0F1210')}
        </div>
      </div>
    );
  } else {
    // Style 0 — Thick Ring (default).
    timerVisual = (
      <div
        className="relative flex flex-col items-center justify-center"
        style={{ ...numberVars('min(80vmin, 640px)'), width: 'min(80vmin, 640px)', height: 'min(80vmin, 640px)' }}
      >
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 280 280"
          style={{ transform: 'rotate(-90deg)', filter: 'drop-shadow(0 10px 30px rgba(15,18,16,0.18))' }}
        >
          <circle cx="140" cy="140" r="120" fill="none" stroke={aura.track} strokeWidth="15" />
          <circle
            cx="140" cy="140" r="120" fill="none"
            stroke={aura.ink}
            strokeWidth="15"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeOffset}
            style={{ transition: 'stroke-dashoffset 1s linear' }}
          />
        </svg>
        {renderNumber(aura.ink)}
        {renderRemaining()}
      </div>
    );
  }

  return (
    <FullscreenPortal>
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="screen-fit z-[9999]"
      style={{ backgroundColor: aura.bg }}
      data-testid="focus-session"
    >
      <style>{`
        .focus-abandon-btn { color: ${aura.ink}; opacity: .45; }
        .focus-abandon-btn:hover { opacity: .75; }
        @keyframes focus-aura-glow-pulse { 0%,100% { opacity: 0.35; transform: scale(1); } 50% { opacity: 0.6; transform: scale(1.08); } }
        .focus-aura-glow { animation: focus-aura-glow-pulse 4.5s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .focus-aura-glow { animation: none; opacity: 0.45; } }
      `}</style>

      {/* 'glow'-style aura (Violet Focus): a flat ring that slowly breathes
          behind the timer — motion, not a blurred halo. */}
      {aura.style === 'glow' && (
        <div
          className="focus-aura-glow pointer-events-none"
          style={{
            position: 'absolute', top: '50%', left: '50%',
            width: 'min(90vmin, 720px)', height: 'min(90vmin, 720px)',
            marginLeft: 'calc(min(90vmin, 720px) / -2)', marginTop: 'calc(min(90vmin, 720px) / -2)',
            borderRadius: '9999px',
            border: `2px solid ${hexA(aura.accent, 0.35)}`,
          }}
        />
      )}


      {hasSound && (
        <button
          type="button"
          onClick={() => setSoundMuted((m) => !m)}
          className="absolute top-5 right-5 z-10 w-9 h-9 rounded-full flex items-center justify-center transition-opacity"
          style={{ color: aura.ink, background: hexA(aura.ink, 0.1), opacity: 0.8 }}
          aria-label={soundMuted ? 'Unmute session sound' : 'Mute session sound'}
          data-testid="session-sound-toggle"
        >
          {soundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      )}

      <div className="screen-fit-inner">
      {/* One of 5 full-screen timer styles, chosen at random per session
          (styleIdx). The screen is deliberately stripped — nothing above the
          timer pulls you away. */}
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.3, type: 'spring', stiffness: 180 }}
        className="relative z-10 flex flex-col items-center justify-center w-full"
        data-testid="session-timer-container"
      >
        {timerVisual}
      </motion.div>

      {/* Rotating motivational line — chosen once per session (random-once). */}
      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="text-center mt-8 max-w-[300px] z-10"
        style={{ fontFamily: "'Bricolage Grotesque', sans-serif", fontSize: '15px', fontWeight: 600, color: aura.ink, opacity: 0.85 }}
        data-testid="session-motivation"
      >
        {ACTIVE_LINES[lineIndex]}
      </motion.p>

      {/* Honest footnote — a web app can't silence calls/texts, so it doesn't claim to. */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.9 }}
        className="uppercase text-center absolute bottom-6 px-6 z-10"
        style={{ fontFamily: "'Bricolage Grotesque', sans-serif", fontSize: '10px', letterSpacing: '0.05em', color: aura.ink, opacity: 0.5 }}
      >
        Stay on this screen · you'll be notified when time's up
      </motion.p>

      {/* Abandon button — the single subtle exit (no pause; the app has no pause capability) */}
      <motion.button
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1 }}
        onClick={() => setShowAbandonModal(true)}
        className="focus-abandon-btn text-xs transition-opacity z-10 mt-6"
        data-testid="abandon-session-btn"
      >
        Abandon Session
      </motion.button>
      </div>

      {/* Abandon confirmation modal */}
      <AnimatePresence>
        {showAbandonModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/40 px-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-sm p-6 rounded-2xl text-center bg-[var(--gm-card)] border border-[var(--gm-track)]"
              data-testid="abandon-modal"
            >
              <p className="text-base font-bold text-[var(--gm-ink)] mb-2">Abandon this session?</p>
              <p className="text-sm text-[var(--gm-muted)] mb-6">This ends your session early.</p>
              <div className="flex flex-col gap-2">
                <button
                  onClick={() => setShowAbandonModal(false)}
                  className="w-full py-3 rounded-xl font-bold text-[#2B3A06] text-sm bg-[#D4F36B]"
                  data-testid="keep-going-btn"
                >
                  Keep Going
                </button>
                <button
                  onClick={handleAbandon}
                  disabled={abandoning}
                  className="w-full py-2.5 text-sm text-[var(--gm-muted)] hover:text-[var(--gm-ink)] transition-colors"
                  data-testid="confirm-abandon-btn"
                >
                  {abandoning ? 'Abandoning...' : 'Abandon'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
    </FullscreenPortal>
  );
}

// Persistent bar shown when session is active but user navigates away
export function FocusSessionBar({ habitName, secondsLeft }) {
  if (!habitName || secondsLeft == null) return null;
  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  return (
    <div className="fixed top-0 left-0 right-0 z-[9998] h-8 flex items-center px-4 text-xs"
      style={{ background: '#4ECDDE', borderLeft: '3px solid #0F1210' }}
      data-testid="focus-session-bar"
    >
      <span className="text-[#2B3A06]">Focus Session in progress —</span>
      <span className="text-[#0F1210] font-medium ml-1.5">{habitName}</span>
      <span className="text-[#0F1210] font-bold ml-auto">{String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}</span>
    </div>
  );
}
