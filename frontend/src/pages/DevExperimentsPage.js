import { useEffect, useState } from 'react';
import { EXPERIMENT_LIST } from '../data/experiments';
import { getFlag, getDistinctId, onFlagsReady } from '../lib/analytics';

// Dev-only dashboard for the A/B tests. It does NOT show conversion stats —
// those live in PostHog (that's where the experiment math + winner is). This
// page is for verifying the plumbing: which flag resolves, which variant THIS
// device is in right now, and what each test measures. Route: /dev/experiments
// (non-production builds only, like the other /dev/* pages).
//
// To see results and "what people pick": open the PostHog project this app
// reports to → Experiments (per-variant conversion + significance) and Product
// analytics → the goal events listed below. Setup sheet: docs/AB_TESTING.md.

const POSTHOG = 'https://us.posthog.com';

export default function DevExperimentsPage() {
  const [, force] = useState(0);
  const [distinctId, setDistinctId] = useState(null);

  useEffect(() => {
    setDistinctId(getDistinctId());
    const off = onFlagsReady(() => force((n) => n + 1));
    return off;
  }, []);

  const rows = EXPERIMENT_LIST.map((e) => {
    const raw = getFlag(e.key);
    const assigned = typeof raw === 'string' && raw ? raw : null;
    return { ...e, assigned, resolved: assigned ?? `${e.variants[0]} (default — flag not live yet)` };
  });

  return (
    <div style={{ minHeight: '100dvh', background: '#0E0E10', color: '#F4F5F2', padding: '24px 16px', fontFamily: "'Figtree', system-ui, sans-serif" }}>
      <div style={{ maxWidth: 820, margin: '0 auto' }}>
        <h1 style={{ fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, fontSize: 34, letterSpacing: '-0.02em', margin: 0 }}>
          A/B experiments
        </h1>
        <p style={{ color: '#9BA09C', marginTop: 8, lineHeight: 1.5 }}>
          {EXPERIMENT_LIST.length} tests wired. This page verifies the plumbing and shows the variant
          <b> this device</b> is assigned. Conversion results and the winning variant live in PostHog →
          {' '}<a href={`${POSTHOG}/experiments`} target="_blank" rel="noreferrer" style={{ color: '#9DD3F7' }}>Experiments</a>.
        </p>
        <p style={{ color: '#9BA09C', marginTop: 4, fontSize: 13 }}>
          PostHog id: <code style={{ color: '#D4F36B' }}>{distinctId || '…loading'}</code>
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 20 }}>
          {rows.map((e) => (
            <div key={e.key} style={{ background: '#1A1A1D', borderRadius: 18, padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'baseline', flexWrap: 'wrap' }}>
                <div style={{ fontWeight: 700, fontSize: 17 }}>{e.title}</div>
                <code style={{ fontSize: 12, color: '#9BA09C' }}>{e.key}</code>
              </div>
              <div style={{ color: '#9BA09C', fontSize: 13, marginTop: 4 }}>{e.surface}</div>

              <div style={{ marginTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <span style={{ fontSize: 12, color: '#9BA09C' }}>You're in:</span>
                <span style={{
                  fontWeight: 800, fontSize: 13, padding: '4px 10px', borderRadius: 999,
                  background: e.assigned ? '#D4F36B' : '#2A2A2E', color: e.assigned ? '#2B3A06' : '#9BA09C',
                }}>
                  {e.resolved}
                </span>
                <span style={{ fontSize: 12, color: '#9BA09C', marginLeft: 'auto' }}>goal: <code style={{ color: '#FFD25E' }}>{e.goal}</code></span>
              </div>

              <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {e.variants.map((v) => (
                  <div key={v} style={{ display: 'flex', gap: 10, fontSize: 13, alignItems: 'baseline' }}>
                    <code style={{ color: v === e.assigned ? '#D4F36B' : '#9DD3F7', minWidth: 90 }}>{v}</code>
                    <span style={{ color: '#C9CBC6' }}>{e.describe?.[v] || ''}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div style={{ background: '#1A1A1D', borderRadius: 18, padding: 16, marginTop: 20, color: '#9BA09C', fontSize: 13, lineHeight: 1.6 }}>
          <b style={{ color: '#F4F5F2' }}>How to turn one on:</b> in PostHog create a multivariate feature flag with the
          exact <code>key</code> and <code>variant</code> keys above, then wrap it in an Experiment with the listed goal
          event. Until then everyone (including this device) sees the default control, so nothing is broken.
          Full steps live in <code>docs/AB_TESTING.md</code>.
        </div>
      </div>
    </div>
  );
}
