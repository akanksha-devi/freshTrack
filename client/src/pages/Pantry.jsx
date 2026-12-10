import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import useFetch from '../hooks/useFetch.js';
import useHousehold from '../hooks/useHousehold.js';
import * as pantryService from '../services/pantryService.js';
import { PAGE_SIZE } from '../utils/constants.js';
import SearchBar from '../components/SearchBar.jsx';
import FilterPanel from '../components/FilterPanel.jsx';
import InventoryTable from '../components/InventoryTable.jsx';
import Pagination from '../components/Pagination.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';

export default function Pantry() {
  // Search, filters, sort and page all live in the URL, so a filtered view can be bookmarked or shared.
  const [params, setParams] = useSearchParams();
  const { canWrite } = useHousehold();
  const filters = useMemo(
    () => ({
      search: params.get('search') || '',
      category: params.get('category') || '',
      location: params.get('location') || '',
      status: params.get('status') || '',
      sort: params.get('sort') || 'expiryDate',
      order: params.get('order') || 'asc',
      page: Math.max(1, Number(params.get('page')) || 1),
    }),
    [params]
  );

  const [searchText, setSearchText] = useState(filters.search);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const updateParams = useCallback(
    (changes) => {
      setParams((prev) => {
        const next = new URLSearchParams(prev);
        Object.entries(changes).forEach(([key, value]) => {
          if (value === '' || value == null || (key === 'page' && value === 1)) next.delete(key);
          else next.set(key, String(value));
        });
        return next;
      });
    },
    [setParams]
  );

  // Wait for a pause in typing before querying the server.
  const handleSearch = (text) => {
    setSearchText(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => updateParams({ search: text.trim(), page: 1 }), 350);
  };
  const handleFilterChange = (changes) => updateParams({ ...changes, page: 1 });
  const handleReset = () => {
    clearTimeout(timer.current);
    setSearchText('');
    setParams({});
  };

  const hasFilters = Boolean(filters.search || filters.category || filters.location || filters.status);
  const apiParams = { limit: PAGE_SIZE, sort: filters.sort, order: filters.order, page: filters.page };
  ['search', 'category', 'location', 'status'].forEach((k) => {
    if (filters[k]) apiParams[k] = filters[k];
  });

  const { data, loading, error, reload } = useFetch(() => pantryService.list(apiParams), [params.toString()]);

  return (
    <>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <h1 className="page-title mb-0">Pantry</h1>
        {canWrite && (
          <Link to="/app/pantry/new" className="btn btn-primary"><i className="bi bi-plus-lg me-1" aria-hidden="true" />Add item</Link>
        )}
      </div>

      <div className="mb-3 d-grid gap-2">
        <SearchBar value={searchText} onChange={handleSearch} />
        <FilterPanel filters={filters} onChange={handleFilterChange} onReset={handleReset} canReset={hasFilters || filters.sort !== 'expiryDate' || filters.order !== 'asc'} />
      </div>

      <ErrorMessage message={error} onRetry={reload} />
      {loading && !data && <LoadingSpinner label="Loading items" />}

      {data && data.items.length === 0 && (
        hasFilters ? (
          <EmptyState icon="bi-funnel" title="No items match these filters" message="Try a different search or clear the filters." action={<button type="button" className="btn btn-outline-primary" onClick={handleReset}>Clear filters</button>} />
        ) : (
          <EmptyState icon="bi-basket" title="No items yet" message="Add what you have at home, along with the dates printed on the packs." action={canWrite ? <Link to="/app/pantry/new" className="btn btn-primary">Add your first item</Link> : undefined} />
        )
      )}

      {data && data.items.length > 0 && (
        <div className={loading ? 'opacity-50' : ''}>
          <InventoryTable items={data.items} />
          <Pagination meta={data.meta} onPage={(page) => updateParams({ page })} />
        </div>
      )}
    </>
  );
}
