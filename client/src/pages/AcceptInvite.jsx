import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Brand from '../components/Brand.jsx';
import useHousehold from '../hooks/useHousehold.js';
import * as householdService from '../services/householdService.js';
import { getErrorMessage } from '../services/api.js';
import { label } from '../utils/constants.js';

export default function AcceptInvite() {
  const { token } = useParams();
  const { refresh, setActive } = useHousehold();
  const [state, setState] = useState({ status: 'idle', error: '', result: null });

  // Joining is an explicit button press, never automatic on page load.
  const handleAccept = async () => {
    setState({ status: 'busy', error: '', result: null });
    try {
      const result = await householdService.accept(token);
      await refresh();
      setActive(result.id);
      setState({ status: 'done', error: '', result });
    } catch (err) {
      setState({ status: 'error', error: getErrorMessage(err), result: null });
    }
  };

  return (
    <div className="min-vh-100 d-flex flex-column align-items-center justify-content-center px-3">
      <Link to="/" className="text-decoration-none mb-4"><Brand /></Link>
      <div className="panel p-4" style={{ maxWidth: '28rem', width: '100%' }}>
        {state.status === 'done' ? (
          <>
            <h1 className="h4">You joined {state.result.name}</h1>
            <p className="text-stone">Your role is {label(state.result.role).toLowerCase()}. This household is now your active pantry.</p>
            <div className="d-flex gap-2">
              <Link to="/app/pantry" className="btn btn-primary">Open pantry</Link>
              <Link to={`/app/households?h=${state.result.id}`} className="btn btn-outline-secondary">See members</Link>
            </div>
          </>
        ) : (
          <>
            <h1 className="h4">Join a household</h1>
            <p className="text-stone">You have been invited to share a pantry. Joining gives you access to its items according to the role the owner chose.</p>
            {state.status === 'error' && <div className="alert alert-danger" role="alert">{state.error}</div>}
            <button type="button" className="btn btn-primary" onClick={handleAccept} disabled={state.status === 'busy'}>
              {state.status === 'busy' ? 'Joining…' : 'Join household'}
            </button>
            <Link to="/app/dashboard" className="btn btn-link">Not now</Link>
          </>
        )}
      </div>
    </div>
  );
}
