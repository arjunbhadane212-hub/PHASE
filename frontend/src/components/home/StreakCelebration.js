import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FlameIcon, GemIcon } from '../icons';
import { soundEngine } from '../../utils/SoundEngine';
import FullscreenPortal from '../FullscreenPortal';

// The "streak extended" moment — the single most important screen in a
// streak app (Duolingo's whole retention loop hangs off it). Fires on the
// FIRST completion of the day. The number ticks from yesterday's count to
// today's, the week row fills, and a milestone reward shows when one landed.
// Flat cyan field, dark ink, no glow.
const DAY = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export default function StreakCelebration({ before = 0, after = 1, milestone = null, isGameMode = true, onDone }) {
  const [shown, setShown] = useState(before);

  useEffect(() => {
    const t = setTimeout(() => { setShown(after); try { soundEngine.levelUp(); } catch { /* muted */ } }, 550);
    return () => clearTimeout(t);
  }, [after]);

  // last 7 days ending today; filled for the run that ends today
  const today = new Date();
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today); d.setDate(today.getDate() - (6 - i));
    return { label: DAY[d.getDay()], filled: 6 - i < after, today: i === 6 };
  });

  const headline = after === 1 ? 'Streak started' : `${after}-day streak`;
  const sub = isGameMode
    ? (after === 1 ? 'Day one is done. Come back tomorrow to make it two.' : 'Extended. Miss a day and it resets to zero.')
    : (after === 1 ? 'The first day is the hardest one. Done.' : 'Another day kept. Quietly, it adds up.');

  return (
    <FullscreenPortal>
    <motion.div className="screen-fit z-[9998] bg-[#D4F36B]"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} data-testid="streak-celebration">
      <div className="screen-fit-inner text-center">
      <motion.div initial={{ scale: 0.6, y: 10 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }}>
        <FlameIcon color="#2B3A06" variant="solid" style={{ width: 'clamp(60px, 15vh, 92px)', height: 'auto' }} />
      </motion.div>
      <motion.div key={shown} initial={{ scale: 1.35, opacity: 0.4 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.35 }}
        className="font-display font-black text-[#2B3A06] leading-[0.85] tracking-[-0.04em] mt-2 tabular-nums"
        style={{ fontSize: 'clamp(64px, 18vh, 112px)' }} data-testid="streak-celebration-count">
        {shown}
      </motion.div>
      <h2 className="font-display font-black uppercase text-[#2B3A06] text-2xl tracking-[-0.01em] mt-2">{headline}</h2>
      <p className="font-sans font-semibold text-[#2B3A06] text-base mt-2 max-w-xs">{sub}</p>

      <div className="flex gap-2 mt-6">
        {days.map((d, i) => (
          <div key={i} className="flex flex-col items-center gap-1.5">
            <motion.span initial={false} animate={{ scale: d.today && shown === after ? [1, 1.25, 1] : 1 }}
              className="w-8 h-8 rounded-full flex items-center justify-center"
              style={{ background: d.filled ? '#2B3A06' : 'transparent', boxShadow: d.filled ? 'none' : 'inset 0 0 0 2px #A9C93C' }}>
              {d.filled && <FlameIcon size={14} color="#D4F36B" variant="solid" />}
            </motion.span>
            <span className="font-label text-[12px] font-bold text-[#2B3A06]">{d.label}</span>
          </div>
        ))}
      </div>

      {milestone?.gems > 0 && (
        <motion.div initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.9 }}
          className="mt-6 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#2B3A06] text-[#F4F5F2]" data-testid="streak-milestone">
          <span className="font-label text-xs font-bold uppercase tracking-[0.06em]">{milestone.days}-day milestone</span>
          <span className="inline-flex items-center gap-1 font-display font-black"><GemIcon size={14} color="#D4F36B" /> +{milestone.gems}</span>
        </motion.div>
      )}

      <button type="button" onClick={onDone} className="mt-8 w-full max-w-xs py-3.5 rounded-full bg-[#2B3A06] text-[#F4F5F2] font-sans font-bold text-base" data-testid="streak-celebration-continue">
        Continue
      </button>
      </div>
    </motion.div>
    </FullscreenPortal>
  );
}
