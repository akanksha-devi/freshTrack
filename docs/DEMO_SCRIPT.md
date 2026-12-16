# FreshTrack: demo script (about 10 minutes) and viva answers

## Before you start (2 minutes)
1. Start the server (`cd server`, `npm run dev`). Wait for `MongoDB connected` and `Recipes ready: 20 built-in`.
2. If Atlas shows the IP error, add your current IP in Atlas under Database and Network Access.
3. Start the client (`cd client`, `npm run dev`). Open `http://localhost:5173`.
4. Have a normal window for **Asha** and a private window for **Bob**.
5. Prepare data before the audience arrives: about 8 items with different dates (one expired, two expiring within 3 days, one with no date, one low on stock with a low-stock level, a large quantity item) and a household with Bob invited.

## The demo

| Time | Do | Say |
|---|---|---|
| 0:00 | Landing page | "FreshTrack helps a household see what is in the kitchen and what to use first. The three stamps are the three expiry states." |
| 0:30 | Log in, dashboard | "These numbers come from the database. Status is worked out from the dates every time, so it never goes stale." |
| 1:30 | Pantry: search, filter by status, sort | "Search, filters and sorting are in the URL, so this view can be bookmarked." Point at the address bar |
| 2:15 | Add item with quantity 0 | "Validated in the browser and again on the server." |
| 2:45 | Open an item, record use, then try too much | "The server refuses it. Stock changes with one atomic update, so it can never go negative." |
| 3:30 | **Food Rescue panel** | "This is the signature feature. Score = 0.6 expiry + 0.25 quantity + 0.15 recipe usefulness, each 0 to 100." Open **How the score works** |
| 4:30 | Switch weighting to Expiry first | "The weights are configurable. Notice the order changes." |
| 5:00 | Recipes page, open one | "Coverage is ingredients available over ingredients required. Partial and missing items are shown. Expired items are excluded." |
| 6:00 | Waste: record against an item | "Stock drops, cost is worked out from the saved cost per unit, and entries with no cost are counted separately." |
| 6:45 | Shopping list: suggestion, then Bought and add to pantry | "Pressing it twice cannot add it twice." |
| 7:30 | Analytics | "Every chart is calculated from these records, with a date range and weekly or monthly grouping." |
| 8:15 | Households (Asha): invite Bob, copy the link. Bob opens it, joins | "The token is random, shown once, stored only as a hash, and works once for that email." |
| 9:00 | Set Bob to viewer; Bob refreshes | "He sees View only. The buttons are hidden, but the real protection is the server returning 403." |
| 9:30 | Remove Bob; he refreshes | "Access ends at once because membership is checked in the database on every request." |

If something fails during the demo, say what you expected, show the Postman request for the same feature, and move on.

## Viva answers

**React Hooks: where did you use them?**
`useState` for form and UI state. `useEffect` for fetching and cleanup (`hooks/useFetch.js`, which ignores stale responses). `useReducer` for authentication state (`AuthContext`). `useContext` through `useAuth` and `useHousehold`. `useCallback` and `useMemo` to keep context values and URL-derived filters stable. `useRef` for the search debounce timer and for focusing inputs.

**Routing.**
Nested routes with an `<Outlet>` in `AppLayout`; dynamic routes such as `/app/pantry/:itemId` read with `useParams`; `useSearchParams` keeps search and filters in the URL; pages are `lazy()` loaded inside `<Suspense>`; `ProtectedRoute` redirects visitors who are not logged in.

**REST methods.**
GET reads, POST creates or performs an action (consume), PUT replaces, PATCH changes part, DELETE removes. Status codes: 201 created, 204 deleted, 400 invalid, 401 not logged in, 403 not allowed, 404 not found, 409 conflict.

**Middleware.**
Functions that run before the controller: rate limit, `protect`, `resolveScope`, `validate`, then a central error handler. Each does one job, so the controllers stay simple.

**Mongoose.**
Schemas with types, enums, min values and custom validators; a plugin that forces exactly one of `ownerId` or `householdId`; compound indexes; `lean()` queries for read speed; aggregation pipelines (`$match`, `$group`, `$facet`, `$dateTrunc`) for analytics.

**Authentication.**
Passwords are hashed with bcrypt. Login sets a JWT in an httpOnly cookie, which JavaScript cannot read. `protect` verifies it and loads the user from the database on every request. Authentication is who you are; authorization (`resolveScope`) is which data you may touch.

**Why not store the expiry status?**
It would be wrong after midnight. Calculating it on read keeps one source of truth, and filters become date-range queries.

**Why is stock never negative?**
`findOneAndUpdate` with the condition `quantity >= requested` and `$inc` is a single atomic operation. If the condition fails nothing changes.

**Food Rescue: why do tomatoes outrank spinach expiring today?**
Because the formula gives quantity and recipe usefulness 40 percent of the weight together. The tomatoes are more plentiful and fit more recipes. With "Expiry first" weights the spinach is on top. The weights are meant to be tuned.

**Is the score a safety rating?**
No. It ranks what to use first. The app states this wherever the score appears.

**How does the household model stay secure?**
Membership is checked in the database on each request; roles are owner, member or viewer; nobody can become owner; invitation tokens are random, hashed, single-use, expiring and tied to an email; acceptance is one atomic update; the client hiding buttons is only convenience.

**What would you improve?**
Integrate the external recipe API with a fallback, deploy the app, send invitations by email, add automated client tests, and support ownership transfer.
