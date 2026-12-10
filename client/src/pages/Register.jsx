import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import AuthShell from '../components/AuthShell.jsx';
import useAuth from '../hooks/useAuth.js';
import { getErrorMessage, getFieldErrors } from '../services/api.js';

// Mirrors the server's rules so people get feedback before sending the form.
function validate(f) {
  const e = {};
  if (f.name.trim().length < 2) e.name = 'Name must be at least 2 characters';
  if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = 'Enter a valid email address';
  if (f.password.length < 8) e.password = 'Password must be at least 8 characters';
  else if (!/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) e.password = 'Password needs at least one letter and one number';
  return e;
}

export default function Register() {
  const { register } = useAuth();
  const location = useLocation();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);
  const nameRef = useRef(null);

  useEffect(() => {
    nameRef.current?.focus();
  }, []);

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    setServerError('');
    try {
      await register({ name: form.name.trim(), email: form.email.trim(), password: form.password });
    } catch (err) {
      setErrors(getFieldErrors(err));
      setServerError(getErrorMessage(err));
      setBusy(false);
    }
  };

  const input = (name, labelText, type, autoComplete, hint, ref) => (
    <div className="mb-3">
      <label htmlFor={name} className="form-label fw-semibold">{labelText}</label>
      <input ref={ref} id={name} name={name} type={type} autoComplete={autoComplete} className={`form-control${errors[name] ? ' is-invalid' : ''}`} value={form[name]} onChange={handleChange} />
      {errors[name] ? <div className="invalid-feedback">{errors[name]}</div> : hint && <div className="form-text">{hint}</div>}
    </div>
  );

  return (
    <AuthShell
      title="Create your account"
      subtitle="It takes a minute. You can add a household later."
      footer={<>Already registered? <Link to="/login" state={location.state}>Log in</Link></>}
    >
      {serverError && <div className="alert alert-danger" role="alert">{serverError}</div>}
      <form onSubmit={handleSubmit} noValidate>
        {input('name', 'Name', 'text', 'name', undefined, nameRef)}
        {input('email', 'Email', 'email', 'email')}
        {input('password', 'Password', 'password', 'new-password', 'At least 8 characters, with a letter and a number.')}
        <button type="submit" className="btn btn-primary w-100 mt-2" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
      </form>
    </AuthShell>
  );
}
