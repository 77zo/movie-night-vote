import { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation, useParams, Link } from 'react-router-dom';
import { useAuth, useI18n } from './context/AppContext';
import RequireAuth from './components/RequireAuth';
import TopBar from './components/TopBar';
import { Skeleton } from './components/UI';
import { useDocumentTitle } from './hooks/common';
const Login = lazy(() => import('./pages/LoginPage')),
  Lobby = lazy(() => import('./pages/LobbyPage')),
  Profile = lazy(() => import('./pages/ProfilePage')),
  Room = lazy(() => import('./pages/RoomPage'));
function RoomRoute() {
  const { code } = useParams();
  return <Room key={code} />;
}
function Missing() {
  const { t, tr } = useI18n();
  useDocumentTitle('404');
  return (
    <>
      <h1>404 · {tr('Page not found', 'الصفحة غير موجودة')}</h1>
      <Link to="/">{t.rooms}</Link>
    </>
  );
}
export default function App() {
  const where = useLocation(),
    { user } = useAuth(),
    { t } = useI18n();
  useEffect(() => {
    window.scrollTo(0, 0);
    const main = document.querySelector('main');
    const focus = () => {
      const h = main.querySelector('h1');
      if (h) {
        h.tabIndex = -1;
        h.focus({ preventScroll: true });
        if (window.innerWidth > 780)
          main.querySelector('.auth input, .twocol input')?.focus({ preventScroll: true });
        return true;
      }
    };
    if (focus()) return;
    const observer = new MutationObserver(() => {
      if (focus()) observer.disconnect();
    });
    observer.observe(main, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [where.pathname, user?.id]);
  return (
    <div className="app-shell">
      <TopBar />
      <main id="main" tabIndex="-1">
        <Suspense fallback={<Skeleton label={t.openingApp} />}>
          <Routes>
            <Route
              path="/login"
              element={user ? <Navigate replace to={where.state?.from || '/'} /> : <Login />}
            />
            <Route element={<RequireAuth />}>
              <Route index element={<Lobby />} />
              <Route path="profile" element={<Profile />} />
              <Route path="room/:code" element={<RoomRoute />} />
            </Route>
            <Route path="*" element={<Missing />} />
          </Routes>
        </Suspense>
      </main>
      <footer>CPIT-405 · Motaz Alsayed · Abdulaziz Bukhari · Abdulmalik Aldhahri</footer>
    </div>
  );
}
