import React from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldAlert,
  ArrowRight,
  Flame,
  ShieldCheck,
  Clock,
  ScrollText,
  Lock,
  User,
  UserCheck,
  WifiOff,
  AlertTriangle,
  CheckCircle2,
  Database,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { isConfigured } from '../services/supabase';
import { isOperatorOrAdmin } from '../utils/permissions';
import { PWAInstallButton } from '../components/PWAInstallButton';

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Submit Emergency Request',
    badge: 'REQUESTED',
    badgeClass: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
    iconBg: 'border-red-500/30 bg-red-600/15 text-red-400',
    icon: Flame,
    description:
      'An authorized user submits an emergency access request specifying the incident context, reason for access, target protected resource, and requested duration (5, 15, 30, or 60 minutes).',
  },
  {
    step: '02',
    title: 'Operator or Admin Review',
    badge: 'REVIEW',
    badgeClass: 'border-purple-500/30 bg-purple-500/10 text-purple-300',
    iconBg: 'border-purple-500/30 bg-purple-600/15 text-purple-400',
    icon: ShieldCheck,
    description:
      'An authorized security operator or administrator inspects the incident details and justification, then either approves the request or rejects it with a recorded reason.',
  },
  {
    step: '03',
    title: 'Temporary Access & Expiry',
    badge: 'TIME-LIMITED',
    badgeClass: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    iconBg: 'border-emerald-500/30 bg-emerald-600/15 text-emerald-400',
    icon: Clock,
    description:
      'Approved access grants a temporary session tied to an explicit expiration timestamp. Access can be revoked early and automatically expires and locks once that time passes.',
  },
  {
    step: '04',
    title: 'Audit Trail',
    badge: 'RECORDED',
    badgeClass: 'border-blue-500/30 bg-blue-500/10 text-blue-300',
    iconBg: 'border-blue-500/30 bg-blue-600/15 text-blue-400',
    icon: ScrollText,
    description:
      'Request creation, approval or rejection decisions, document opens, manual revocations, and expirations are recorded in the audit trail with timestamps and details.',
  },
];

const ROLES = [
  {
    title: 'Standard User',
    role: 'user',
    accent: 'border-slate-700 bg-slate-800/70 text-slate-300',
    icon: User,
    items: [
      'Submits emergency access requests with reason and duration',
      'Opens approved protected documents while the session is valid',
      'Views their own active sessions, request history, and audit entries',
    ],
  },
  {
    title: 'Security Operator',
    role: 'operator',
    accent: 'border-blue-500/30 bg-blue-500/10 text-blue-300',
    icon: UserCheck,
    items: [
      'Reviews pending requests with incident context and justification',
      'Approves or rejects emergency requests (with a required reason)',
      'Monitors and revokes active elevated access sessions',
    ],
  },
  {
    title: 'Administrator',
    role: 'admin',
    accent: 'border-purple-500/30 bg-purple-500/10 text-purple-300',
    icon: ShieldAlert,
    items: [
      'Reviews and authorizes requests in the Admin Console',
      'Manages which protected documents are Break-Glass eligible',
      'Audits actions across all users, resources, and sessions',
    ],
  },
];

