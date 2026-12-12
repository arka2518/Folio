import React, { useEffect, useRef, useState } from 'react';
import { SignIn, SignUp } from '@clerk/react';
import { BookOpenText } from 'lucide-react';

const formAppearance = {
  variables: {
    colorPrimary:'var(--primary)',
    colorPrimaryForeground:'var(--primary-text)',
    colorBackground:'var(--surface)',
    colorForeground:'var(--ink)',
    colorMutedForeground:'var(--muted)',
    colorInput:'var(--input)',
    colorInputForeground:'var(--ink)',
  },
  elements: {
    rootBox: { width:'100%' },
    cardBox: { width:'100%', boxShadow:'none', background:'transparent', overflow:'visible' },
    card: { width:'100%', boxShadow:'none', background:'transparent', padding:'0 8px' },
    footer: { background:'transparent' },
    headerTitle: { fontSize:'clamp(22px,3vw,30px)', letterSpacing:'-.7px' },
    formButtonPrimary: { borderRadius:'32px', letterSpacing:'1px', textTransform:'uppercase', fontSize:'12px' },
  },
};

const componentProps = {
  routing:'hash',
  appearance:formAppearance,
  fallback:<p role="status">Loading form…</p>,
};

function CardBackground() {
  return <svg className="auth-wave" viewBox="0 0 440 620" preserveAspectRatio="none" aria-hidden="true">
    {Array.from({ length:24 }, (_, index) => (
      <path key={index} transform={'translate(0 ' + index * 12 + ')'} d="M-45 100 C100 -90 160 -80 240 50 S370 215 490 45"/>
    ))}
  </svg>;
}

export default function AuthScreen({ signInUrl, signUpUrl, guestUrl, clerkReady = false }) {
  const [view, setView] = useState(null);
  const form = useRef(null);
  const focusForm = useRef(false);

  useEffect(() => { document.title = 'Folio — Account access'; }, []);

  useEffect(() => {
    function syncView() {
      const current = new URL(location.href);
      const pathname = current.pathname.replace(/\/$/, '');
      if (pathname !== signInUrl && pathname !== signUpUrl) {
        const destination = new URL(signInUrl, current.origin);
        destination.search = current.search;
        if (current.hash && !destination.searchParams.has('redirect_url')) {
          destination.searchParams.set('redirect_url', current.href);
        }
        history.replaceState(history.state, '', destination);
      }
      setView(pathname === signUpUrl ? 'register' : 'login');
    }

    syncView();
    window.addEventListener('popstate', syncView);
    return () => window.removeEventListener('popstate', syncView);
  }, [signInUrl, signUpUrl]);

  useEffect(() => {
    if (!view || !form.current) return;
    form.current.scrollTop = 0;
    if (!focusForm.current) return;
    focusForm.current = false;
    form.current.focus({ preventScroll:true });
  }, [view]);

  const registering = view === 'register';

  function toggleView() {
    const destination = new URL(registering ? signInUrl : signUpUrl, location.origin);
    const redirect = new URL(location.href).searchParams.get('redirect_url');
    if (redirect) destination.searchParams.set('redirect_url', redirect);
    history.pushState(null, '', destination);
    focusForm.current = true;
    setView(registering ? 'login' : 'register');
  }

  function renderForm() {
    if (!view) return <p role="status">Loading sign-in…</p>;
    if (!clerkReady) return <LoginPreview {...{ registering, guestUrl }}/>;
    return registering ? <SignUp {...componentProps}/> : <SignIn {...componentProps}/>;
  }

  return <main className="auth-screen"><section className="card login-card" data-view={view || 'login'} aria-label="Folio account access">
    <div className="login-hero">
      <CardBackground/>
      <div className="login-hero-content">
        <div className="login-brand"><BookOpenText size={18} aria-hidden="true"/> Folio</div>
        <h2>{registering ? 'Welcome back' : 'Hello there'}</h2>
        <p>{registering ? 'Log in to review your expenses' : 'Begin your personal ledger and keep your spending organised'}</p>
        <button type="button" onClick={toggleView} disabled={!view}>{registering ? 'Login' : 'Sign up'}</button>
      </div>
    </div>
    <section className="login-form" ref={form} tabIndex={-1} aria-label={registering ? 'Sign up' : 'Log in'}>
      {renderForm()}
    </section>
  </section></main>;
}

function LoginPreview({ registering, guestUrl }) {
  return <div className="login-preview">
    <h1>{registering ? 'Sign Up' : 'Login'}</h1>
    <fieldset disabled aria-label={registering ? 'Sign-up fields' : 'Login fields'}>
      {registering && <label>Full name<input type="text" placeholder="Enter your name"/></label>}
      <label>Email address<input type="email" placeholder="you@example.com"/></label>
      <label>Password<input type="password" placeholder={registering ? 'At least 8 characters' : 'Enter your password'}/></label>
      {registering
        ? <label>Confirm password<input type="password" placeholder="Repeat your password"/></label>
        : <button className="text-button" type="button">Forgot password?</button>}
      <button className="button primary" type="button">{registering ? 'Sign Up' : 'Login'}</button>
    </fieldset>
    <a className="button" href={guestUrl}>Continue as guest</a>
  </div>;
}
