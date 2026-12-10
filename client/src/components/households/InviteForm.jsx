import { useState } from 'react';
import { getErrorMessage } from '../../services/api.js';

export default function InviteForm({ onInvite }) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null); // { token, invitation }
  const [copied, setCopied] = useState(false);

  const link = result ? `${window.location.origin}/invite/${result.token}` : '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Enter a valid email address');
    setBusy(true);
    setError('');
    try {
      setResult(await onInvite({ email: email.trim(), role }));
      setEmail('');
      setCopied(false);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setCopied(false); // clipboard blocked: the link field below can still be selected by hand
    }
  };

  return (
    <div>
      <form onSubmit={handleSubmit} noValidate className="row g-2 align-items-start">
        <div className="col-sm-6">
          <label htmlFor="invite-email" className="visually-hidden">Email address to invite</label>
          <input id="invite-email" type="email" className={`form-control${error ? ' is-invalid' : ''}`} placeholder="Email address to invite" value={email} onChange={(e) => { setEmail(e.target.value); setError(''); }} />
          {error && <div className="invalid-feedback">{error}</div>}
        </div>
        <div className="col-sm-3">
          <label htmlFor="invite-role" className="visually-hidden">Role</label>
          <select id="invite-role" className="form-select" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="member">Member</option>
            <option value="viewer">Viewer</option>
          </select>
        </div>
        <div className="col-sm-3 d-grid">
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Creating…' : 'Create invitation'}</button>
        </div>
      </form>

      {result && (
        <div className="invite-result mt-3" role="status">
          <p className="mb-2 fw-semibold">Invitation created for {result.invitation.email}</p>
          <p className="small text-stone mb-2">
            Send this link to them yourself. It is shown only now, works once, only for that email address,
            and expires in 7 days.
          </p>
          <div className="input-group">
            <input className="form-control" readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Invitation link" />
            <button type="button" className="btn btn-outline-secondary" onClick={copy}>{copied ? 'Copied' : 'Copy'}</button>
          </div>
          <button type="button" className="btn btn-link btn-sm px-0 mt-2" onClick={() => setResult(null)}>Hide link</button>
        </div>
      )}
    </div>
  );
}
