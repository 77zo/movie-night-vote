import { Component, useRef, useEffect, useState, useId } from 'react';
import { useI18n } from '../context/AppContext';
export class ErrorBoundary extends Component {
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state?.failed ? (
      <main role="alert">
        <h1>Something went wrong · تعذّر عرض الصفحة</h1>
        <button onClick={() => location.reload()}>Reload · إعادة التحميل</button>
      </main>
    ) : (
      this.props.children
    );
  }
}
export function Skeleton({ label }) {
  return <div className="skeleton" role="status" aria-label={label} />;
}
export function Modal({ title, close, children, confirm }) {
  const ref = useRef(),
    id = useId(),
    { tr } = useI18n();
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={close}>
      <h2 id={id}>{title}</h2>
      {children}
      <div className="row">
        <button className="btn-ghost" onClick={close}>
          {confirm ? tr('Cancel', 'إلغاء') : tr('Back', 'رجوع')}
        </button>
        {confirm && (
          <button
            className="btn-primary"
            onClick={() => {
              close();
              confirm();
            }}
          >
            {tr('Confirm', 'تأكيد')}
          </button>
        )}
      </div>
    </dialog>
  );
}
export function Poster({ src, alt = '', className = 'poster' }) {
  const [broken, set] = useState(null),
    { t } = useI18n();
  return !src || broken === src ? (
    <div className={className + ' blank'} aria-label={t.posterUnavailable} role="img">
      ◇
    </div>
  ) : (
    <img
      loading="lazy"
      decoding="async"
      width="300"
      height="450"
      className={className}
      src={src}
      alt={alt}
      onError={() => set(src)}
    />
  );
}
export function Field({ label, hint, compare, ...props }) {
  const id = useId(),
    [error, set] = useState(''),
    { tr } = useI18n();
  function validate(el) {
    let message = '';
    if (compare && el.value !== el.form.elements.password.value)
      message = tr('Passwords do not match', 'كلمتا المرور غير متطابقتين');
    else if (el.name === 'password' && new TextEncoder().encode(el.value).length > 72)
      message = tr('Maximum 72 bytes', 'الحد الأقصى ٧٢ بايت');
    else if (
      (!el.value.trim() && !['password', 'current', 'confirm'].includes(el.name)) ||
      !el.value ||
      el.validity.patternMismatch ||
      el.validity.tooShort ||
      el.validity.typeMismatch
    )
      message = hint || tr('Check this field', 'تحقق من هذا الحقل');
    el.setCustomValidity(message);
    set(message);
  }
  return (
    <label>
      {label}
      <input
        {...props}
        required
        aria-invalid={!!error}
        aria-describedby={id}
        onInvalid={(e) => validate(e.target)}
        onBlur={(e) => {
          if (e.target.value) validate(e.target);
        }}
        onChange={(e) => {
          props.onChange?.(e);
          validate(e.target);
          if (props.name === 'password') {
            const c = e.target.form.elements.confirm;
            if (c?.value) c.dispatchEvent(new Event('invalid'));
          }
        }}
      />
      <small id={id} className={error ? 'invalid' : ''}>
        {error || hint}
      </small>
    </label>
  );
}
export function Passwords({ register = true }) {
  const [shown, set] = useState(false),
    [password, change] = useState(''),
    { t, tr } = useI18n();
  const type = shown ? 'text' : 'password';
  return (
    <>
      <Field
        label={t.password}
        name="password"
        type={type}
        minLength={register ? 8 : 1}
        autoComplete={register ? 'new-password' : 'current-password'}
        onChange={(e) => change(e.target.value)}
        hint={
          register
            ? tr(
                'At least 8 characters. Mix letters and numbers.',
                '٨ أحرف على الأقل. امزج الحروف والأرقام.',
              )
            : undefined
        }
      />
      {register && (
        <>
          <meter
            aria-label={tr('Strength', 'القوة')}
            max="3"
            value={
              Number(password.length >= 8) +
              Number(/\p{L}/u.test(password)) +
              Number(/\d/.test(password))
            }
          />
          <Field
            type={type}
            label={tr('Confirm password', 'تأكيد كلمة المرور')}
            autoComplete="new-password"
            name="confirm"
            compare
          />
        </>
      )}
      <button type="button" className="link" aria-pressed={shown} onClick={() => set(!shown)}>
        {shown ? tr('Hide password', 'إخفاء كلمة المرور') : tr('Show password', 'عرض كلمة المرور')}
      </button>
    </>
  );
}
