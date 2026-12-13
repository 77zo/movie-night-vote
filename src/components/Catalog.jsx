import { useEffect, useRef, useState } from 'react';
import { useDebounce } from '../hooks/common';
import { useI18n } from '../context/AppContext';
import { translateGenre } from '../i18n';
import { api } from '../api/client';
import FilmCard from './FilmCard';
import { Skeleton } from './UI';
export default function Catalog(props) {
  const { tr, t, lang } = useI18n();
  const [text, search] = useState(''),
    [genre, filter] = useState(''),
    [genres, setGenres] = useState([]),
    [sort, order] = useState('top');
  const [provider, choose] = useState('auto');
  const query = useDebounce(text.trim());
  return (
    <section className="catalog-section">
      <h2>{t.discoverFilms}</h2>
      <div className="row" role="group" aria-label={tr('Catalog source', 'مصدر الأفلام')}>
        {['auto', 'ghibli'].map((key) => (
          <button
            key={key}
            type="button"
            className={provider === key ? 'btn-primary' : 'btn-ghost'}
            aria-pressed={provider === key}
            onClick={() => {
              filter('');
              search('');
              choose(key);
            }}
          >
            {key === 'auto' ? tr('All movies', 'كل الأفلام') : tr('Studio Ghibli', 'استوديو غيبلي')}
          </button>
        ))}
      </div>
      <div className="filters panel">
        <label>
          {t.searchTitle}
          <input
            type="search"
            maxLength={100}
            value={text}
            onChange={(e) => search(e.target.value)}
            placeholder={t.searchPlaceholder}
          />
        </label>
        <label>
          {tr('Sort', 'الترتيب')}
          <select value={sort} onChange={(e) => order(e.target.value)}>
            <option value="top">{tr('Top', 'الأبرز')}</option>
            <option value="year">{tr('Newest', 'الأحدث')}</option>
            <option value="title">A–Z</option>
          </select>
        </label>
        <button
          className="btn-ghost"
          onClick={() => {
            filter('');
            search('');
          }}
        >
          {tr('Clear', 'مسح')}
        </button>
      </div>
      <div role="group" aria-label={t.genreLabel} className="chips">
        {['', ...genres].map((g) => (
          <button
            className={genre === g ? 'btn-primary' : 'btn-ghost'}
            key={g}
            aria-pressed={genre === g}
            onClick={() => filter(g)}
          >
            {g ? translateGenre(g, lang) : t.allGenres}
          </button>
        ))}
      </div>
      {/* Each query owns its pagination and cancellation state. */}
      <FilmResults
        key={JSON.stringify([query, genre, provider])}
        {...{ query, genre, provider, setGenres, sort, ...props }}
      />
    </section>
  );
}
function FilmResults({ query, genre, provider, setGenres, sort, nominees, pending, nominate }) {
  const { t, tr } = useI18n();
  const [source, setSource] = useState('');
  const [recover, setRecover] = useState(false);
  const degraded =
    ['stale', 'fallback', 'ghibli-stale'].includes(source) ||
    (provider === 'auto' && source.startsWith('ghibli'));
  const labels = {
    'ghibli-live': tr('Live results from Studio Ghibli API', 'نتائج مباشرة من واجهة أفلام غيبلي'),
    'ghibli-cache': tr('Saved Studio Ghibli films', 'نتائج غيبلي المحفوظة'),
    'ghibli-stale': tr(
      'Older saved Ghibli films. Reconnecting.',
      'أفلام غيبلي محفوظة سابقًا. جارٍ إعادة الاتصال.',
    ),
    live: tr('Live results from Cinemeta', 'نتائج مباشرة من Cinemeta'),
    cache: tr(
      'Saved Cinemeta results · less than one hour old',
      'نتائج Cinemeta محفوظة منذ أقل من ساعة',
    ),
    stale: tr(
      'Cinemeta unavailable. Showing older saved results. Retrying automatically.',
      'تعذّر الاتصال بـ Cinemeta. نعرض نتائج محفوظة أقدم ونحاول الاتصال تلقائيًا.',
    ),
    fallback: tr(
      'Movie service unavailable. Limited local selection. Retrying automatically.',
      'تعذّر الاتصال بخدمة الأفلام. نعرض مجموعة محلية محدودة ونحاول الاتصال تلقائيًا.',
    ),
    demo: tr('Demo mode · local films only', 'الوضع التجريبي · أفلام محلية فقط'),
  };
  const [films, set] = useState([]),
    [next, more] = useState(null),
    [skip, load] = useState(0),
    [retry, again] = useState(0),
    [busy, loading] = useState(true),
    [error, fail] = useState('');
  const sentinel = useRef();
  useEffect(() => {
    const ctl = new AbortController();
    async function fetchPage() {
      loading(true);
      fail('');
      try {
        let offset = skip,
          result;
        for (let i = 0; i < 3; i++) {
          result = await api(
            'movies',
            undefined,
            { q: query, genre, provider, skip: offset },
            ctl.signal,
          );
          if (['stale', 'fallback'].includes(result.source)) break;
          if (result.films.length || result.next === null) break;
          offset = result.next;
        }
        if (ctl.signal.aborted) return;
        setGenres(result.genres);
        setSource(result.source);
        setRecover(false);
        set((old) => [
          ...new Map([...(skip === 0 ? [] : old), ...result.films].map((f) => [f.id, f])).values(),
        ]);
        more(result.next);
      } catch (e) {
        if (!ctl.signal.aborted) {
          fail(e.message);
          setRecover(e.status === 0 || e.status >= 500);
        }
      } finally {
        if (!ctl.signal.aborted) loading(false);
      }
    }
    fetchPage();
    return () => ctl.abort();
  }, [query, genre, provider, setGenres, retry, skip]);
  // Resume immediately when connectivity or visibility returns. Avoid overlapping requests.
  useEffect(() => {
    if (busy || (!recover && !degraded)) return;
    const resume = () => {
      if (!document.hidden && navigator.onLine) again((n) => n + 1);
    };
    const timer = setTimeout(resume, 30000);
    window.addEventListener('online', resume);
    document.addEventListener('visibilitychange', resume);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('online', resume);
      document.removeEventListener('visibilitychange', resume);
    };
  }, [busy, recover, degraded]);
  useEffect(() => {
    if (
      !sentinel.current ||
      !window.IntersectionObserver ||
      busy ||
      error ||
      next === null ||
      !films.length
    )
      return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) load(next);
    });
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [next, busy, error, films.length]);
  const sorted = [...films];
  if (sort === 'year') sorted.sort((a, b) => parseInt(b.year) - parseInt(a.year));
  if (sort === 'title') sorted.sort((a, b) => a.title.localeCompare(b.title));
  return (
    <>
      {source && (
        <div role="status" data-source={source} className={degraded ? 'alert' : 'credit'}>
          {provider === 'auto' &&
            source.startsWith('ghibli') &&
            tr(
              'Cinemeta unavailable. Retrying automatically. ',
              'تعذّر الاتصال بـ Cinemeta. نحاول تلقائيًا. ',
            )}
          {labels[source]}{' '}
          {degraded && !busy && !error && (
            <button className="btn-ghost" onClick={() => again((n) => n + 1)}>
              {t.retry}
            </button>
          )}
        </div>
      )}
      <div className="grid">
        {sorted.map((film) => (
          <FilmCard
            key={film.id}
            film={film}
            nominate={nominate}
            busy={pending === 'nominate' + film.id}
            added={nominees.find((n) => n.movie_id === film.id)}
          />
        ))}
      </div>
      {busy ? (
        <Skeleton label={t.loadingFilms} />
      ) : error ? (
        <p className="alert" role="alert">
          {error}
          <button onClick={() => again(retry + 1)}>{t.retry}</button>
        </p>
      ) : degraded ? null : next !== null ? (
        <button ref={sentinel} className="btn-ghost" onClick={() => load(next)}>
          {t.loadMore}
        </button>
      ) : (
        !films.length && <p>{t.noMatchingFilms}</p>
      )}
    </>
  );
}
