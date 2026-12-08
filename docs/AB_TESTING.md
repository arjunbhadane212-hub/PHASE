# A/B testing with PostHog

Phase runs its experiments on **PostHog**, which is already installed and
initialised in `frontend/public/index.html` (the `posthog.init(...)` snippet).
Nothing else needs installing, and it is **free** on PostHog's generous free
tier (1M events/month) — there are no charges.

The same PostHog instance runs in the web app **and** inside the Capacitor
Android app, so results combine both. Every event carries a `platform`
super-property (`web` / `installed_pwa` / `android_app`) so you can split by it.

---

## How it fits together

| Piece | File | What it does |
|---|---|---|
| Wrapper | `frontend/src/lib/analytics.js` | Crash-proof calls to `window.posthog` (events, identify, flags). |
| Registry | `frontend/src/data/experiments.js` | The single list of every test: key, variants, goal. |
| Hook | `frontend/src/hooks/useExperiment.js` | `useExperiment('key')` → the variant string for this user. |
| Dev page | `frontend/src/pages/DevExperimentsPage.js` | `/dev/experiments` — verify which variant a device is in. |

**Safe by default:** every test's first variant is `control` = the current
behaviour. Until you create the flag in PostHog, everyone sees control, so this
code changes nothing visible on its own.

---

## Turn a test on (one-time, per experiment)

1. Sign in to PostHog (the project this app reports to — US cloud,
   `https://us.posthog.com`).
2. **Feature flags → New feature flag.**
   - **Key:** the exact `key` from the table below.
   - Set it to **Multiple variants**, and add each variant **key** from the
     table (e.g. `control`, `momentum`, `identity`). Split the rollout evenly.
   - Save.
3. **Experiments → New experiment**, pick that feature flag.
   - **Goal metric:** a *trend* on the event in the **Goal** column below.
   - Launch.
4. PostHog now splits users across variants and shows per-variant conversion +
   whether the winner is statistically significant.

Exposure is automatic: calling `useExperiment(key)` fires PostHog's
`$feature_flag_called` event, which is how PostHog attributes each conversion to
the variant the user saw.

---

## The experiments

> Keys and variants must match `frontend/src/data/experiments.js` exactly.
> The `/dev/experiments` page prints this same list live.

| Key | Surface | Variants | Goal event |
|---|---|---|---|
| `landing_hero_cta` | Landing hero button | `control`, `action`, `value` | `signup_started` |
| `signup_headline` | Signup heading | `control`, `social`, `outcome` | `signup_completed` |
| `onboarding_welcome_headline` | Onboarding first screen | `control`, `challenge`, `outcome` | `onboarding_completed` |
| `home_empty_cta` | Home empty state | `control`, `momentum`, `identity` | `habit_created` |
| `habit_complete_feedback` | Habit check-off feedback | `control`, `loud`, `calm` | `habit_completed` |
| `shop_deal_emphasis` | Shop daily-drop badge | `control`, `percent`, `resets` | `shop_item_purchased` |
| `onboarding_plan_default` | Paywall default plan¹ | `yearly`, `monthly` | `pro_checkout_started` |
| `onboarding_pro_cta` | Paywall primary button¹ | `control`, `value`, `everything` | `pro_checkout_started` |
| `onboarding_free_label` | Paywall free button¹ | `control`, `later`, `start_free` | `onboarding_completed` |

¹ The paywall only renders when `REACT_APP_PAYMENTS_ENABLED=true`. These three
tests therefore only collect data once payments are switched on (Stripe / store
billing). They are safe to create now; they simply won't get exposures until
then.

---

## All events emitted (for your own funnels / dashboards)

Besides the goals above, the app captures:

`signup_started`, `signup_completed`, `login_completed`,
`onboarding_completed`, `habit_created`, `habit_completed`
(props: `mode`, `xp`, `after_roast`…), `shop_item_purchased`,
`xp_boost_purchased`, `loot_box_opened`, `pro_checkout_started`.

Build any **Insight** or **Funnel** in PostHog from these — e.g. a funnel
`signup_started → signup_completed → onboarding_completed → habit_completed`
broken down by `platform`.

---

## Seeing "what people pick" quickly

- **Per experiment:** PostHog → Experiments → open the experiment → the results
  table shows each variant's conversion rate and the leader.
- **Which variant a device got:** open `/dev/experiments` in a non-production
  build (dev server or a staging build).
- **Raw distribution:** PostHog → Product analytics → new Insight → event
  `$feature_flag_called`, break down by `Feature Flag Response` and filter
  `Feature Flag Key = <your key>`.

---

## Adding a new test later

1. Add an entry to `frontend/src/data/experiments.js` (first variant = control).
2. Call `const v = useExperiment('your_key')` on the surface and branch on `v`.
3. Emit the goal event with `track('your_goal', {...})` from `lib/analytics.js`.
4. Create the flag + experiment in PostHog (steps above).

Because the registry feeds the dev page and this doc's intent, keep it the
source of truth.
