import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import useFetch from '../hooks/useFetch.js';
import * as recipeService from '../services/recipeService.js';
import { getErrorMessage } from '../services/api.js';
import IngredientMatchList from '../components/IngredientMatchList.jsx';
import CoverageBar from '../components/CoverageBar.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';

export default function RecipeDetail() {
  const { recipeId } = useParams();
  const { data: recipe, loading, error, reload } = useFetch(() => recipeService.get(recipeId), [recipeId]);
  const [fav, setFav] = useState(null);
  const [favError, setFavError] = useState('');

  if (loading && !recipe) return <LoadingSpinner />;
  if (error) return (<><ErrorMessage message={error} onRetry={reload} /><Link to="/app/recipes">Back to recipes</Link></>);
  if (!recipe) return null;

  const isFavorite = fav ?? recipe.isFavorite;
  const m = recipe.match;
  const minutes = (recipe.prepTimeMinutes || 0) + (recipe.cookTimeMinutes || 0);

  const toggle = async () => {
    const next = !isFavorite;
    setFav(next);
    setFavError('');
    try {
      await (next ? recipeService.addFavorite(recipe.id) : recipeService.removeFavorite(recipe.id));
    } catch (err) {
      setFav(!next);
      setFavError(getErrorMessage(err));
    }
  };

  return (
    <>
      <Link to="/app/recipes" className="small text-decoration-none"><i className="bi bi-arrow-left me-1" aria-hidden="true" />Recipes</Link>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-2 mb-1">
        <h1 className="page-title mb-0">{recipe.title}</h1>
        <button type="button" className="btn btn-outline-secondary" onClick={toggle} aria-pressed={isFavorite}>
          <i className={`bi ${isFavorite ? 'bi-heart-fill' : 'bi-heart'} me-1`} aria-hidden="true" />{isFavorite ? 'Saved' : 'Save'}
        </button>
      </div>
      <p className="text-stone">
        {minutes} min ({recipe.prepTimeMinutes || 0} prep, {recipe.cookTimeMinutes || 0} cooking), serves {recipe.servings}
        {recipe.dietaryTags.length > 0 && `, ${recipe.dietaryTags.join(', ')}`}
      </p>
      <ErrorMessage message={favError} />

      <section className="panel p-3 mb-3">
        <div className="d-flex flex-wrap align-items-center gap-3 mb-2">
          {m.canCookNow ? <span className="stamp stamp-fresh stamp-lg">You can cook this now</span> : <span className="stamp stamp-soon stamp-lg">Not everything is in your pantry</span>}
          {m.rescueItems.length > 0 && (
            <span className="rescue-note"><i className="bi bi-leaf me-1" aria-hidden="true" />Uses {m.rescueItems.map((i) => i.name).join(', ')}, which should be used first</span>
          )}
        </div>
        <div className="row g-3">
          <div className="col-md-6">
            <div className="small d-flex justify-content-between"><span>Ingredients available</span><span>{m.ingredientCoverage}%</span></div>
            <CoverageBar value={m.ingredientCoverage} label="Ingredient coverage" />
          </div>
          <div className="col-md-6">
            <div className="small d-flex justify-content-between"><span>Quantities covered</span><span>{Math.round(m.quantityCoverage)}%</span></div>
            <CoverageBar value={m.quantityCoverage} label="Quantity coverage" />
          </div>
        </div>
        {m.excludedExpiredItems > 0 && (
          <p className="small text-stone mt-2 mb-0">{m.excludedExpiredItems} pantry {m.excludedExpiredItems === 1 ? 'item is' : 'items are'} past the printed date and not counted.</p>
        )}
      </section>

      <div className="row g-3">
        <div className="col-lg-6">
          <section className="panel h-100">
            <div className="panel-head"><h2 className="h5 mb-0">Ingredients</h2></div>
            <IngredientMatchList ingredients={m.ingredients} />
          </section>
        </div>
        <div className="col-lg-6">
          <section className="panel p-3 p-md-4 h-100">
            <h2 className="h5">Method</h2>
            <ol className="method mb-0">
              {recipe.instructions.map((step) => <li key={step}>{step}</li>)}
            </ol>
          </section>
        </div>
      </div>
    </>
  );
}
