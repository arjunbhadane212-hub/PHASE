// ─────────────────────────────────────────────────────────────────────────
// A/B TEST REGISTRY — every experiment in the app, in one place.
// ─────────────────────────────────────────────────────────────────────────
// This single file feeds three things so they can never drift apart:
//   1. useExperiment(key)         — the hook each surface calls (hooks/useExperiment.js)
//   2. the /dev/experiments page  — lists every test + the variant you're in
//   3. docs/AB_TESTING.md         — the setup sheet (what to create in PostHog)
//
// HOW A TEST WORKS
//   `key` is the PostHog feature-flag key. Create a MULTIVARIATE feature flag in
//   PostHog with this exact key and these exact variant keys, then wrap it in an
//   Experiment with the listed `goal` event. PostHog then splits users across
//   variants and reports the winner. Full steps: docs/AB_TESTING.md.
//
// SAFE BY DEFAULT
//   The FIRST variant is always `control` = the app's existing behaviour. Until
//   you create the flag (or if PostHog is offline/blocked) every user sees
//   control, so shipping this code changes nothing visible on its own.
//
// Variant keys are short and stable; the human text lives in `describe`.

export const EXPERIMENTS = {
  // ── Top of funnel: marketing landing ──────────────────────────────────
  landing_hero_cta: {
    title: 'Landing hero button copy',
    surface: 'LandingPage — hero CTA',
    goal: 'signup_started',
    variants: ['control', 'action', 'value'],
    describe: {
      control: 'Current label ("Start your streak")',
      action: 'Action-first ("Start free")',
      value: 'Outcome-first ("Build the discipline")',
    },
  },

  // ── Sign up ────────────────────────────────────────────────────────────
  signup_headline: {
    title: 'Signup headline',
    surface: 'SignupPage — heading + subcopy',
    goal: 'signup_completed',
    variants: ['control', 'social', 'outcome'],
    describe: {
      control: 'Current heading',
      social: 'Identity/social framing ("Make discipline something you flex")',
      outcome: 'Outcome framing ("Your first streak starts today")',
    },
  },

  // ── Onboarding ──────────────────────────────────────────────────────────
  onboarding_welcome_headline: {
    title: 'Onboarding opening headline',
    surface: 'OnboardingPage — first step',
    goal: 'onboarding_completed',
    variants: ['control', 'challenge', 'outcome'],
    describe: {
      control: 'Current welcome copy',
      challenge: 'Challenge framing ("Most people quit by day 3")',
      outcome: 'Outcome framing ("In 30 days this is automatic")',
    },
  },
  onboarding_plan_default: {
    title: 'Paywall default-selected plan',
    surface: 'Onboarding — Paywall (only runs when payments are ON)',
    goal: 'pro_checkout_started',
    variants: ['yearly', 'monthly'],
    describe: {
      yearly: 'Yearly pre-selected (current)',
      monthly: 'Monthly pre-selected',
    },
  },
  onboarding_pro_cta: {
    title: 'Paywall primary button copy',
    surface: 'Onboarding — Paywall (only runs when payments are ON)',
    goal: 'pro_checkout_started',
    variants: ['control', 'value', 'everything'],
    describe: {
      control: 'Current ("Start Phase Pro · $X/yr")',
      value: 'Value ("Unlock your full climb · $X/yr")',
      everything: 'Breadth ("Get everything · $X/yr")',
    },
  },
  onboarding_free_label: {
    title: 'Paywall free-tier button copy',
    surface: 'Onboarding — Paywall (only runs when payments are ON)',
    goal: 'onboarding_completed',
    variants: ['control', 'later', 'start_free'],
    describe: {
      control: 'Current ("Continue with Free")',
      later: 'Soft ("Maybe later")',
      start_free: 'Positive ("Start free")',
    },
  },

  // ── Core loop: home ──────────────────────────────────────────────────────
  home_empty_cta: {
    title: 'Home empty-state (no habits yet)',
    surface: 'HomePage — empty state CTA',
    goal: 'habit_created',
    variants: ['control', 'momentum', 'identity'],
    describe: {
      control: 'Current empty-state copy',
      momentum: 'Momentum ("Add one habit. Start the streak.")',
      identity: 'Identity ("Pick the person you’re becoming")',
    },
  },
  habit_complete_feedback: {
    title: 'Habit check-off celebration',
    surface: 'HomePage — complete_habit feedback',
    goal: 'habit_completed',
    variants: ['control', 'loud', 'calm'],
    describe: {
      control: 'Current feedback',
      loud: 'Loud, competitive toast',
      calm: 'Quiet, affirming toast',
    },
  },

  // ── Monetisation-adjacent (live surfaces) ────────────────────────────────
  shop_deal_emphasis: {
    title: 'Shop daily-drop deal emphasis',
    surface: 'ShopPage — featured drop badge',
    goal: 'shop_item_purchased',
    variants: ['control', 'percent', 'resets'],
    describe: {
      control: 'Current featured badge',
      percent: 'Lead with the % off',
      resets: 'Lead with the honest reset time ("Resets at midnight UTC")',
    },
  },
};

// Flat list for the dev page + docs generation.
export const EXPERIMENT_LIST = Object.entries(EXPERIMENTS).map(([key, v]) => ({ key, ...v }));

// The control/default variant for a key — rendered until the flag resolves.
export function experimentDefault(key) {
  return EXPERIMENTS[key]?.variants?.[0] ?? 'control';
}
