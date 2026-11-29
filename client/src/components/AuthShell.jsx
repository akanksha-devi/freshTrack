import { Link } from 'react-router-dom';
import Brand from './Brand.jsx';

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="auth-shell">
      <aside className="auth-aside">
        <Link to="/" className="text-decoration-none"><Brand light /></Link>
        <div>
          <p className="auth-aside-line">Use it before it expires.</p>
          <p className="auth-aside-sub">Your pantry, your dates, your records.</p>
        </div>
      </aside>
      <main className="auth-main">
        <div className="auth-card">
          <Link to="/" className="text-decoration-none d-lg-none mb-4 d-inline-block"><Brand /></Link>
          <h1 className="h3 fw-bold mb-1">{title}</h1>
          <p className="text-stone mb-4">{subtitle}</p>
          {children}
          <p className="text-stone mt-4 mb-0">{footer}</p>
        </div>
      </main>
    </div>
  );
}
