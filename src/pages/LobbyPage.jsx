import { useState } from 'react';
import { api } from '../api/client';
import { useAuth, useI18n } from '../context/AppContext';
import { useDocumentTitle } from '../hooks/common';
import { Field, Skeleton } from '../components/UI';
import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { count } from '../utils/initials';
export default function Lobby() {
  const { user } = useAuth(),
    { t, tr, lang } = useI18n();
  useDocumentTitle(t.rooms);
  const [q, search] = useState(''),
    [phase, filter] = useState(''),
    [code, setCode] = useState('');
  const [rooms, setRooms] = useState(null);
  const shown = rooms?.filter(
    (r) => (!phase || r.phase === phase) && r.title.toLowerCase().includes(q.toLowerCase()),
  );
  const last = rooms?.find((r) => Number(r.recent) === 1);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const phaseLabel = {
    nominating: t.phaseNominating,
    voting: t.phaseVoting,
    closed: t.phaseClosed,
  };

  useEffect(() => {
    const c = new AbortController();
    api('rooms', undefined, {}, c.signal)
      .then(setRooms)
      .catch((e) => {
        if (!c.signal.aborted) {
          setError(e.message);
          setRooms([]);
        }
      });
    return () => c.abort();
  }, []);

  async function submit(e, op) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const code = await api(op, Object.fromEntries(new FormData(e.target)));
      navigate('/room/' + code);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <header className="marquee">
        <span className="eyebrow">{t.eyebrowRooms}</span>
        <h1>{t.lobbyTitle}</h1>
        <p>
          {t.welcomeUser} <strong>{user.name}</strong>. {t.lobbySub}
        </p>
      </header>

      {last && (
        <Link className="room-card-link panel" to={'/room/' + last.code}>
          {tr('Continue', 'متابعة')} · {last.title}
        </Link>
      )}
      <div className="twocol">
        <form className="panel" onSubmit={(e) => submit(e, 'create')}>
          <h2>{t.hostNight}</h2>
          <p className="muted-sub">{t.hostSub}</p>
          <Field label={t.roomName} name="title" maxLength={100} placeholder={t.roomPlaceholder} />
          <button className="btn-primary" disabled={busy}>
            {t.createRoom}
          </button>
        </form>

        <form className="panel" onSubmit={(e) => submit(e, 'join')}>
          <h2>{t.joinFriends}</h2>
          <p className="muted-sub">{t.joinSub}</p>
          <Field
            label={t.inviteCode}
            name="code"
            pattern="[0-9A-F]{8}"
            value={code}
            inputMode="text"
            autoCapitalize="characters"
            spellCheck={false}
            className="code-input"
            hint={tr(
              'Paste a link or enter 8 digits (0–9, A–F)',
              'ألصق الرابط أو اكتب ٨ خانات من 0–9 وA–F',
            )}
            onChange={(e) => {
              const raw = e.target.value.trim().toUpperCase();
              e.target.value = raw.match(/ROOM\/([A-F0-9]{8})/)?.[1] || raw;
              setCode(e.target.value);
            }}
          />
          <button className="btn-primary" disabled={busy}>
            {t.joinRoom}
          </button>
        </form>
      </div>

      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}

      <section className="rooms-section">
        <div className="section-head">
          <h2>{t.myRooms}</h2>
          {rooms && <span className="count-pill">{rooms.length}</span>}
        </div>
        <div className="row">
          <label>
            {tr('Find rooms', 'بحث عن غرفة')}
            <input type="search" value={q} onChange={(e) => search(e.target.value)} />
          </label>
          <label>
            {tr('Phase', 'المرحلة')}
            <select value={phase} onChange={(e) => filter(e.target.value)}>
              <option value="">{tr('All', 'الكل')}</option>
              {Object.entries(phaseLabel).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        </div>
        {rooms === null ? (
          <Skeleton label={t.loadingRooms} />
        ) : shown.length ? (
          <ul className="room-list">
            {shown.map((r) => (
              <li key={r.code} className="room-item">
                <Link to={'/room/' + r.code} className="room-card-link">
                  <div>
                    <strong className="room-title">{r.title}</strong>
                    <span className="room-code-mini">{r.code}</span>
                    <small>
                      {count(r.size, lang, 'members')} · {t.round} {r.round_no}{' '}
                      {r.phase === 'voting' && !r.voted && tr('· Your turn', '· دورك للتصويت')}
                    </small>
                  </div>
                  <span className={`phase-badge phase-${r.phase}`}>
                    {phaseLabel[r.phase] || r.phase}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty-state">
            <p>{t.noRooms}</p>
          </div>
        )}
      </section>
    </>
  );
}