export function Landing() {
  const { user, role, loading } = useAuth();
  const isAuthenticated = Boolean(user);
  const secondaryPath = isOperatorOrAdmin(role) ? '/admin' : '/emergency-access';
  const secondaryLabel = isOperatorOrAdmin(role) ? 'Open Admin Console' : 'Request Emergency Access';

  return (
    <div className="min-h-screen bg-[#070C1E] text-slate-100 relative overflow-x-clip">
      {/* Subtle ambient glows matching Login & Admin views */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-48 -left-48 h-[32rem] w-[32rem] rounded-full bg-red-600/10 blur-3xl" />
        <div className="absolute top-1/3 -right-48 h-[28rem] w-[28rem] rounded-full bg-blue-600/10 blur-3xl" />
      </div>

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#070C1E]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-red-500/40 bg-gradient-to-br from-red-600 to-rose-800 text-white shadow-lg shadow-red-950/50">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <span className="block font-mono text-sm font-extrabold tracking-wider text-white">
                BREAK GLASS
              </span>
              <span className="hidden text-[10px] font-medium text-slate-400 sm:block">
                Emergency Access Management
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 text-xs font-semibold text-slate-400 md:flex">
            <a href="#workflow" className="transition-colors hover:text-white">
              Workflow
            </a>
            <a href="#roles" className="transition-colors hover:text-white">
              Roles
            </a>
            <a href="#offline" className="transition-colors hover:text-white">
              Offline Support
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <PWAInstallButton />
            {!loading && isAuthenticated ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-bold text-white shadow-lg shadow-red-950/40 transition-colors hover:bg-red-500"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-bold text-white shadow-lg shadow-red-950/40 transition-colors hover:bg-red-500"
              >
                <span>Sign In</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10">
        {/* Hero Section */}
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 sm:pt-16 lg:pb-24 lg:pt-20">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-widest text-red-400">
                <Lock className="h-3.5 w-3.5" />
                <span>Time-Limited Emergency Access</span>
              </div>

              <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-5xl sm:leading-[1.1]">
                Controlled access to protected documents when incidents happen.
              </h1>

              <p className="mt-5 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
                BreakGlass replaces standing privileged access with a structured emergency workflow.
                Authorized personnel request temporary access to a specific resource, an operator or
                administrator approves or rejects it, access expires automatically, and every action
                is logged in the audit trail.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                {!loading && isAuthenticated ? (
                  <>
                    <Link
                      to="/dashboard"
                      className="inline-flex items-center gap-2 rounded-xl border border-red-400/30 bg-gradient-to-r from-red-600 to-rose-600 px-5 py-3 text-sm font-bold text-white shadow-xl shadow-red-950/50 transition-colors hover:from-red-500 hover:to-rose-500"
                    >
                      <span>Open Dashboard</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      to={secondaryPath}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#0B132B] px-5 py-3 text-sm font-semibold text-slate-200 transition-colors hover:border-slate-600 hover:text-white"
                    >
                      <span>{secondaryLabel}</span>
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      to="/login"
                      className="inline-flex items-center gap-2 rounded-xl border border-red-400/30 bg-gradient-to-r from-red-600 to-rose-600 px-5 py-3 text-sm font-bold text-white shadow-xl shadow-red-950/50 transition-colors hover:from-red-500 hover:to-rose-500"
                    >
                      <span>Sign In</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <a
                      href="#workflow"
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#0B132B] px-5 py-3 text-sm font-semibold text-slate-200 transition-colors hover:border-slate-600 hover:text-white"
                    >
                      <span>View Workflow</span>
                    </a>
                  </>
                )}
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-slate-800/80 pt-5 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  Approval required before access
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-amber-400" />
                  5 / 15 / 30 / 60 minute windows
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Database className="h-3.5 w-3.5 text-blue-400" />
                  {isConfigured ? 'Online Supabase mode' : 'Local browser storage mode'}
                </span>
              </div>
            </div>

            {/* Lifecycle Preview Card */}
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0B132B] shadow-2xl">
                <div className="h-1 bg-gradient-to-r from-red-600 via-amber-500 to-emerald-500" />
                <div className="border-b border-slate-800/80 px-5 py-4 flex items-center justify-between">
                  <div>
                    <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-slate-400">
                      Access Lifecycle
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-white">
                      Request to Automatic Lockout
                    </p>
                  </div>
                  <span className="font-mono text-[10px] font-semibold text-slate-500">
                    4 STAGES
                  </span>
                </div>

                <div className="divide-y divide-slate-800/70">
                  {[
                    {
                      label: 'Emergency Request',
                      detail: 'Reason, resource & duration submitted',
                      tag: 'PENDING',
                      tagClass: 'text-amber-400',
                    },
                    {
                      label: 'Operator / Admin Decision',
                      detail: 'Manually approved or rejected with reason',
                      tag: 'APPROVED',
                      tagClass: 'text-emerald-400',
                    },
                    {
                      label: 'Temporary Lease Active',
                      detail: 'Document accessible until expires_at',
                      tag: '15 MIN',
                      tagClass: 'text-blue-400',
                    },
                    {
                      label: 'Expiration & Audit Entry',
                      detail: 'Access revoked/locked and logged',
                      tag: 'EXPIRED',
                      tagClass: 'text-slate-400',
                    },
                  ].map((item, idx) => (
                    <div key={item.label} className="flex items-center justify-between gap-3 px-5 py-3.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 font-mono text-[11px] font-bold text-slate-300">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-white">{item.label}</p>
                          <p className="truncate text-[11px] text-slate-400">{item.detail}</p>
                        </div>
                      </div>
                      <span className={`shrink-0 font-mono text-[10px] font-bold ${item.tagClass}`}>
                        {item.tag}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Workflow Section */}
        <section id="workflow" className="border-t border-slate-800/80 bg-slate-950/60 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-bold uppercase tracking-widest text-red-400">
                How BreakGlass Works
              </p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Four controlled steps from request to expiry
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Every emergency elevation follows the same transparent path so teams can respond
                quickly without leaving permanent permissions behind.
              </p>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {WORKFLOW_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="flex flex-col rounded-2xl border border-slate-800 bg-[#0B132B] p-5 transition-colors hover:border-slate-700"
                  >
                    <div className="flex items-center justify-between">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-xl border ${item.iconBg}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className={`rounded border px-2 py-0.5 font-mono text-[10px] font-bold ${item.badgeClass}`}>
                        {item.step}
                      </span>
                    </div>

                    <h3 className="mt-4 text-sm font-bold text-white">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-400">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Roles Section */}
        <section id="roles" className="border-t border-slate-800/80 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-bold uppercase tracking-widest text-purple-400">
                Role Separation
              </p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Clear responsibilities for requesters and reviewers
              </h2>
            </div>

            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {ROLES.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.role} className="rounded-2xl border border-slate-800 bg-[#0B132B] p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <Icon className="h-5 w-5 text-slate-300" />
                        <h3 className="text-base font-bold text-white">{item.title}</h3>
                      </div>
                      <span className={`rounded border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${item.accent}`}>
                        {item.role}
                      </span>
                    </div>

                    <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-slate-400">
                      {item.items.map((bullet) => (
                        <li key={bullet} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-500" />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Honest Offline Support & Limitations Section */}
        <section id="offline" className="border-t border-slate-800/80 bg-slate-950/60 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="rounded-2xl border border-slate-800 bg-[#0B132B] p-6 sm:p-8">
              <div className="grid gap-8 lg:grid-cols-12">
                <div className="lg:col-span-6">
                  <div className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-amber-400">
                    <WifiOff className="h-4 w-4" />
                    <span>Offline Availability & Storage</span>
                  </div>
                  <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-white">
                    Works offline after your first online visit
                  </h2>
                  <p className="mt-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
                    The production build registers a service worker that caches the application shell,
                    routes, bundled fonts, and static assets so BreakGlass can reload without a network
                    connection. Updates prompt you before reloading so an active session is never interrupted.
                  </p>
                  <p className="mt-3 text-xs leading-relaxed text-slate-400 sm:text-sm">
                    When Supabase environment variables are not configured, the full request, review,
                    temporary access, revocation, expiry, and audit workflow runs against local browser
                    storage (<code className="font-mono text-slate-200">localStorage</code>) on this device.
                  </p>
                </div>

                <div className="lg:col-span-6">
                  <div className="rounded-xl border border-amber-500/25 bg-amber-950/15 p-5">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      <span>Current Limitations</span>
                    </div>
                    <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-300">
                      <li>
                        • Offline requests, approvals, revocations, and audit logs are stored on
                        this device only and are <strong className="text-amber-200">not visible</strong> to
                        people on other disconnected devices.
                      </li>
                      <li>
                        • Reconnecting to the internet does <strong className="text-amber-200">not</strong>{' '}
                        automatically sync local records to a server or other browsers.
                      </li>
                      <li>
                        • Offline Mode uses unencrypted browser storage intended for prototyping;
                        it is <strong className="text-amber-200">not tamper-proof or production-secure</strong>{' '}
                        for real industrial emergency operations.
                      </li>
                      <li>
                        • When Supabase is configured, private API responses are{' '}
                        <strong className="text-amber-200">not</strong> cached in the service worker;
                        server operations require connectivity and never silently fall back to local storage.
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800/80 pt-6">
                <p className="text-xs text-slate-400">
                  {isAuthenticated
                    ? `Signed in as ${user.email}. Return to your workspace anytime.`
                    : 'Sign in with a local demo account or your configured backend account to begin.'}
                </p>
                <div className="flex flex-wrap gap-3">
                  {isAuthenticated ? (
                    <Link
                      to="/dashboard"
                      className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-red-500"
                    >
                      <span>Open Dashboard</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  ) : (
                    <Link
                      to="/login"
                      className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-red-500"
                    >
                      <span>Go to Sign In</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-slate-800/80 bg-[#070C1E] py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:px-6">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-red-500/80" />
            <span className="font-mono font-semibold text-slate-400">BREAK GLASS</span>
            <span>— Emergency Access Management System</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/login" className="transition-colors hover:text-slate-300">
              Sign In
            </Link>
            <Link to="/dashboard" className="transition-colors hover:text-slate-300">
              Dashboard
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default Landing;
