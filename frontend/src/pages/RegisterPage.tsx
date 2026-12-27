import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Leaf,
  Loader2,
  Lock,
  Mail,
  Moon,
  Sun,
  Trophy,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../api/client';

interface RegisterFormValues {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export function RegisterPage() {
  const { register: registerAccount, theme, toggleTheme } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    defaultValues: { fullName: '', email: '', password: '', confirmPassword: '' },
  });

  const passwordValue = watch('password');

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      await registerAccount(values.fullName.trim(), values.email.trim(), values.password);
      toast.success('Your MyDaily account is ready! Let the streak begin.');
      navigate('/', { replace: true });
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Unable to create your account. Please try again.'));
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col justify-between bg-bg px-4 py-6 sm:px-6">
      {/* Top Bar */}
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-surface hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to MyDaily
        </Link>
        <button
          type="button"
          onClick={toggleTheme}
          className="btn-secondary !px-3 !py-2"
          aria-label="Toggle theme"
        >
          {theme === 'DARK' ? (
            <Sun className="h-4 w-4 text-gold" />
          ) : (
            <Moon className="h-4 w-4 text-plum" />
          )}
        </button>
      </div>

      {/* Split Card */}
      <div className="mx-auto my-6 grid w-full max-w-5xl overflow-hidden rounded-3xl border border-border bg-surface shadow-card lg:grid-cols-12">
        {/* Left Visual Panel */}
        <div
          className="relative hidden flex-col justify-between overflow-hidden p-10 text-white lg:col-span-5 lg:flex"
          style={{
            background: 'linear-gradient(155deg, #2E6B42 0%, #247885 60%, #765CB2 100%)',
          }}
        >
          <div className="pointer-events-none absolute -right-14 -top-14 h-52 w-52 rounded-full bg-white/10 blur-3xl" />

          <div className="relative flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/25 bg-white/15 backdrop-blur-sm">
              <Leaf className="h-6 w-6 text-white" />
            </div>
            <div>
              <p className="text-lg font-extrabold tracking-tight">MyDaily</p>
              <p className="text-xs text-white/80">Start your year strong</p>
            </div>
          </div>

          <div className="relative space-y-5">
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight">
              Build habits you&apos;ll actually enjoy keeping.
            </h1>
            <ul className="space-y-3 text-sm text-white/90">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" />
                Unlimited custom checklists with ✓ Done and ✕ Failed tracking
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" />
                Todo list with subtasks, recurring tasks, and on-time bonuses
              </li>
              <li className="flex items-start gap-2.5">
                <Trophy className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" />
                9 Leagues from Starter to Champion with full trophy ledger
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" />
                PDF, Print, CSV &amp; full JSON backups anytime
              </li>
            </ul>
          </div>

          <p className="relative text-xs text-white/75">
            Zero ads • Zero mock data • 100% yours on PostgreSQL
          </p>
        </div>

        {/* Right Form Panel */}
        <div className="p-8 sm:p-11 lg:col-span-7">
          <div className="mb-5 flex items-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-teal text-white">
              <Leaf className="h-4 w-4" />
            </div>
            <span className="text-base font-bold text-ink">MyDaily</span>
          </div>

          <p className="text-xs font-bold uppercase tracking-widest text-teal">Get Started</p>
          <h2 className="mt-1.5 text-3xl font-extrabold tracking-tight text-ink">
            Create your account
          </h2>
          <p className="mt-1.5 text-sm text-ink-muted">
            Set up your private MyDaily workspace in under 30 seconds.
          </p>

          {serverError && (
            <div className="mt-5 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="fullName" className="mb-1.5 block text-sm font-semibold text-ink">
                Full name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
                <input
                  id="fullName"
                  type="text"
                  autoComplete="name"
                  placeholder="Your name"
                  className="input-field pl-10 !py-2.5"
                  {...register('fullName', {
                    required: 'Full name is required.',
                    minLength: { value: 2, message: 'Must be at least 2 characters.' },
                    maxLength: { value: 120, message: 'Must be at most 120 characters.' },
                  })}
                />
              </div>
              {errors.fullName && (
                <p className="mt-1 text-xs font-medium text-danger">{errors.fullName.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-ink">
                Email address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  className="input-field pl-10 !py-2.5"
                  {...register('email', {
                    required: 'Email address is required.',
                    pattern: {
                      value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                      message: 'Please enter a valid email address.',
                    },
                  })}
                />
              </div>
              {errors.email && (
                <p className="mt-1 text-xs font-medium text-danger">{errors.email.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-ink">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="8+ characters"
                    className="input-field pl-10 pr-10 !py-2.5"
                    {...register('password', {
                      required: 'Password is required.',
                      minLength: { value: 8, message: 'At least 8 characters.' },
                    })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-subtle hover:text-ink"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-xs font-medium text-danger">{errors.password.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="confirmPassword" className="mb-1.5 block text-sm font-semibold text-ink">
                  Confirm password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
                  <input
                    id="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Repeat password"
                    className="input-field pl-10 !py-2.5"
                    {...register('confirmPassword', {
                      required: 'Please confirm your password.',
                      validate: (val) => val === passwordValue || 'Passwords do not match.',
                    })}
                  />
                </div>
                {errors.confirmPassword && (
                  <p className="mt-1 text-xs font-medium text-danger">
                    {errors.confirmPassword.message}
                  </p>
                )}
              </div>
            </div>

            <button type="submit" disabled={isSubmitting} className="btn-primary mt-2 w-full !py-3.5">
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating account...
                </>
              ) : (
                <>
                  Create Account &amp; Start
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 rounded-2xl border border-border bg-surface-muted/45 px-4 py-3 text-center text-sm text-ink-muted">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-primary hover:underline">
              Sign in →
            </Link>
          </div>
        </div>
      </div>

      <p className="text-center text-xs text-ink-subtle">
        MyDaily • Built with React, Spring Boot, PostgreSQL &amp; Flyway.
      </p>
    </div>
  );
}
