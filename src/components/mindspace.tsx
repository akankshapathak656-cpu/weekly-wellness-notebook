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
  ExternalLink,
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

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96Z"
      />
    </svg>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const { user, spreadsheetUrl, syncing, signInWithGoogle, signOut } = useJournal();
  const [authOpen, setAuthOpen] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [simpleUser, setSimpleUser] = useState<{ email: string } | null>(() => {
    try {
      const saved = localStorage.getItem('mindspace_simple_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [simpleEmail, setSimpleEmail] = useState('');

  const handleSimpleLogin = (e: FormEvent) => {
    e.preventDefault();
    const email = simpleEmail.trim() || 'teacher@gmail.com';
    const next = { email };
    localStorage.setItem('mindspace_simple_user', JSON.stringify(next));
    setSimpleUser(next);
    setSimpleEmail('');
    setAuthOpen(false);
  };

  const handleDemoSignIn = () => {
    const next = { email: 'demo.teacher@gmail.com' };
    localStorage.setItem('mindspace_simple_user', JSON.stringify(next));
    setSimpleUser(next);
    setAuthOpen(false);
  };

  const handleSimpleLogout = () => {
    localStorage.removeItem('mindspace_simple_user');
    setSimpleUser(null);
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setRedirecting(true);
    const { error } = await signInWithGoogle();
    setRedirecting(false);
    if (error) {
      setAuthError(error);
      return;
    }
    setAuthOpen(false);
  };

  const activeEmail = user?.email || simpleUser?.email;
  const displayName = user?.name || activeEmail?.split('@')[0] || 'Personal space';
  const userInitial = (displayName.charAt(0) || 'M').toUpperCase();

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
                setAuthOpen(true);
              }}
              className="top-private"
              style={{ cursor: 'pointer', border: '1px solid var(--border)', background: 'var(--card)' }}
              title={activeEmail ? `Signed in as ${activeEmail}` : 'Sign in with Google or quick demo login'}
            >
              {user || simpleUser ? (
                <>
                  <Cloud size={15} />
                  <span>{user && syncing ? 'Syncing Sheet…' : displayName}</span>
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

            {simpleUser && !user && (
              <button
                type="button"
                onClick={handleSimpleLogout}
                style={{
                  padding: '6px 10px',
                  borderRadius: '999px',
                  border: '1px solid var(--border)',
                  background: 'var(--background)',
                  cursor: 'pointer',
                  fontSize: '0.8rem',
                }}
              >
                Logout
              </button>
            )}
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
          aria-label="Google Sheets Account Sync"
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
                <div className="eyebrow">GOOGLE SHEETS SYNC ACTIVE</div>
                <h2 style={{ marginTop: '4px', fontSize: '1.25rem' }}>Your private journal sheet</h2>
                <p className="caption" style={{ marginTop: '6px' }}>
                  Signed in as <strong>{user.email}</strong>. Every mood check-in, note, tag, and preference is saved
                  automatically in your private <strong>MindSpace Journal</strong> Google Sheet.
                </p>

                {spreadsheetUrl && (
                  <a
                    href={spreadsheetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      marginTop: '14px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '0.875rem',
                      fontWeight: 500,
                      color: 'var(--primary)',
                    }}
                  >
                    Open MindSpace Journal in Google Sheets <ExternalLink size={14} />
                  </a>
                )}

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
            ) : simpleUser ? (
              <div>
                <div className="eyebrow">DEMO / EMAIL SESSION ACTIVE</div>
                <h2 style={{ marginTop: '4px', fontSize: '1.25rem' }}>Signed in for testing</h2>
                <p className="caption" style={{ marginTop: '6px' }}>
                  Signed in as <strong>{simpleUser.email}</strong>.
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
                    onClick={() => {
                      handleSimpleLogout();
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
                    <LogOut size={15} /> Logout
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div className="eyebrow">GOOGLE SIGN-IN & SHEETS BACKUP</div>
                <h2 style={{ marginTop: '4px', fontSize: '1.25rem' }}>Continue with Google</h2>
                <p className="caption" style={{ marginTop: '6px' }}>
                  Sign in with Google to automatically create and sync your private <strong>MindSpace Journal</strong>{' '}
                  spreadsheet in Google Drive.
                </p>

                {authError && (
                  <p style={{ color: '#dc2626', fontSize: '0.825rem', marginTop: '12px', marginBottom: 0 }}>
                    {authError}
                  </p>
                )}

                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={redirecting}
                  style={{
                    marginTop: '18px',
                    width: '100%',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '10px',
                    padding: '11px 16px',
                    borderRadius: '10px',
                    border: '1px solid var(--border)',
                    background: 'var(--background)',
                    color: 'var(--foreground)',
                    fontWeight: 600,
                    cursor: redirecting ? 'not-allowed' : 'pointer',
                  }}
                >
                  <GoogleIcon />
                  <span>{redirecting ? 'Connecting to Google…' : 'Continue with Google'}</span>
                </button>

                <div style={{ marginTop: '16px', paddingTop: '14px', borderTop: '1px solid var(--border)' }}>
                  <div className="eyebrow">QUICK GMAIL / DEMO ACCESS</div>
                  <form onSubmit={handleSimpleLogin} style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                    <input
                      type="email"
                      placeholder="name@gmail.com"
                      value={simpleEmail}
                      onChange={(e) => setSimpleEmail(e.target.value)}
                      style={{
                        flex: 1,
                        padding: '8px 10px',
                        borderRadius: '8px',
                        border: '1px solid var(--border)',
                        background: 'var(--background)',
                        color: 'var(--foreground)',
                      }}
                    />
                    <button
                      type="submit"
                      style={{
                        padding: '8px 12px',
                        borderRadius: '8px',
                        border: '1px solid var(--border)',
                        background: 'var(--card)',
                        cursor: 'pointer',
                        fontWeight: 500,
                      }}
                    >
                      Login
                    </button>
                  </form>

                  <button
                    type="button"
                    onClick={handleDemoSignIn}
                    style={{
                      marginTop: '8px',
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: '8px',
                      border: 'none',
                      background: 'var(--primary)',
                      color: 'var(--primary-foreground)',
                      cursor: 'pointer',
                      fontWeight: 500,
                    }}
                  >
                    1-Click Demo Teacher Login
                  </button>
                </div>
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

