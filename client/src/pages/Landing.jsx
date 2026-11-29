import { Link } from 'react-router-dom';
import Brand from '../components/Brand.jsx';
import ExpiryBadge from '../components/ExpiryBadge.jsx';
import useAuth from '../hooks/useAuth.js';

export default function Landing() {
  const { status } = useAuth();
  const signedIn = status === 'authenticated';

  return (
    <div className="landing">
      <header className="landing-bar">
        <Link to="/" className="text-decoration-none"><Brand /></Link>
        <div className="d-flex gap-2">
          {signedIn ? (
            <Link to="/app/dashboard" className="btn btn-primary">Open your pantry</Link>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline-secondary">Log in</Link>
              <Link to="/register" className="btn btn-primary">Create account</Link>
            </>
          )}
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy">
            <h1>Know what is in your kitchen before it goes off.</h1>
            <p className="lead">
              Log what you buy with its printed date. FreshTrack shows what to use first,
              records what you eat, and keeps your pantry honest.
            </p>
            <div className="d-flex flex-wrap gap-2">
              <Link to={signedIn ? '/app/pantry/new' : '/register'} className="btn btn-primary btn-lg">
                {signedIn ? 'Add an item' : 'Start tracking'}
              </Link>
              {!signedIn && <Link to="/login" className="btn btn-outline-secondary btn-lg">I already have an account</Link>}
            </div>
          </div>

          <div className="shelf" aria-label="The three expiry states">
            <div className="shelf-row">
              <ExpiryBadge status="fresh" large />
              <p>More days left than your alert window. Nothing to do yet.</p>
            </div>
            <div className="shelf-row">
              <ExpiryBadge status="expiring_soon" large />
              <p>Inside your alert window. Plan to use it first.</p>
            </div>
            <div className="shelf-row">
              <ExpiryBadge status="expired" large />
              <p>Past the printed date. Check the pack and use your judgement.</p>
            </div>
          </div>
        </section>

        <section className="landing-points">
          <div>
            <h2>Add what you buy</h2>
            <p>Name, quantity, storage place and the date on the pack. Cost is optional.</p>
          </div>
          <div>
            <h2>See what needs eating first</h2>
            <p>Status is worked out from the dates every time you look, so it never goes stale.</p>
          </div>
          <div>
            <h2>Record what you use</h2>
            <p>Log each meal against an item. FreshTrack won't let you use more than you have.</p>
          </div>
        </section>
      </main>

      <footer className="landing-foot">
        Dates are the labels printed by the manufacturer. FreshTrack helps you prioritise; it can't tell you whether food is safe.
      </footer>
    </div>
  );
}
