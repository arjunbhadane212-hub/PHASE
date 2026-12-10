import { createPortal } from 'react-dom';

// Full-screen takeovers (streak celebration, level-up, focus timer, drop intro,
// push primer, XP pops) are position:fixed. But the dashboard wraps every page
// in a framer-motion glide (DashboardLayout) whose `transform` makes it the
// containing block for fixed descendants — so a fixed overlay rendered INSIDE a
// page anchors to that tall wrapper, not the viewport, and ends up scrolled off
// the bottom (the "blank screen, content way down" bug). Portaling to
// document.body lifts the overlay out of the transformed ancestor so fixed is
// relative to the viewport again. createPortal keeps the node in the React tree,
// so AnimatePresence exit animations and context still work through it.
export default function FullscreenPortal({ children }) {
  if (typeof document === 'undefined') return null;
  return createPortal(children, document.body);
}
