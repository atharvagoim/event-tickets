import { useQueryClient } from '@tanstack/react-query';
import { Link, NavLink, Outlet, useNavigate } from 'react-router';
import { sessionStore } from '../api/session-store';
import { useSession } from '../features/auth/useSession';

const pill = ({ isActive }: { isActive: boolean }) =>
  `rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
    isActive ? 'bg-white text-ink' : 'text-white/80 hover:bg-white/15 hover:text-white'
  }`;

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2" aria-label="Marquee home">
      <svg viewBox="0 0 36 24" className="h-6 w-9" aria-hidden="true">
        {[0, 11, 22].map((x) => (
          <path key={x} d={`M${x + 8} 0h6L${x + 6} 24H0z`} fill="currentColor" />
        ))}
      </svg>
      <span className="poster text-3xl">Marquee</span>
    </Link>
  );
}

export function AppLayout() {
  const session = useSession();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  async function signOut() {
    await navigate('/');
    sessionStore.set(null);
    queryClient.clear();
  }

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="bg-ink sr-only z-10 p-3 text-white focus:not-sr-only focus:absolute"
      >
        Skip to content
      </a>
      <header className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-4">
        <Logo />
        <nav
          aria-label="Main"
          className="bg-ink order-3 flex max-w-full items-center gap-1 overflow-x-auto rounded-full p-1 md:order-2"
        >
          {session ? (
            <>
              <NavLink to="/events" className={pill}>
                Events
              </NavLink>
              <NavLink to="/recommendations" className={pill}>
                For you
              </NavLink>
              <NavLink to="/bookings" className={pill}>
                My bookings
              </NavLink>
              <NavLink to="/support" className={pill}>
                Help
              </NavLink>
              {session.user.role === 'admin' && (
                <NavLink to="/admin" className={pill}>
                  Admin
                </NavLink>
              )}
            </>
          ) : (
            <>
              <NavLink to="/login" className={pill}>
                Sign in
              </NavLink>
              <NavLink to="/register" className={pill}>
                Register
              </NavLink>
            </>
          )}
        </nav>
        <div className="order-2 flex items-center gap-3 md:order-3">
          {session ? (
            <>
              <span className="text-muted hidden text-sm sm:inline">{session.user.name}</span>
              <button
                type="button"
                onClick={() => void signOut()}
                className="btn-secondary min-h-10"
              >
                Sign out
              </button>
            </>
          ) : (
            <Link to="/register" className="btn-primary min-h-10">
              Join us
            </Link>
          )}
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
        <Outlet />
      </main>
      <footer className="dark-surface bg-ink mt-10 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-8">
          <p className="poster text-4xl">Marquee</p>
          <p className="text-sm text-white/70">
            Event ticket booking · Concerts, festivals, theatre, comedy and sport
          </p>
        </div>
      </footer>
    </div>
  );
}
