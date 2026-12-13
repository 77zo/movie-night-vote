import { useState, useEffect } from 'react';
import { useAuth, useI18n, useToast } from '../context/AppContext';
import { api } from '../api/client';
import { Field, Modal, Passwords } from '../components/UI';
import { useDocumentTitle } from '../hooks/common';
import { initials } from '../utils/initials';
export default function ProfilePage() {
  const { user, setUser } = useAuth(),
    { t, tr, lang } = useI18n(),
    toast = useToast();
  const [name, change] = useState(user.name),
    [pending, set] = useState(''),
    [error, fail] = useState(''),
    [dialog, ask] = useState(null);
  useDocumentTitle(t.profile);
  useEffect(() => {
    const c = new AbortController();
    api('me', undefined, {}, c.signal)
      .then(setUser)
      .catch((e) => {
        if (!c.signal.aborted) fail(e.message);
      });
    return () => c.abort();
  }, [setUser]);
  async function save(op, form) {
    set(op);
    fail('');
    try {
      const result = await api(op, Object.fromEntries(new FormData(form)));
      setUser(op === 'delete_account' ? null : result);
      if (op !== 'profile') form.reset();
      else change(result.name);
      toast(t.profileSaved);
    } catch (e) {
      fail(e.message);
    } finally {
      set('');
    }
  }
  const remove = tr('Delete account', 'حذف الحساب');
  return (
    <section className="panel narrow profile-card">
      <div className="avatar lg">{initials(user.name)}</div>
      <h1>{t.profile}</h1>
      <p>
        {user.email} · {t.rooms} {user.rooms}{' '}
        {user.created_at && (
          <>
            · {tr('Since', 'منذ')}{' '}
            {new Date(user.created_at.replace(' ', 'T')).toLocaleDateString(lang)}
          </>
        )}
      </p>
      {Object.entries({
        profile: t.saveProfile,
        password: tr('Change password', 'تغيير كلمة المرور'),
        email: tr('Change email', 'تغيير البريد'),
        delete_account: remove,
      }).map(([op, label]) => (
        <form
          key={op}
          onSubmit={(e) => {
            e.preventDefault();
            if (op === 'delete_account') ask(e.currentTarget);
            else save(op, e.currentTarget);
          }}
        >
          {op === 'profile' ? (
            <Field
              name="name"
              label={t.displayName}
              value={name}
              onChange={(e) => change(e.target.value)}
              maxLength={80}
            />
          ) : (
            <>
              <h2>{label}</h2>
              <Field
                label={tr('Current password', 'كلمة المرور الحالية')}
                type="password"
                name="current"
                autoComplete="current-password"
              />
            </>
          )}
          {op === 'password' && <Passwords />}
          {op === 'email' && <Field name="email" label={t.email} type="email" maxLength={254} />}
          <button
            disabled={!!pending || (op === 'profile' && name.trim() === user.name)}
            className={op === 'delete_account' ? 'btn-ghost invalid' : 'btn-primary'}
          >
            {pending === op ? t.pleaseWait : label}
          </button>
        </form>
      ))}
      {error && (
        <p role="alert" className="alert">
          {error}
        </p>
      )}
      {dialog && (
        <Modal
          title={remove}
          close={() => ask(null)}
          confirm={() => save('delete_account', dialog)}
        >
          {tr('This permanently removes your account.', 'سيُحذف حسابك نهائيًا.')}
        </Modal>
      )}
    </section>
  );
}
