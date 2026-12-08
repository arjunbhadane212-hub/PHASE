import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { Loader2, ArrowRight, ArrowLeft, Check } from '../components/icons';
import { showAuthSplash } from '../components/auth/AuthSplashHost';
import { friendlyAuthError, checkEmail } from '../lib/authErrors';
import AuthShell, { AuthTitle, AuthField, AuthError, PrimaryButton, SignupPanel, eyebrow } from '../components/auth/AuthShell';
import GoogleButton from '../components/auth/GoogleButton';
import { useExperiment } from '../hooks/useExperiment';
import { useEffect } from 'react';
import { track } from '../lib/analytics';

// Two short steps instead of one long form: account first (email + password),
// then your name. The confirm-password field is gone — the reveal toggle does
// that job without doubling the typing.

// Any script's letters (José, Muñoz, Zoë, 李), plus the joiners real names use:
// spaces, hyphens, apostrophes and periods (Jean-Luc, O'Brien, St. John).
// The old /^[a-zA-Z]+$/ rejected every accented name — most of Latin America.
const validateName = (name) => /^\p{L}[\p{L}\p{M}' \u2019.\-]*$/u.test(name.trim()) && name.trim().length <= 50;

const passwordChecksFor = (password) => [
  { key: 'length', label: '8+ characters', ok: password.length >= 8 },
  { key: 'number', label: 'A number', ok: /\d/.test(password) },
  { key: 'special', label: 'A symbol', ok: /[!@#$%^&*()_+\-=[\]{}|;:,.<>?]/.test(password) },
];

export default function SignupPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [step, setStep] = useState(0);
  const [formData, setFormData] = useState({ firstName: '', lastName: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null); // { title, detail }
  const [fieldErrors, setFieldErrors] = useState({});

  // A/B: signup headline (signup_headline). Also mark signup as started so the
  // landing_hero_cta test has its goal even when users reach signup directly.
  const headlineVariant = useExperiment('signup_headline');
  useEffect(() => { track('signup_started', { from: 'signup_page' }); }, []);
  const signupTitle = headlineVariant === 'social'
    ? { title: 'Make discipline something you flex', sub: 'Free forever. Takes a minute.' }
    : headlineVariant === 'outcome'
      ? { title: 'Your first streak starts today', sub: 'Free forever. Takes a minute.' }
      : { title: 'Create your account', sub: 'Takes a minute. Free forever.' };

  const passwordChecks = passwordChecksFor(formData.password);
  const isPasswordValid = passwordChecks.every((c) => c.ok);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const handleContinue = (e) => {
    e.preventDefault();
    const emailMsg = checkEmail(formData.email);
    const pwMsg = !formData.password ? 'Create a password.' : !isPasswordValid ? 'Your password needs everything ticked below.' : '';
    if (emailMsg || pwMsg) {
      setFieldErrors({ email: emailMsg, password: pwMsg });
      return;
    }
    setError(null);
    setStep(1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const errors = {};
    const nameMsg = (v, which) => (!v.trim() ? `Enter your ${which} name.` : !validateName(v) ? 'Use letters only (accents, hyphens and apostrophes are fine).' : '');
    if (nameMsg(formData.firstName, 'first')) errors.firstName = nameMsg(formData.firstName, 'first');
    if (nameMsg(formData.lastName, 'last')) errors.lastName = nameMsg(formData.lastName, 'last');
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setLoading(true);
    try {
      await register(formData.firstName, formData.lastName, formData.email, formData.password);
      showAuthSplash({ title: 'Account created', subtitle: `Welcome to Phase, ${formData.firstName}.`, note: "Let's set up your first habits…" });
      navigate('/onboarding', { replace: true });
    } catch (e) {
      const f = friendlyAuthError(e, 'signup');
      setError({ title: f.title, detail: f.detail });
      // Most failures (email taken, weak password) belong to step one.
      setFieldErrors({ email: f.field === 'email' || f.field === 'both' ? true : '', password: f.field === 'password' ? true : '' });
      setStep(0);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell panel={<SignupPanel />}>
      {/* Step indicator */}
      <div className="flex items-center gap-3 mb-6">
        <div className="flex gap-1.5">
          {[0, 1].map((i) => (
            <div key={i} className={`h-1.5 w-8 rounded-full transition-colors ${i <= step ? 'bg-[#D4F36B]' : 'bg-[var(--gm-track)]'}`} />
          ))}
        </div>
        <span className={`${eyebrow} text-[var(--gm-muted)]`}>Step {step + 1} of 2</span>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {step === 0 ? (
          <motion.div
            key="account"
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            <AuthTitle title={signupTitle.title} sub={signupTitle.sub} testId="signup-title" />
            <AuthError testId="signup-error">{error}</AuthError>

            <GoogleButton label="Sign up with Google" testId="signup-google-btn" />

            <div className="flex items-center gap-3 my-6" aria-hidden="true">
              <div className="flex-1 h-px bg-[var(--gm-track)]" />
              <span className="text-[13px] font-bold uppercase tracking-[0.08em] text-[var(--gm-muted)] font-label">or email</span>
              <div className="flex-1 h-px bg-[var(--gm-track)]" />
            </div>

            <form onSubmit={handleContinue} noValidate className="space-y-5" data-testid="signup-form">
              <AuthField
                id="email"
                label="Email"
                type="email"
                value={formData.email}
                onChange={(v) => handleChange('email', v)}
                placeholder="you@example.com"
                autoComplete="email"
                autoFocus
                error={fieldErrors.email}
                testId="signup-email-input"
              />
              <AuthField
                id="password"
                label="Password"
                type="password"
                value={formData.password}
                onChange={(v) => handleChange('password', v)}
                placeholder="Create a password"
                autoComplete="new-password"
                error={fieldErrors.password}
                testId="signup-password-input"
              >
                <div className="flex flex-wrap gap-1.5 pt-1" data-testid="signup-password-checks">
                  {passwordChecks.map((c) => (
                    <span
                      key={c.key}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[13px] font-bold transition-colors ${
                        c.ok ? 'bg-[#D4F36B] text-[#2B3A06]' : 'bg-[var(--gm-card)] text-[var(--gm-muted)]'
                      }`}
                    >
                      {c.ok && <Check className="w-3 h-3" strokeWidth={3} />}
                      {c.label}
                    </span>
                  ))}
                </div>
              </AuthField>

              <PrimaryButton
                type="submit"
                disabled={!formData.email || !isPasswordValid}
                className="!mt-8"
                data-testid="signup-continue-btn"
              >
                Continue <ArrowRight className="w-4 h-4" />
              </PrimaryButton>
            </form>
          </motion.div>
        ) : (
          <motion.div
            key="name"
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 50 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            <AuthTitle title="What should we call you?" sub="This is the name on your profile." testId="signup-title" />
            <AuthError testId="signup-error">{error}</AuthError>

            <form onSubmit={handleSubmit} noValidate className="space-y-5" data-testid="signup-form">
              <div className="grid grid-cols-2 gap-3">
                <AuthField
                  id="firstName"
                  label="First name"
                  value={formData.firstName}
                  onChange={(v) => handleChange('firstName', v)}
                  placeholder="Alex"
                  autoComplete="given-name"
                  autoFocus
                  error={fieldErrors.firstName}
                  testId="signup-firstname-input"
                />
                <AuthField
                  id="lastName"
                  label="Last name"
                  value={formData.lastName}
                  onChange={(v) => handleChange('lastName', v)}
                  placeholder="Rivera"
                  autoComplete="family-name"
                  error={fieldErrors.lastName}
                  testId="signup-lastname-input"
                />
              </div>

              <PrimaryButton type="submit" disabled={loading} className="!mt-8" data-testid="signup-submit-btn">
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <>Create account <ArrowRight className="w-4 h-4" /></>}
              </PrimaryButton>

              <p className="text-xs text-center font-medium text-[var(--gm-muted)] leading-relaxed" data-testid="signup-terms">
                By creating an account you agree to the{' '}
                <a href="/terms" className="underline underline-offset-2 hover:text-[var(--gm-ink)]">Terms</a> and{' '}
                <a href="/privacy" className="underline underline-offset-2 hover:text-[var(--gm-ink)]">Privacy Policy</a>.
              </p>

              <button
                type="button"
                onClick={() => setStep(0)}
                className="w-full flex items-center justify-center gap-2 text-sm font-bold text-[var(--gm-muted)] hover:text-[var(--gm-ink)]"
                data-testid="signup-back-btn"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <p className="mt-8 text-center text-sm font-medium text-[var(--gm-muted)]">
        Already have an account?{' '}
        <Link to="/login" className="font-bold text-[var(--gm-ink)] underline underline-offset-4 decoration-[#D4F36B] decoration-2" data-testid="signup-login-link">
          Log in
        </Link>
      </p>
    </AuthShell>
  );
}
