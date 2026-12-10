import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import FoodItemForm from '../components/FoodItemForm.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import ReadOnlyNotice from '../components/ReadOnlyNotice.jsx';
import useHousehold from '../hooks/useHousehold.js';
import * as pantryService from '../services/pantryService.js';
import { getErrorMessage, getFieldErrors } from '../services/api.js';

export default function PantryNew() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const { canWrite } = useHousehold();

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setError('');
    setFieldErrors({});
    try {
      const item = await pantryService.create(payload);
      navigate(`/app/pantry/${item.id}`);
    } catch (err) {
      setError(getErrorMessage(err));
      setFieldErrors(getFieldErrors(err));
      setSubmitting(false);
    }
  };

  if (!canWrite) return <ReadOnlyNotice />;

  return (
    <>
      <h1 className="page-title">Add an item</h1>
      <ErrorMessage message={error} />
      <FoodItemForm mode="create" onSubmit={handleSubmit} submitting={submitting} serverErrors={fieldErrors} cancelTo="/app/pantry" />
    </>
  );
}
