import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState.jsx';

export default function ComingSoon({ title, phase, text }) {
  return (
    <>
      <h1 className="page-title">{title}</h1>
      <EmptyState
        icon="bi-hourglass-split"
        title={`${title} is not built yet`}
        message={`${text} It is planned for ${phase}.`}
        action={<Link to="/app/pantry" className="btn btn-primary">Go to pantry</Link>}
      />
    </>
  );
}
