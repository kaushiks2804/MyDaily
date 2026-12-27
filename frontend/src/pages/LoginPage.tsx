import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Flame,
  Leaf,
  Loader2,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
  Trophy,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../api/client';

interface LoginFormValues {
  email: string;
  password: string;
}

export function LoginPage() {
  const { login, theme, toggleTheme } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const fromPath = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      await login(values.email.trim(), values.password);
      toast.success('Welcome back to MyDaily.');
      navigate(fromPath, { replace: true });
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Unable to sign in. Please check your credentials.'));
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col justify-between bg-bg px-4 py-6 sm:px-6">
      {/* Subtle Top Bar */}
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

      {/* Centered Split Auth Card */}
      <div className="mx-auto my-6 grid w-full max-w-5xl overflow-hidden rounded-3xl border border-border bg-surface shadow-card lg:grid-cols-12">
        {/* Left Visual Showcase Panel */}
        <div
          className="relative hidden flex-col justify-between overflow-hidden p-10 text-white lg:col-span-6 lg:flex"
          style={{
            background: 'linear-gradient(145deg, #2E6B42 0%, #247885 55%, #C18824 100%)',
          }}
        >
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-12 h-56 w-56 rounded-full bg-amber-200/20 blur-3xl" />

          <div className="relative flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/25 bg-white/15 backdrop-blur-sm">
              <Leaf className="h-6 w-6 text-white" />
            </div>
            <div>
              <p className="text-lg font-extrabold tracking-tight">MyDaily</p>
              <p className="text-xs text-white/80">Your Personal Productivity OS</p>
            </div>
          </div>

          <div className="relative space-y-6">
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight">
              Your streak is waiting. Step right back in.
            </h1>
            <p className="text-sm leading-relaxed text-white/85">
              Pick up today&apos;s tasks, tick off your habit matrix, and keep climbing from Starter to Champion all year long.
            </p>

            {/* Floating Mini Trophy Preview */}
            <div className="rounded-2xl border border-white/25 bg-white/12 p-4 backdrop-blur-md">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-300/25 text-amber-200">
                    <Trophy className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-amber-200">
                      Gold League
                    </p>
                    <p className="text-sm font-bold">740 trophies earned</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-1 text-xs font-bold">
                  <Flame className="h-3.5 w-3.5 text-amber-200" /> 18d
                </span>
              </div>
              <div className="mt-3 space-y-2 border-t border-white/15 pt-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-white/95">
                    <span className="flex h-4 w-4 items-center justify-center rounded bg-emerald-400 text-emerald-950">
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </span>
                    Java Practice &amp; DSA
                  </span>
                  <span className="font-bold text-amber-200">+45</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-white/95">
                    <span className="flex h-4 w-4 items-center justify-center rounded bg-emerald-400 text-emerald-950">
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </span>
                    Perfect Checklist Day (5/5)
                  </span>
                  <span className="font-bold text-amber-200">+40</span>
                </div>
              </div>
            </div>
          </div>

          <div className="relative flex flex-wrap items-center gap-4 text-xs font-medium text-white/85">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-amber-200" /> PostgreSQL-persisted
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-4 w-4 text-amber-200" /> BCrypt &amp; HttpOnly JWT
            </span>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="flex flex-col justify-center p-8 sm:p-12 lg:col-span-6">
          <div className="mb-6 flex items-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-teal text-white shadow-glow">
              <Leaf className="h-4 w-4" />
            </div>
            <span className="text-base font-bold text-ink">MyDaily</span>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-primary">Welcome Back</p>
            <h2 className="mt-1.5 text-3xl font-extrabold tracking-tight text-ink">Sign in</h2>
            <p className="mt-1.5 text-sm text-ink-muted">
              Enter your details to open your personal workspace.
            </p>
          </div>

          {serverError && (
            <div className="mt-6 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-5" noValidate>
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
                  className="input-field pl-10 !py-3"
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
                <p className="mt-1.5 text-xs font-medium text-danger">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-ink">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className="input-field pl-10 pr-11 !py-3"
                  {...register('password', { required: 'Password is required.' })}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-subtle transition-colors hover:text-ink"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1.5 text-xs font-medium text-danger">{errors.password.message}</p>
              )}
            </div>

            <button type="submit" disabled={isSubmitting} className="btn-primary w-full !py-3.5 !text-sm">
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign In to MyDaily
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-7 rounded-2xl border border-border bg-surface-muted/45 px-4 py-3.5 text-center text-sm text-ink-muted">
            New to MyDaily?{' '}
            <Link to="/register" className="font-bold text-primary hover:underline">
              Create your free account →
            </Link>
          </div>
        </div>
      </div>

      <p className="text-center text-xs text-ink-subtle">
        MyDaily • Your data stays private inside your local PostgreSQL database.
      </p>
    </div>
  );
}
