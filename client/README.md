# FreshTrack client (Phase 3)

React 18 + Vite + React Router 6 + Bootstrap 5 + Axios.

## Run (needs the API running first)
```bash
# terminal 1
cd server && npm run dev
# terminal 2
cd client
npm install
npm run dev          # http://localhost:5173
```
In development, Vite proxies `/api` to `http://localhost:5000`, so the browser sees one origin and the httpOnly session cookie just works.
For a separately hosted API, set `VITE_API_URL` (see `.env.example`).

## What is built
| Route | Page |
|---|---|
| `/` | Landing |
| `/login`, `/register` | Auth (redirect away if already signed in) |
| `/app/dashboard` | Live summary (`/pantry/summary`) and "needs attention" list (`/pantry/expiring`) |
| `/app/pantry` | Search, filters, sort and pagination, all stored in URL query parameters |
| `/app/pantry/new`, `/:itemId`, `/:itemId/edit` | Add, details with "Record use" and delete, edit |
| `/app/households` | Create and join households, members, roles, invitations, leave |
| `/app/settings` | Name, expiry alert window, units, dietary preferences |
| `/invite/:token` | Accept an invitation (explicit button, needs login) |
| other `/app/*` routes | Placeholder pages, planned for later phases |
| `*` | Not found |

## Where each syllabus concept lives
| Concept | File |
|---|---|
| `useReducer`, `useContext`, `useCallback`, `useMemo` | `context/AuthContext.jsx` |
| `useEffect` with cleanup, custom hook | `hooks/useFetch.js` |
| `useRef` (debounce timer, input focus) | `pages/Pantry.jsx`, `pages/Login.jsx` |
| `useMemo` for URL-derived filters, `useSearchParams` | `pages/Pantry.jsx` |
| Nested routes + `<Outlet>` | `routes/AppRoutes.jsx`, `layouts/AppLayout.jsx` |
| Dynamic routes (`useParams`) | `pages/PantryDetail.jsx` |
| Lazy loading + `<Suspense>` | `routes/AppRoutes.jsx` |
| Protected routes | `routes/ProtectedRoute.jsx` |
| Controlled forms + validation | `components/FoodItemForm.jsx`, `utils/itemForm.js` |
| API layer separate from UI | `services/*.js` |
| Second context (active household), fail-closed role | `context/HouseholdContext.jsx` |
| Axios request interceptor (adds `x-household-id`) | `services/api.js` |
| Remount on scope change with `key` | `layouts/AppLayout.jsx` |
| Role-based UI (viewers see no write controls) | `pages/Pantry.jsx`, `pages/PantryDetail.jsx` |

## Notes
- Route guards are a UX convenience. Real protection is the server checking the cookie on every request.
- Expiry status is computed by the server on every request, never stored.
- Dates are displayed in UTC (they are stored as UTC midnight) to avoid off-by-one-day errors.
- The active pantry (personal or a household) is remembered in localStorage and sent as the `x-household-id` header. It is only a request: the server checks membership every time and the client falls back to the personal pantry if access is lost.
- Hiding buttons from viewers is a convenience. The server returns 403 for any write by a viewer.
