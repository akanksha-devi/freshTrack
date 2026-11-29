import { Link } from 'react-router-dom';
import Brand from '../components/Brand.jsx';

export default function NotFound() {
  return (
    <div className="min-vh-100 d-flex flex-column align-items-center justify-content-center text-center px-3">
      <Link to="/" className="text-decoration-none mb-4"><Brand /></Link>
      <h1 className="display-5 fw-bold">This page doesn't exist</h1>
      <p className="text-stone mb-4">The link may be broken, or the page may have moved.</p>
      <Link to="/app/dashboard" className="btn btn-primary">Go to dashboard</Link>
    </div>
  );
}
