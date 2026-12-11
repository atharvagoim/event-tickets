import { useQueryClient } from '@tanstack/react-query';
import { Link, NavLink, Outlet, useNavigate } from 'react-router';
import { sessionStore } from '../api/session-store';
import { useSession } from '../features/auth/useSession';

const link = ({ isActive }: { isActive: boolean }) =>
  `rounded-full px-3 py-2 text-sm font-semibold whitespace-nowrap ${isActive ? 'bg-ink text-paper' : 'hover:bg-ink/5'}`;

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
      <a href="#main" className="bg-card sr-only z-10 p-3 focus:not-sr-only focus:absolute">
        Skip to content
      </a>
      <header className="border-line border-b">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="font-display text-2xl font-extrabold">
            Marquee<span className="text-flame">.</span>
          </Link>
          <nav aria-label="Main" className="flex flex-wrap items-center gap-1">
            {session ? (
              <>
                <NavLink to="/events" className={link}>
                  Events
                </NavLink>
                <NavLink to="/recommendations" className={link}>
                  For you
                </NavLink>
                <NavLink to="/bookings" className={link}>
                  My bookings
                </NavLink>
                <NavLink to="/support" className={link}>
                  Help
                </NavLink>
                {session.user.role === 'admin' && (
                  <NavLink to="/admin" className={link}>
                    Admin
                  </NavLink>
                )}
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="hover:bg-ink/5 cursor-pointer rounded-full px-3 py-2 text-sm font-semibold"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={link}>
                  Sign in
                </NavLink>
                <NavLink to="/register" className={link}>
                  Register
                </NavLink>
              </>
            )}
          </nav>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>
      <footer className="border-line text-muted border-t py-6 text-center text-sm">
        Marquee · Event ticket booking
      </footer>
    </div>
  );
}
