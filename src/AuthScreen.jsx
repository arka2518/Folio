import React, { useEffect, useRef, useState } from 'react';
import { BookOpenText, Eye, EyeOff } from 'lucide-react';

function PasswordField({ label, name, signup, confirm }) {
  const [visible, setVisible] = useState(false);
  return <label>{label}<span className="auth-password">
    <input name={name} type={visible ? 'text' : 'password'} autoComplete={signup ? 'new-password' : 'current-password'} required minLength={signup ? 8 : undefined} placeholder={confirm ? 'Repeat your password' : signup ? 'At least 8 characters' : 'Enter your password'}/>
    <button type="button" aria-label={(visible ? 'Hide ' : 'Show ') + label.toLowerCase()} aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={17}/> : <Eye size={17}/>}</button>
  </span></label>;
}


function CardBackground() {
  return <svg className="auth-wave" viewBox="0 0 440 620" preserveAspectRatio="none" aria-hidden="true">
    {Array.from({ length: 24 }, (_, i) => <path key={i} transform={`translate(0 ${i * 12})`} d="M-45 100 C100 -90 160 -80 240 50 S370 215 490 45"/>)}
  </svg>;
}

function HeroPanel({ type, activeView, title, text, buttonText, onToggle }) {
  const active = type === activeView;
  return <section className={'login-hero ' + type} data-active={active} inert={!active} aria-hidden={!active}>
    <span className="login-brand"><BookOpenText size={18}/> Folio</span>
    <h2>{title}</h2><p>{text}</p>
    <button type="button" onClick={onToggle}>{buttonText}</button>
  </section>;
}

function EmailField() {
  return <label>Email address<input name="email" type="email" autoComplete="email" required placeholder="you@example.com"/></label>;
}

function LoginForm({ onReset }) {
  return <>
    <EmailField/>
    <PasswordField label="Password" name="password"/>
    <button type="button" className="text-button auth-forgot" onClick={onReset}>Forgot password?</button>
  </>;
}

function RegisterForm() {
  return <>
    <label>Full name<input name="name" autoComplete="name" required placeholder="Enter your name"/></label>
    <EmailField/>
    <PasswordField label="Password" name="password" signup/>
    <PasswordField label="Confirm password" name="confirm" signup confirm/>
  </>;
}

function FormPanel({ type, active, reset, onReset, onBack }) {
  const register = type === 'register';
  const [message, setMessage] = useState('');
  const title = useRef(null);
  useEffect(() => {
    setMessage('');
    if (active) title.current?.focus({ preventScroll:true });
  }, [active, reset]);

  function submit(event) {
    event.preventDefault();
    const fields = event.currentTarget.elements;
    if (register && fields.confirm.value !== fields.password.value) {
      fields.confirm.setCustomValidity('Passwords must match');
      fields.confirm.reportValidity();
      return;
    }
    setMessage(reset ? 'Email recovery requires a connected account service' : 'Email accounts require a connected account service');
  }

  return <section className={'login-form ' + type} data-active={active} inert={!active} aria-hidden={!active}>
    <h1 ref={title} tabIndex={-1}>{reset ? 'Reset password' : register ? 'Sign Up' : 'Login'}</h1>
    <p>{reset ? 'Enter your account email address.' : 'Or use your email address'}</p>
    <form key={reset ? 'reset' : type} onSubmit={submit} onChange={event => {
      event.currentTarget.elements.confirm?.setCustomValidity('');
      setMessage('');
    }}>
      {register ? <RegisterForm/> : reset ? <EmailField/> : <LoginForm onReset={onReset}/>}
      <button className="button primary">{reset ? 'Request reset link' : register ? 'Sign Up' : 'Login'}</button>
      {message && <p role="status">{message}</p>}
    </form>
    {reset && <button type="button" className="text-button" onClick={onBack}>Back to sign in</button>}
  </section>;
}

export default function AuthScreen() {
  const [activeView, setActiveView] = useState('login');
  const [reset, setReset] = useState(false);
  function toggleView() {
    setReset(false);
    setActiveView(view => view === 'login' ? 'register' : 'login');
  }
  return <main className="auth-screen"><section className="card login-card" data-view={activeView} aria-label="Folio account access">
    <div className="login-background" aria-hidden="true"><CardBackground/></div>
    <HeroPanel type="register" activeView={activeView} title="Welcome back" text="Log in to review your expenses" buttonText="Login" onToggle={toggleView}/>
    <FormPanel type="register" active={activeView === 'register'}/>
    <HeroPanel type="login" activeView={activeView} title="Hello there" text="Begin your personal ledger and keep your spending organised" buttonText="Sign up" onToggle={toggleView}/>
    <FormPanel type="login" active={activeView === 'login'} reset={reset} onReset={() => setReset(true)} onBack={() => setReset(false)}/>
  </section></main>;
}
