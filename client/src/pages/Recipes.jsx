import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import useFetch from '../hooks/useFetch.js';
import * as recipeService from '../services/recipeService.js';
import { getErrorMessage } from '../services/api.js';
import RecipeCard from '../components/RecipeCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import { DIETARY_OPTIONS } from '../utils/constants.js';

export default function Recipes() {
  // Filters live in the URL: ?diet=any|<tag>  &expired=1  &ready=1  &fav=1  &q=text
  const [params, setParams] = useSearchParams();
  const diet = params.get('diet') || ''; // '' = my saved preferences, 'any' = no filter, or one tag
  const includeExpired = params.get('expired') === '1';
  const readyOnly = params.get('ready') === '1';
  const favOnly = params.get('fav') === '1';
  const query = params.get('q') || '';

  const [favOverride, setFavOverride] = useState({});
  const [favError, setFavError] = useState('');

  const body = useMemo(() => {
    const b = { includeExpired };
    if (diet === 'any') b.dietary = [];
    else if (diet) b.dietary = [diet];
    return b;
  }, [diet, includeExpired]);

  const { data, loading, error, reload } = useFetch(() => recipeService.match(body), [diet, includeExpired]);

  const setParam = (key, value) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set(key, value);
      else next.delete(key);
      return next;
    });

  const toggleFavorite = async (recipe) => {
    const next = !(favOverride[recipe.id] ?? recipe.isFavorite);
    setFavOverride((cur) => ({ ...cur, [recipe.id]: next })); // update at once, undo if the server refuses
    setFavError('');
    try {
      await (next ? recipeService.addFavorite(recipe.id) : recipeService.removeFavorite(recipe.id));
    } catch (err) {
      setFavOverride((cur) => ({ ...cur, [recipe.id]: !next }));
      setFavError(getErrorMessage(err));
    }
  };

  const shown = useMemo(() => {
    if (!data) return [];
    const text = query.trim().toLowerCase();
    return data.recipes
      .map((r) => ({ ...r, isFavorite: favOverride[r.id] ?? r.isFavorite }))
      .filter((r) => (!text || r.title.toLowerCase().includes(text)) && (!readyOnly || r.canCookNow) && (!favOnly || r.isFavorite));
  }, [data, query, readyOnly, favOnly, favOverride]);

  return (
    <>
      <h1 className="page-title">Recipes</h1>
      <p className="text-stone" style={{ maxWidth: '46rem' }}>
        Ranked for what is in your pantry now. Recipes that use ingredients you should use first come higher.
        Items past their printed date are left out.
      </p>

      <div className="row g-2 align-items-center mb-3">
        <div className="col-12 col-md-4">
          <label htmlFor="recipe-search" className="visually-hidden">Search recipes</label>
          <input id="recipe-search" type="search" className="form-control" placeholder="Search recipes" value={query} onChange={(e) => setParam('q', e.target.value)} />
        </div>
        <div className="col-12 col-md-3">
          <label htmlFor="diet" className="visually-hidden">Dietary filter</label>
          <select id="diet" className="form-select" value={diet} onChange={(e) => setParam('diet', e.target.value)}>
            <option value="">My dietary preferences</option>
            <option value="any">No dietary filter</option>
            {DIETARY_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label} only</option>)}
          </select>
        </div>
        <div className="col-12 col-md-5 d-flex flex-wrap gap-3">
          <div className="form-check"><input className="form-check-input" type="checkbox" id="ready" checked={readyOnly} onChange={(e) => setParam('ready', e.target.checked ? '1' : '')} /><label className="form-check-label" htmlFor="ready">Can cook now</label></div>
          <div className="form-check"><input className="form-check-input" type="checkbox" id="fav" checked={favOnly} onChange={(e) => setParam('fav', e.target.checked ? '1' : '')} /><label className="form-check-label" htmlFor="fav">Favourites</label></div>
          <div className="form-check"><input className="form-check-input" type="checkbox" id="expired" checked={includeExpired} onChange={(e) => setParam('expired', e.target.checked ? '1' : '')} /><label className="form-check-label" htmlFor="expired">Include expired items</label></div>
        </div>
      </div>

      <ErrorMessage message={error} onRetry={reload} />
      <ErrorMessage message={favError} />
      {loading && !data && <LoadingSpinner label="Matching recipes to your pantry" />}

      {data && (
        <p className="small text-stone" role="status">
          {shown.length} of {data.meta.total} recipes, {data.meta.cookableNow} you can cook now, using {data.meta.pantryItemsUsed} pantry items
          {data.meta.excludedExpiredItems > 0 && `, ${data.meta.excludedExpiredItems} past the printed date left out`}.
        </p>
      )}

      {data && shown.length === 0 && (
        <EmptyState
          icon="bi-journal-text"
          title="No recipes match"
          message={data.meta.total === 0 ? 'No recipe fits your dietary preferences. Choose "No dietary filter" above, or change your preferences in Settings.' : 'Try clearing a filter, or add more items to your pantry.'}
        />
      )}

      <div className={`row g-3 ${loading ? 'opacity-50' : ''}`}>
        {shown.map((r) => (
          <div className="col-12 col-md-6 col-xl-4" key={r.id}><RecipeCard recipe={r} onToggleFavorite={toggleFavorite} /></div>
        ))}
      </div>
    </>
  );
}
