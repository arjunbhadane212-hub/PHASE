import { GAME_NAMES } from '../art/phaseArt';
import * as Icons from '../components/icons';
import { LevelEmblem, LeagueEmblem, GameArt, PhaseLogo, monoIcon } from '../components/art';
import { PhaseMark } from '../components/brand/PhaseMark';
import { RANKS } from '../data/levels';
import { LEADERBOARD_TIERS } from '../data/leaderboardTiers';

// Dev-only sheet (/dev/icons): the whole Phase "Chunk" art set — logo, the 15
// rank emblems, the 10 league emblems, every colour object and its mono UI
// glyph (solid + outline). Blueprint: ~/Desktop/Phase/Icons.
const MONO = Object.fromEntries(GAME_NAMES.map((n) => [n, monoIcon(n, n)]));

const H = ({ children }) => <h2 className="font-display font-black text-xl mt-8 mb-3">{children}</h2>;

export default function DevIconsPage() {
  return (
    <div className="min-h-screen bg-[var(--gm-bg)] text-[var(--gm-ink)] p-6" data-testid="dev-icons">
      <h1 className="font-display font-black text-2xl mb-4">Phase art set</h1>
      <div className="flex items-end gap-4">
        <PhaseLogo size={96} /><PhaseMark size={40} /><PhaseMark size={24} />
      </div>

      <H>Rank emblems (1–15)</H>
      <div className="flex flex-wrap gap-4">
        {RANKS.map((r) => (
          <div key={r.level} className="flex flex-col items-center gap-1" data-icon-cell={`level-${r.level}`}>
            <LevelEmblem level={r.level} size={96} />
            <span className="text-[13px] font-bold">{r.level} · {r.name}</span>
            <div className="flex gap-1 items-end"><LevelEmblem level={r.level} size={32} /><LevelEmblem level={r.level} size={22} /></div>
          </div>
        ))}
        <div className="flex flex-col items-center gap-1"><LevelEmblem level={9} size={96} locked /><span className="text-[13px] font-bold">locked</span></div>
      </div>

      <H>League emblems (1–10)</H>
      <div className="flex flex-wrap gap-4">
        {LEADERBOARD_TIERS.map((t) => (
          <div key={t.n} className="flex flex-col items-center gap-1" data-icon-cell={`league-${t.n}`}>
            <LeagueEmblem tier={t.n} size={88} />
            <span className="text-[13px] font-bold">{t.key}</span>
            <div className="flex gap-1 items-end"><LeagueEmblem tier={t.n} size={28} /><LeagueEmblem tier={t.n} size={20} /></div>
          </div>
        ))}
        <div className="flex flex-col items-center gap-1"><LeagueEmblem tier={5} size={88} locked /><span className="text-[13px] font-bold">locked</span></div>
      </div>

      <H>Objects — colour art · mono solid · mono outline</H>
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
        {GAME_NAMES.map((n) => {
          const I = MONO[n];
          return (
            <div key={n} className="rounded-2xl bg-[var(--gm-card)] p-3 flex flex-col items-center gap-2" data-icon-cell={n}>
              <GameArt name={n} size={48} />
              <div className="flex items-end gap-2"><I size={22} /><I size={16} /><I size={22} variant="outline" /></div>
              <span className="w-9 h-9 rounded-xl bg-[#D4F36B] text-[#2B3A06] flex items-center justify-center"><I size={20} /></span>
              <span className="text-[12px] text-[var(--gm-muted)]">{n}</span>
            </div>
          );
        })}
      </div>

      <H>App imports (components/icons)</H>
      <div className="flex flex-wrap gap-3">
        {['GemIcon', 'FlameIcon', 'XpIcon', 'BoltIcon', 'ShieldIcon', 'LevelIcon', 'CrownIcon', 'HomeIcon', 'ShopIcon', 'SettingsIcon', 'UserIcon'].map((k) => {
          const I = Icons[k];
          return <span key={k} className="flex items-center gap-1.5 text-[13px]"><I size={20} />{k}</span>;
        })}
      </div>
    </div>
  );
}
