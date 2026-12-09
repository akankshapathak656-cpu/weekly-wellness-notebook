import { Link, useLocation } from '@tanstack/react-router';
import {
  Flower2,
  Sun,
  BookOpen,
  ChartNoAxesCombined,
  ShieldCheck,
  ArrowUpRight,
  ChevronRight,
  Heart,
  Sparkles,
  Cloud,
  LogOut,
  X,
} from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { moods, stats, weekEntries } from '@/lib/journal';
import { useJournal } from './journal-provider';

const navigation = [
  { to: '/' as const, label: 'Today check-in', icon: Sun },
  { to: '/journal' as const, label: 'My journal', icon: BookOpen },
  { to: '/trends' as const, label: 'Mood trends', icon: ChartNoAxesCombined },
  { to: '/settings' as const, label: 'Privacy & settings', icon: ShieldCheck },
];

export function Shell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const { user, syncing, signIn, signUp, signOut } = useJournal();
  const [authOpen, setAuthOpen] = useState(false);
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);
    setSubmitting(true);

    const action = mode === 'signin' ? signIn : signUp;
    const { error } = await action(email.trim(), password);
    setSubmitting(false);

    if (error) {
      setAuthError(error);
      return;
    }

    setAuthSuccess(mode === 'signin' ? 'Signed in! Syncing your journal...' : 'Account created & signed in!');
    setEmail('');
    setPassword('');
    setTimeout(() => {
      setAuthOpen(false);
      setAuthSuccess(null);
    }, 800);
  };

  const userInitial = user?.email ? user.email.charAt(0).toUpperCase() : 'M';

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link to="/" className="brand">
          <span className="brand-mark">
            <Flower2 size={27} />
          </span>
          <span>
            mindspace<span className="brand-caption">A LITTLE SPACE FOR YOU</span>
          </span>
        </Link>
        <div className="nav-label">YOUR WELLNESS SPACE</div>
        <nav aria-label="Main navigation">
          {navigation.map((n) => (
            <Link key={n.to} to={n.to} className={`nav-item ${location.pathname === n.to ? 'active' : ''}`}>
              <n.icon size={19} />
              {n.label}
              {location.pathname === n.to && <span className="nav-dot" />}
            </Link>
          ))}
        </nav>
        <div className="sidebar-note">
          <span className="mini-flower">
            <Flower2 size={23} />
          </span>
          <p>
            Small check-ins.
            <br />
            Meaningful change.
          </p>
          <span>
            A few minutes for a kinder,
            <br />
            more connected you.
          </span>
        </div>
        <div className="sidebar-bottom">
          <ShieldCheck size={16} />
          <span>Your space. Your story.</span>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <span>
            Your daily dose of self-care <span className="top-spark">✧</span>
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              onClick={() => {
                setAuthError(null);
                setAuthSuccess(null);
                setAuthOpen(true);
              }}
              className="top-private"
              style={{ cursor: 'pointer', border: '1px solid var(--border)', background: 'var(--card)' }}
              title={user ? `Signed in as ${user.email}` : 'Sign in to sync your entries across devices'}
            >
              {user ? (
                <>
                  <Cloud size={15} />
                  <span>{syncing ? 'Syncing…' : user.email?.split('@')[0]}</span>
                  <span className="avatar">{userInitial}</span>
                </>
              ) : (
                <>
                  <ShieldCheck size={15} />
                  <span>Personal space · Sign in</span>
                  <span className="avatar">M</span>
                </>
              )}
            </button>
          </div>
        </header>

        <main>{children}</main>

        <footer>
          <span>
            <Flower2 size={15} /> Made for your peace of mind.
          </span>
          <span>One day at a time.</span>
        </footer>
      </div>

      {authOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Account & Cloud Sync"
          onClick={() => setAuthOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(24, 24, 27, 0.45)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            zIndex: 60,
          }}
        >
          <div
            className="card"
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: '410px', padding: '24px', position: 'relative' }}
          >
            <button
              type="button"
              onClick={() => setAuthOpen(false)}
              aria-label="Close"
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--muted-foreground)',
              }}
            >
              <X size={18} />
            </button>

            {user ? (
              <div>
                <div className="eyebrow">CLOUD SYNC ACTIVE</div>
                <h2 style={{ marginTop: '4px', fontSize: '1.25rem' }}>Your private sanctuary</h2>
                <p className="caption" style={{ marginTop: '6px' }}>
                  Signed in as <strong>{user.email}</strong>. Your check-ins, tags, and privacy preferences are
                  encrypted and isolated to your account.
                </p>
                <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={() => setAuthOpen(false)}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '10px',
                      border: '1px solid var(--border)',
                      background: 'var(--background)',
                      cursor: 'pointer',
                    }}
                  >
                    Done
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await signOut();
                      setAuthOpen(false);
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '8px 14px',
                      borderRadius: '10px',
                      border: 'none',
                      background: 'var(--primary)',
                      color: 'var(--primary-foreground)',
                      cursor: 'pointer',
                      fontWeight: 500,
                    }}
                  >
                    <LogOut size={15} /> Sign out
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div className="eyebrow">ACCOUNT & CLOUD BACKUP</div>
                <h2 style={{ marginTop: '4px', fontSize: '1.25rem' }}>
                  {mode === 'signin' ? 'Welcome back' : 'Create your private space'}
                </h2>
                <p className="caption" style={{ marginTop: '4px' }}>
                  {mode === 'signin'
                    ? 'Sign in to access your private synced journal from any device.'
                    : 'Create an account to securely back up and isolate your reflections.'}
                </p>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '6px',
                    marginTop: '16px',
                    padding: '4px',
                    borderRadius: '10px',
                    background: 'var(--muted)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signin');
                      setAuthError(null);
                    }}
                    style={{
                      padding: '7px',
                      borderRadius: '8px',
                      border: 'none',
                      cursor: 'pointer',
                      fontWeight: 500,
                      background: mode === 'signin' ? 'var(--card)' : 'transparent',
                    }}
                  >
                    Sign in
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signup');
                      setAuthError(null);
                    }}
                    style={{
                      padding: '7px',
                      borderRadius: '8px',
                      border: 'none',
                      cursor: 'pointer',
                      fontWeight: 500,
                      background: mode === 'signup' ? 'var(--card)' : 'transparent',
                    }}
                  >
                    Create account
                  </button>
                </div>

                <form onSubmit={handleAuthSubmit} style={{ marginTop: '16px', display: 'grid', gap: '12px' }}>
                  <label style={{ display: 'grid', gap: '4px', fontSize: '0.875rem' }}>
                    <span>Email</span>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      style={{
                        padding: '10px 12px',
                        borderRadius: '10px',
                        border: '1px solid var(--border)',
                        background: 'var(--background)',
                      }}
                    />
                  </label>

                  <label style={{ display: 'grid', gap: '4px', fontSize: '0.875rem' }}>
                    <span>Password</span>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      style={{
                        padding: '10px 12px',
                        borderRadius: '10px',
                        border: '1px solid var(--border)',
                        background: 'var(--background)',
                      }}
                    />
                  </label>

                  {authError && (
                    <p style={{ color: '#dc2626', fontSize: '0.825rem', margin: 0 }}>{authError}</p>
                  )}
                  {authSuccess && (
                    <p style={{ color: '#15803d', fontSize: '0.825rem', margin: 0 }}>{authSuccess}</p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    style={{
                      marginTop: '4px',
                      padding: '10px 16px',
                      borderRadius: '10px',
                      border: 'none',
                      background: 'var(--primary)',
                      color: 'var(--primary-foreground)',
                      fontWeight: 600,
                      cursor: submitting ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {submitting
                      ? 'Please wait…'
                      : mode === 'signin'
                      ? 'Sign in to MindSpace'
                      : 'Create private account'}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function Heading({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {children}
    </div>
  );
}

export function PageMeta(title: string, description: string) {
  return {
    meta: [
      { title: `${title} · MindSpace` },
      { name: 'description', content: description },
      { property: 'og:title', content: `${title} · MindSpace` },
      { property: 'og:description', content: description },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  };
}

export function WeekChart({ large = false }: { large?: boolean }) {
  const { entries } = useJournal();
  const week = weekEntries(entries);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - 6 + i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return { label: d.toLocaleDateString('en', { weekday: 'short' }), entry: week.find((e) => e.date === key) };
  });
  const points = days.flatMap((d, i) => (d.entry ? [`${45 + i * 73},${150 - (d.entry.mood - 1) * 29}`] : []));
  return (
    <div className={`week-chart ${large ? 'large' : ''}`}>
      <svg viewBox="0 0 520 190" role="img" aria-label="Mood scores over the last seven days">
        <defs>
          <linearGradient id="chart-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.15" />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[1, 2, 3, 4, 5].map((m) => (
          <g key={m}>
            <line
              x1="35"
              x2="495"
              y1={150 - (m - 1) * 29}
              y2={150 - (m - 1) * 29}
              stroke="var(--border)"
              strokeDasharray="4 5"
            />
            <text x="12" y={154 - (m - 1) * 29}>
              {m}
            </text>
          </g>
        ))}
        {points.length > 1 && (
          <>
            <polygon
              points={`${points[0]?.split(',')[0]},156 ${points.join(' ')} ${points.at(-1)?.split(',')[0]},156`}
              fill="url(#chart-fill)"
            />
            <polyline points={points.join(' ')} fill="none" stroke="var(--primary)" strokeWidth="3" strokeLinejoin="round" />
          </>
        )}
        {days.map((d, i) => (
          <g key={i}>
            {d.entry && (
              <circle
                cx={45 + i * 73}
                cy={150 - (d.entry.mood - 1) * 29}
                r="5"
                fill="var(--card)"
                stroke="var(--primary)"
                strokeWidth="3"
              />
            )}
            <text x={45 + i * 73} y="183" textAnchor="middle">
              {d.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export function WeeklyCard() {
  const { entries } = useJournal();
  const s = stats(weekEntries(entries));
  return (
    <section className="card weekly-card">
      <div className="card-title">
        <h2>Your week, at a glance</h2>
        <span className="small-label">LAST 7 DAYS</span>
      </div>
      <div className="week-score">
        <strong>
          {s.average.toFixed(1)}
          <span>/ 5</span>
        </strong>
        <span className="sage-pill">
          <Sparkles size={13} /> A little perspective
        </span>
      </div>
      <p className="caption">Your average mood this week</p>
      <WeekChart />
      <Link to="/trends" className="text-link">
        Explore your mood trends <ArrowUpRight size={16} />
      </Link>
    </section>
  );
}

export function GentleCard() {
  return (
    <section className="gentle-card">
      <div className="gentle-orb">
        <Flower2 size={42} strokeWidth={1} />
      </div>
      <span className="eyebrow">A GENTLE REMINDER</span>
      <h2>
        You don’t have to have
        <br />
        it all figured out.
      </h2>
      <p>
        Just showing up for yourself today
        <br />
        is a beautiful place to start.
      </p>
      <div className="gentle-bottom">
        <Heart size={14} /> Progress, not perfection.
      </div>
    </section>
  );
}

export function RecentEntries() {
  const { entries } = useJournal();
  return (
    <section className="recent-section">
      <div className="section-title">
        <h2>A little look back</h2>
        <Link to="/journal" className="text-link">
          View all entries <ChevronRight size={15} />
        </Link>
      </div>
      <div className="recent-grid">
        {entries.slice(0, 3).map((e) => (
          <Link to="/journal" key={e.id} className="card recent-card">
            <div className="recent-top">
              <span className={`mood-mini ${moods.find((m) => m.value === e.mood)?.color}`}>
                {moods.find((m) => m.value === e.mood)?.emoji}
              </span>
              <span>
                {new Date(e.date + 'T12:00:00').toLocaleDateString('en', { month: 'short', day: 'numeric' })}
                <small>{e.demo ? 'SAMPLE ENTRY' : 'YOUR ENTRY'}</small>
              </span>
              <ArrowUpRight size={16} />
            </div>
            <p>{e.note}</p>
            <div className="tag-row">
              {e.tags.slice(0, 2).map((t) => (
                <span className="entry-tag" key={t}>
                  {t}
                </span>
              ))}
            </div>
          </Link>
        ))}
        {!entries.length && <p className="caption">Your story starts with your first check-in.</p>}
      </div>
    </section>
  );
}
