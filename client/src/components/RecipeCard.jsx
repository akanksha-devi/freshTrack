import { Link } from 'react-router-dom';
import CoverageBar from './CoverageBar.jsx';

export default function RecipeCard({ recipe, onToggleFavorite }) {
  const minutes = (recipe.prepTimeMinutes || 0) + (recipe.cookTimeMinutes || 0);
  const missing = recipe.missing.length;
  const rescueNames = recipe.rescueItems.map((i) => i.name);

  return (
    <article className="recipe-card">
      <div className="d-flex align-items-start justify-content-between gap-2">
        <h2 className="h5 mb-1">
          <Link to={`/app/recipes/${recipe.id}`} className="text-decoration-none">{recipe.title}</Link>
        </h2>
        <button
          type="button"
          className="icon-btn"
          onClick={() => onToggleFavorite(recipe)}
          aria-pressed={recipe.isFavorite}
          aria-label={recipe.isFavorite ? `Remove ${recipe.title} from favourites` : `Add ${recipe.title} to favourites`}
        >
          <i className={`bi ${recipe.isFavorite ? 'bi-heart-fill' : 'bi-heart'}`} aria-hidden="true" />
        </button>
      </div>

      <p className="small text-stone mb-2">
        {minutes} min, serves {recipe.servings}
        {recipe.dietaryTags.length > 0 && `, ${recipe.dietaryTags.slice(0, 3).join(', ')}`}
      </p>

      <div className="mb-2">
        {recipe.canCookNow ? (
          <span className="stamp stamp-fresh">Can cook now</span>
        ) : missing === 0 ? (
          <span className="stamp stamp-soon">Some quantities are short</span>
        ) : (
          <span className={`stamp ${missing <= 2 ? 'stamp-soon' : 'stamp-unknown'}`}>Missing {missing}</span>
        )}
      </div>

      <div className="small d-flex justify-content-between"><span>Ingredients</span><span>{recipe.availableCount} of {recipe.requiredCount}</span></div>
      <CoverageBar value={recipe.ingredientCoverage} label="Ingredient coverage" />
      <div className="small d-flex justify-content-between mt-2"><span>Quantities</span><span>{Math.round(recipe.quantityCoverage)}%</span></div>
      <CoverageBar value={recipe.quantityCoverage} label="Quantity coverage" />

      {missing > 0 && <p className="small text-stone mt-2 mb-0">Missing: {recipe.missing.join(', ')}</p>}
      {recipe.partial.length > 0 && <p className="small text-stone mt-1 mb-0">Short on: {recipe.partial.join(', ')}</p>}
      {rescueNames.length > 0 && (
        <p className="small rescue-note mt-2 mb-0">
          <i className="bi bi-leaf me-1" aria-hidden="true" />
          Uses {rescueNames.join(', ')}, which should be used first
        </p>
      )}
    </article>
  );
}
