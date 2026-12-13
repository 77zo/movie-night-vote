import { createContext, useContext, useEffect, useState } from 'react';
import { useStored } from '../hooks/common';
import { api } from '../api/client';
import { STRINGS } from '../i18n';
const Auth = createContext(),
  Theme = createContext(),
  Locale = createContext(),
  Toast = createContext();
export const useAuth = () => useContext(Auth);
export const useTheme = () => useContext(Theme);
export const useI18n = () => useContext(Locale);
export const useToast = () => useContext(Toast);
export default function Providers({ children }) {
  // Remove invitation codes left by earlier releases on this origin.
  useEffect(() => {
    try {
      for (const key of Object.keys(localStorage))
        if (/^last-\d+$/.test(key)) localStorage.removeItem(key);
    } catch {
      /* private mode */
    }
  }, []);
  const [user, setUser] = useState();
  const [theme, setTheme] = useStored(
    'mnv-theme',
    window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
  );
  const [locale, setLang] = useStored('mnv-lang', 'en');
  const lang = locale === 'ar' ? 'ar' : 'en',
    t = STRINGS[lang];
  const [online, setOnline] = useState(navigator.onLine),
    [error, setError] = useState(''),
    [notice, toast] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => toast(''), 3000);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    root.dataset.theme = theme;
    document
      .querySelector('meta[name=theme-color]')
      ?.setAttribute('content', theme === 'dark' ? '#0f1412' : '#173e30');
  }, [theme, lang]);
  useEffect(() => {
    const ctl = new AbortController(),
      opts = { signal: ctl.signal };
    window.addEventListener('expired', () => setUser(null), opts);
    for (const type of ['offline', 'online'])
      window.addEventListener(type, () => setOnline(navigator.onLine), opts);
    api('me', undefined, {}, ctl.signal)
      .then(setUser)
      .catch((e) => {
        if (!ctl.signal.aborted) setError(e.message);
      });
    return () => ctl.abort();
  }, []);
  const tr = (en, ar) => (lang === 'ar' ? ar : en);
  return (
    <Auth.Provider
      value={{
        user,
        setUser,
        logout: () =>
          api('logout', {})
            .then(() => {
              // Clear both the invite route and Router state before another account signs in.
              window.history.replaceState(null, '', '#/login');
              window.location.reload();
            })
            .catch((e) => toast(e.message)),
      }}
    >
      <Theme.Provider
        value={{ theme, toggleTheme: () => setTheme(theme === 'dark' ? 'light' : 'dark') }}
      >
        <Locale.Provider
          value={{ t, lang, tr, toggleLang: () => setLang(lang === 'ar' ? 'en' : 'ar') }}
        >
          <Toast.Provider value={toast}>
            {!online && (
              <div role="alert" className="alert">
                {tr('Offline · waiting for connection', 'انقطع الاتصال، بانتظار عودة الشبكة')}
              </div>
            )}
            {error ? (
              <main>
                <p role="alert">{error}</p>
                <button onClick={() => location.reload()}>{t.retry}</button>
              </main>
            ) : user === undefined ? (
              <main role="status">{t.openingApp}</main>
            ) : (
              children
            )}
            <div role="status" className="toast">
              {notice}
            </div>
          </Toast.Provider>
        </Locale.Provider>
      </Theme.Provider>
    </Auth.Provider>
  );
}
