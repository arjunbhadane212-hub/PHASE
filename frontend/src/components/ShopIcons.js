// Shop item marks — resolves an item key to its full-colour object from the
// Phase art set (src/art/phaseArt.js): shield, revive, bolt (XP boost), box,
// title tag, banner flag, motion popper. Used by the box opening and the shop.
import { SparkleIcon as Sparkle } from './icons';
import { GameArt } from './art';

export function artFor(itemKey = '') {
  if (itemKey === 'streak_shield' || itemKey.startsWith('focus_shield')) return 'shield';
  if (itemKey === 'streak_revive') return 'revive';
  if (itemKey.startsWith('boost_xp_')) return 'bolt';
  if (itemKey.startsWith('title_')) return 'title';
  if (itemKey.startsWith('banner_')) return 'banner';
  if (itemKey.startsWith('anim_') || itemKey.startsWith('fx_')) return 'motion';
  return 'box';
}

export function ShopItemIcon({ itemKey = '', className, size }) {
  return <GameArt name={artFor(itemKey)} size={size} className={className} />;
}

export function SparkleIcon({ className }) {
  return <Sparkle className={className} />;
}

// The tile colour a consumable sits on (cyan = utility, lime = XP/energy).
export function shopItemTone(itemKey = '') {
  if (itemKey.startsWith('boost_xp_')) return { bg: '#D4F36B', ink: '#2B3A06' };
  return { bg: '#D4F36B', ink: '#2B3A06' };
}
