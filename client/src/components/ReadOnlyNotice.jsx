import { Link } from 'react-router-dom';
import EmptyState from './EmptyState.jsx';

export default function ReadOnlyNotice() {
  return (
    <EmptyState
      icon="bi-eye"
      title="You have view-only access here"
      message="Viewers can look at this household's pantry but can't add or change items. Ask the owner to change your role, or switch to another pantry."
      action={<Link to="/app/pantry" className="btn btn-primary">Back to pantry</Link>}
    />
  );
}
