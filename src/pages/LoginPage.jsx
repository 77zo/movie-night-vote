import { useState } from 'react';
import { api } from '../api/client';
import { useAuth, useI18n } from '../context/AppContext';
import { useDocumentTitle } from '../hooks/common';
import { Field, Passwords } from '../components/UI';
export default function Login() {
  const { setUser: onUser } = useAuth(),
    { t } = useI18n();
  useDocumentTitle(t.signInBtn);
  const [register, setRegister] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      onUser(
        await api(register ? 'register' : 'login', Object.fromEntries(new FormData(e.target))),
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="entry">
      <header className="cover">
        <div className="reel" aria-hidden="true">
          ◉
        </div>
        <span className="eyebrow">{t.eyebrowHero}</span>
        <h1>
          {t.heroTitle1}
          <br />
          {t.heroTitle2}
        </h1>
        <p>{t.heroSub}</p>
      </header>
      <section className="auth">
        <h2>{register ? t.createAccountTitle : t.welcomeBack}</h2>
        <p className="muted-sub">{register ? t.registerSub : t.loginSub}</p>
        <form key={String(register)} onSubmit={submit}>
          {register && <Field label={t.yourName} name="name" maxLength={80} autoComplete="name" />}
          <Field
            label={t.email}
            type="email"
            name="email"
            maxLength={254}
            autoComplete="email"
            placeholder={t.emailPlaceholder}
          />
          <Passwords register={register} />
          {error && (
            <p className="alert" role="alert">
              {error}
            </p>
          )}
          <button className="btn-primary full" disabled={busy}>
            {busy ? t.pleaseWait : register ? t.createAccountBtn : t.signInBtn}
          </button>
        </form>
        <button
          type="button"
          className="link switch-auth"
          onClick={() => {
            setRegister(!register);
            setError('');
          }}
        >
          {register ? t.alreadyRegistered : t.newHere}
        </button>
      </section>
    </div>
  );
}
