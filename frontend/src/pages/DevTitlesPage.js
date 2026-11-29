import { useState } from 'react';
import TitlePlate from '../components/profile/TitlePlate';

// Dev-only title sheet (/dev/titles): every live title, grouped by rarity, at
// the three chip sizes, on paper and on a card, with a light/dark switch.
const T = {
  common: [
    ['title_starter', 'Cinderling'], ['title_novice', 'Emberkin'], ['title_grinder', 'Nightcrawler'],
    ['title_routine', 'Ironhide'], ['title_steady', 'Stonewraith'], ['title_early_bird', 'Ashborn'],
    ['title_coldforged', 'Coldforged'], ['title_duskrunner', 'Duskrunner'], ['title_ironvow', 'Ironvow'],
    ['title_stillwater', 'Stillwater'], ['streak_rookie', 'Rookie'], ['streak_contender', 'Contender'],
    ['streak_cooking', 'Cooking'], ['streak_burning', 'Burning'], ['streak_locked', 'Locked'],
    ['hours_timekeeper', 'Timekeeper'], ['hours_chronos', 'Chronos'], ['hours_temporal_drift', 'Temporal Drift'],
  ],
  rare: [
    ['title_consistent', 'Soulrender'], ['title_focused', 'Hellraiser'], ['title_ironclad', 'Voidtouched'],
    ['title_momentum', 'Bloodmoon'], ['title_relentless', 'Stormbringer'], ['title_unbroken', 'Grimwarden'],
    ['title_nightwatch', 'Nightwatch'], ['title_razorline', 'Razorline'], ['title_tidebreaker', 'Tidebreaker'],
    ['title_wolfblood', 'Wolfblood'], ['title_phantom', 'Phantom'], ['title_savage', 'Savage'],
    ['title_vandal', 'Vandal'], ['streak_aflame', 'Aflame'], ['streak_agony', 'Agony'], ['streak_blaze', 'Blaze'],
    ['hours_timeless', 'Timeless'], ['hours_era_weaver', 'Era Weaver'],
  ],
  epic: [
    ['title_architect', 'Starcrusher'], ['title_blackvault', 'Blackvault'], ['title_disciplined', 'Dreadsovereign'],
    ['title_machine', 'Worldbreaker'], ['title_monk', 'Oblivion'], ['title_skyrender', 'Skyrender'],
    ['title_suncaller', 'Suncaller'], ['title_thornking', 'Thornking'], ['title_untouchable', 'Deathless'],
    ['streak_incinerate', 'Incinerate'], ['streak_infernal', 'Infernal'], ['streak_interlocked', 'Interlocked'],
    ['hours_void_walker', 'Void Walker'],
  ],
  legendary: [
    ['title_ascendant', 'Doombringer'], ['title_immovable', 'Godslayer'], ['title_kingslayer', 'Kingslayer'],
    ['title_last_light', 'Last Light'], ['title_paragon', 'Eternalflame'], ['title_titanheart', 'Titanheart'],
    ['title_voidmonarch', 'Void Monarch'], ['title_zenith', 'Apocalypse'], ['streak_ethereal', 'Ethereal'],
    ['streak_unreal', 'Unreal'], ['hours_lord_of_time', 'Lord of Time'], ['hours_chrono_archon', 'Chrono-Archon'],
  ],
  mythic: [
    ['title_anomaly', 'Anomaly'], ['title_anti_hero', 'Anti-Hero'], ['title_cataclysm', 'Cataclysm'],
    ['title_enforcer', 'Enforcer'], ['title_executioner', 'Executioner'], ['title_god_complex', 'God-Complex'],
    ['hours_eternitys_edge', "Eternity's Edge"], ['streak_sovereign_overlord', 'The Sovereign Overlord'],
  ],
};

export default function DevTitlesPage() {
  const [dark, setDark] = useState(() => !document.documentElement.classList.contains('light-mode'));
  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('light-mode', !next);
    try { localStorage.setItem('lightMode', next ? 'false' : 'true'); } catch { /* preview only */ }
  };
  return (
    <div className="min-h-screen bg-[var(--gm-bg)] text-[var(--gm-ink)] px-4 sm:px-6 py-6">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="flex items-center justify-between gap-3">
          <h1 className="font-display text-3xl">Titles</h1>
          <button onClick={toggle} className="h-10 px-4 rounded-full bg-[var(--gm-card)] font-bold">
            {dark ? 'Light' : 'Dark'} mode
          </button>
        </div>

        <section>
          <h2 className="font-display text-xl mb-3">The ladder</h2>
          <div className="rounded-[24px] bg-[var(--gm-card)] p-5 flex flex-col items-start gap-3">
            {[['streak_rookie', 'Rookie', 'common'], ['title_razorline', 'Razorline', 'rare'],
              ['title_blackvault', 'Blackvault', 'epic'], ['title_kingslayer', 'Kingslayer', 'legendary'],
              ['title_anomaly', 'Anomaly', 'mythic']].map(([k, n, t]) => (
              <TitlePlate key={k} titleKey={k} name={n} tier={t} size="lg" showTier />
            ))}
          </div>
        </section>

        {Object.entries(T).map(([tier, list]) => (
          <section key={tier} data-tier-section={tier}>
            <h2 className="font-display text-xl mb-3 capitalize">{tier} · {list.length}</h2>
            <div className="flex flex-wrap gap-2.5 mb-3">
              {list.map(([k, n]) => <TitlePlate key={k} titleKey={k} name={n} tier={tier} size="md" />)}
            </div>
            <div className="rounded-[24px] bg-[var(--gm-card)] p-4 flex flex-wrap items-center gap-2.5">
              {list.slice(0, 3).map(([k, n]) => <TitlePlate key={k} titleKey={k} name={n} tier={tier} size="sm" />)}
              {list.slice(0, 2).map(([k, n]) => <TitlePlate key={k + 'lg'} titleKey={k} name={n} tier={tier} size="lg" />)}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
