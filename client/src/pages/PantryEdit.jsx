import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import useFetch from '../hooks/useFetch.js';
import FoodItemForm from '../components/FoodItemForm.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import ReadOnlyNotice from '../components/ReadOnlyNotice.jsx';
import useHousehold from '../hooks/useHousehold.js';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import * as pantryService from '../services/pantryService.js';
import { getErrorMessage, getFieldErrors } from '../services/api.js';
import { itemToFormValues } from '../utils/itemForm.js';

export default function PantryEdit() {
  const { itemId } = useParams();
  const navigate = useNavigate();
  const { data: item, loading, error, reload } = useFetch(() => pantryService.get(itemId), [itemId]);
  const [submitting, setSubmitting] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const { canWrite } = useHousehold();

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setSaveError('');
    setFieldErrors({});
    try {
      await pantryService.update(itemId, payload);
      navigate(`/app/pantry/${itemId}`);
    } catch (err) {
      setSaveError(getErrorMessage(err));
      setFieldErrors(getFieldErrors(err));
      setSubmitting(false);
    }
  };

  if (!canWrite) return <ReadOnlyNotice />;

  return (
    <>
      <h1 className="page-title">Edit item</h1>
      {loading && <LoadingSpinner />}
      <ErrorMessage message={error} onRetry={reload} />
      <ErrorMessage message={saveError} />
      {item && (
        <FoodItemForm mode="edit" initialValues={itemToFormValues(item)} onSubmit={handleSubmit} submitting={submitting} serverErrors={fieldErrors} cancelTo={`/app/pantry/${itemId}`} />
      )}
    </>
  );
}
