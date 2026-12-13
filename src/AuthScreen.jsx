import React, { useEffect, useId, useRef, useState } from 'react';
import { BookOpenText, Eye, EyeOff } from 'lucide-react';

function CardBackground() {
  return <svg className="auth-wave" viewBox="0 0 440 620" preserveAspectRatio="none" aria-hidden="true">
    {Array.from({ length:24 }, (_, index) => (
      <path key={index} transform={'translate(0 ' + index * 12 + ')'} d="M-45 100 C100 -90 160 -80 240 50 S370 215 490 45"/>
    ))}
  </svg>;
}

export default function AuthScreen({ signInUrl, signUpUrl, guestUrl }) {
  const [registering, setRegistering] = useState(() => location.pathname.replace(/\/$/, '') === signUpUrl);
  const form = useRef(null);
  const focusForm = useRef(false);

  useEffect(() => { document.title = 'Folio — Account access'; }, []);

  useEffect(() => {
    const syncView = () => setRegistering(location.pathname.replace(/\/$/, '') === signUpUrl);
    window.addEventListener('popstate', syncView);
    return () => window.removeEventListener('popstate', syncView);
  }, [signUpUrl]);

  useEffect(() => {
    if (!form.current) return;
    form.current.scrollTop = 0;
    if (!focusForm.current) return;
    focusForm.current = false;
    form.current.focus({ preventScroll:true });
  }, [registering]);

  function toggleView() {
    history.pushState(null, '', registering ? signInUrl : signUpUrl);
    focusForm.current = true;
    setRegistering(!registering);
  }

  return <main className="auth-screen"><section className="card login-card" data-view={registering ? 'register' : 'login'} aria-label="Folio account access">
    <div className="login-hero">
      <CardBackground/>
      <div className="login-hero-content">
        <div className="login-brand"><BookOpenText size={18} aria-hidden="true"/> Folio</div>
        <h2>{registering ? 'Welcome back' : 'Hello there'}</h2>
        <p>{registering ? 'Log in to review your expenses' : 'Begin your personal ledger and keep your spending organised'}</p>
        <button type="button" onClick={toggleView}>{registering ? 'Login' : 'Sign up'}</button>
      </div>
    </div>
    <section className="login-form" ref={form} tabIndex={-1} aria-label={registering ? 'Sign up' : 'Log in'}>
      <LoginPreview key={registering ? 'register' : 'login'} registering={registering} guestUrl={guestUrl}/>
    </section>
  </section></main>;
}

function PasswordField({ label, placeholder }) {
  const id = useId();
  const [visible, setVisible] = useState(false);

  return <div className="login-password">
    <label htmlFor={id}>{label}</label>
    <div className="login-password-input">
      <input id={id} type={visible ? 'text' : 'password'} placeholder={placeholder} autoComplete="off"/>
      <button
        type="button"
        aria-controls={id}
        aria-label={(visible ? 'Hide ' : 'Show ') + label.toLowerCase()}
        onClick={() => setVisible(previous => !previous)}
      >
        {visible ? <Eye size={16} aria-hidden="true"/> : <EyeOff size={16} aria-hidden="true"/>}
      </button>
    </div>
  </div>;
}

function LoginPreview({ registering, guestUrl }) {
  return <div className="login-preview">
    <h1>{registering ? 'Sign Up' : 'Login'}</h1>
    <fieldset aria-label={registering ? 'Sign-up fields' : 'Login fields'}>
      {registering && <label>Full name<input type="text" placeholder="Enter your name" disabled/></label>}
      <label>Email address<input type="email" placeholder="you@example.com" disabled/></label>
      <PasswordField label="Password" placeholder={registering ? 'At least 8 characters' : 'Enter your password'}/>
      {registering
        ? <PasswordField label="Confirm password" placeholder="Repeat your password"/>
        : <button className="text-button" type="button" disabled>Forgot password?</button>}
      <button className="button primary" type="button" disabled>{registering ? 'Sign Up' : 'Login'}</button>
    </fieldset>
    <a className="button" href={guestUrl}>Continue as guest</a>
  </div>;
}

