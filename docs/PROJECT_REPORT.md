# FreshTrack: Food Inventory and Waste Prevention System

Web Development 2, end-semester project report.
Repository: https://github.com/akanksha-devi/freshTrack

> Fill in the parts marked **[fill in]** (name, roll number, manual test results) before submitting.

## 1. Introduction

Households throw away food mostly because they forget what they have and when it expires.
FreshTrack is a full-stack web application that lets individuals, PG residents, roommates and families record their groceries with the dates printed on the packs, see what needs using first, find recipes that use what they already have, and measure how much food they waste.

### Objectives
1. Keep an accurate inventory of groceries and quantities.
2. Show which items are near or past their printed date.
3. Recommend recipes from available ingredients, favouring ingredients that should be used first.
4. Record consumption and waste, and estimate the cost of waste.
5. Support personal pantries and shared household pantries with role-based access.
6. Provide a shopping list and analytics.

## 2. Technology

| Layer | Technology | Why |
|---|---|---|
| Frontend | React 18 (Vite), React Router 6, Bootstrap 5, Axios, Recharts | Component model, nested and lazy routes, responsive layout, charts named in the brief |
| Backend | Node.js, Express 4 | Simple REST API with middleware |
| Database | MongoDB Atlas, Mongoose 8 | Flexible documents, schema validation, indexes |
| Security | bcrypt, JWT in an httpOnly cookie, helmet, CORS, express-rate-limit, zod | See section 7 |
| Tools | Postman, Git and GitHub, Node test runner | API testing, version control, automated tests |

## 3. System design

The browser talks to a REST API under `/api/v1`; the API talks to MongoDB through Mongoose (diagrams in `docs/ARCHITECTURE.md`).

**Backend layers.** Routes wire middleware, controllers translate HTTP, services hold the business logic, models define the data. Each request passes through rate limiting, `protect` (is there a valid session?), `resolveScope` (which pantry may this user touch?), `validate` (zod), then the controller and service. Errors go to one central handler that never exposes stack traces.

**Frontend structure.** `services/` holds every HTTP call, so components never use Axios directly. Two React contexts hold shared state: authentication (a `useReducer`) and the active household. Pages are lazy-loaded; `AppLayout` uses an `<Outlet>` for nested routes.

**Personal and shared data.** Every pantry item, waste entry, shopping item and inventory event has exactly one of `ownerId` or `householdId` (enforced by a Mongoose plugin). The server builds the filter from the logged-in user, so a client can never choose whose data it reads.

## 4. Database design

Seven collections: User, Household (members and invitations embedded), PantryItem, Recipe, ShoppingItem, WasteEntry, InventoryEvent. The schema diagram is in `docs/ARCHITECTURE.md`.

Design decisions:
- **Expiry status is never stored.** It is calculated from the date every time, so it cannot go stale at midnight.
- **InventoryEvent is append-only and stores the item name**, so history and analytics survive when an item is deleted.
- **Indexes** on scope plus expiry date and scope plus date support the common queries.
- **Invitation tokens are stored only as SHA-256 hashes.**

## 5. Key algorithms

### 5.1 Expiry status
`daysUntil = expiryDate - today` (UTC days). Below 0 is expired; up to the user's alert window (1 to 14 days, default 3) is expiring soon; otherwise fresh; no date is "no date". Filters by status become date-range queries, so the list, counts and display agree.

### 5.2 Consumption without negative stock
Consuming runs one conditional update: decrement only where `quantity >= requested`. Two simultaneous requests cannot take stock below zero, even without transactions. The same pattern protects waste recording and the shopping-list "add to pantry" step (guarded by an `addedToPantry` flag, so it can never be added twice).

### 5.3 Recipe matching
Ingredient names are normalised (case, plurals, aliases such as curd = yogurt, filler words like "old"). A pantry item matches when every word of the recipe ingredient appears in its name, unless the item has a differentiating word such as "coconut" or "powder". Units are converted within families (g and kg, ml, l, tsp, tbsp and cup, pcs); incomparable units (3 pcs against 200 g) count the ingredient as available and flag that the amount cannot be compared.

- Ingredient coverage = required ingredients available (fully or partly) / required ingredients x 100.
- Quantity coverage = average over required ingredients of min(1, available / needed) x 100.
- Optional ingredients (salt, oil, spices) are shown but never counted. Expired items are excluded by default.

### 5.4 Food Rescue Engine

**Priority Score = 0.60 x Expiry Urgency + 0.25 x Quantity Priority + 0.15 x Recipe Usefulness**, each part from 0 to 100. The weights are configurable (`config/foodRescue.js`, or per request).

| Part | Definition |
|---|---|
| Expiry Urgency | 100 when the date is today, falling in a straight line to 0 at 14 days; 0 with no date; expired items are not scored |
| Quantity Priority | quantity / reference x 50, capped at 100. The reference is the item's low-stock level, or a default per unit. More left means more could be wasted |
| Recipe Usefulness | sum of the ingredient coverage of every recipe the item appears in, divided by 3, capped at 100 |

Levels: 70 or more is "use first", 40 or more "use soon", otherwise "no rush". Recipes are then ranked by 0.5 x ingredient coverage + 0.2 x quantity coverage + 0.3 x the average priority of the items they use.

**Worked example (checked by the automated tests).**
Spinach, 300 g, expires today: urgency 100; quantity 300/500 x 50 = 30; fits one recipe, usefulness 33.3.
Score = 0.60 x 100 + 0.25 x 30 + 0.15 x 33.3 = **72.5** (use first).
Tomatoes, 5 pcs, expire in 2 days: urgency 85.7; quantity 5/4 x 50 = 62.5; fits three or more recipes, usefulness 100.
Score = 51.4 + 15.6 + 15 = **82.1**. The tomatoes outrank the spinach because there are more of them and they suit more recipes; switching to "Expiry first" weights (0.8, 0.1, 0.1) puts the spinach on top.

The score is a prioritisation heuristic. It is not a food-safety assessment, and the application says so wherever it is shown.

### 5.5 Household access
Roles are owner, member (read and write) and viewer (read only). Membership is checked in the database on every request, so removing someone cuts access immediately; non-members get 404 so a household's existence is not revealed. Nobody can become owner: invitations and role changes allow only member or viewer, and the owner cannot be demoted, removed or leave. An invitation is a random 256-bit token shown once to the owner, valid for 7 days and usable once. Accepting needs the token and a login with the invited email, and is a single atomic update that re-checks the invitation, so two simultaneous accepts cannot both succeed.

## 6. Features and requirement coverage

| Requirement | Status | Notes |
|---|---|---|
| Registration, login, logout, protected routes | Done | bcrypt, httpOnly cookie, rate limiting |
| Dashboard | Done | Counts, needs-attention list, Food Rescue, waste summary, recent activity, quick actions |
| Pantry CRUD, search, filter, sort, pagination | Done | Filters live in the URL |
| Expiry alerts with a configurable window | Done | Setting on the Settings page |
| Food Rescue Engine | Done | Section 5.4 |
| Built-in recipes and matching | Done | 20 recipes, coverage, missing items, favourites, dietary filter |
| External recipe API | **Not built** | Needs an API key and quota handling; the built-in catalogue works without it |
| Consumption tracking | Done | Per item, history on the dashboard |
| Waste tracking | Done | Against an item or free text, cost estimate, summary |
| Shopping list | Done | Add, edit, remove, bought, add to pantry once, restock suggestions |
| Analytics | Done | Waste by period and category, cost, usage trend, inventory changes, expiry distribution, top items, date range |
| Households, roles, invitations | Done | Section 5.5. Invitation links are shared by the owner; no email is sent |
| Settings | Done | Name, alert window, units, dietary preferences |
| Deployment | **Not done** | Runs locally with MongoDB Atlas |

## 7. Security

- Passwords hashed with bcrypt (cost 12); login gives one generic error and compares against a dummy hash for unknown emails.
- Session in an httpOnly, SameSite cookie, which JavaScript cannot read.
- Server-side authorization on every protected route; the client never supplies an `ownerId`.
- zod validation of every body, query and parameter; sort fields are whitelisted and search text is escaped, so user input cannot inject query operators.
- Rate limiting on authentication and invitation acceptance; helmet headers; CORS limited to the frontend origin.
- Errors never expose stack traces, tokens or database details; secrets live in environment variables and `.env` is git-ignored.

## 8. Testing

**Automated (84 server tests, no database needed).** They cover the expiry boundaries, input validation for every endpoint group, the access-policy rules, invitation tokens, the ingredient matcher and unit conversion, the Food Rescue scoring (exact scores checked against hand calculations), the 20 recipes (well-formed, correct dietary tags), the analytics period logic, the shopping suggestions, the real recipe and rescue services run on fixed pantry data, and HTTP checks that every protected route rejects anonymous requests.
The client builds, and its screens were rendered with the exact data the server produces to check that both sides agree.

**Manual (Postman collection and browser).** Run `docs/FreshTrack.postman_collection.json`, then the browser checks below. **[fill in the Result column]**

| # | Test | Expected | Result |
|---|---|---|---|
| 1 | Register, log out, log in | 201, then session works, wrong password gives 401 | |
| 2 | Add item with quantity 0 or an expiry before the purchase date | Rejected with a field error | |
| 3 | Items with past, near and far dates | Expired, expiring soon and fresh stamps | |
| 4 | Use more than the available quantity | Refused (409), stock unchanged | |
| 5 | Second user requests the first user's item id | 404 | |
| 6 | Owner invites a member; the member joins; owner sets viewer | Viewer sees no write controls and the server returns 403 on writes | |
| 7 | Reuse an invitation link; use it with a different account | Expired or used; different email | |
| 8 | Remove a member | Access ends immediately; they fall back to their personal pantry | |
| 9 | Recipes page with a stocked pantry | Ranked cards with coverage; "can cook now" where complete | |
| 10 | Food Rescue with an item expiring today | Item near the top; "Expiry first" weighting changes the order | |
| 11 | Record waste against an item; more than the stock | Stock drops and cost is shown; the second is refused | |
| 12 | Buy a list item and add it to the pantry twice | Added once; the second attempt is refused | |
| 13 | Analytics with waste and usage recorded | Charts and totals match the records | |

## 9. Limitations and future work

- The external recipe API is not integrated; only the built-in catalogue is used.
- Not deployed. Cookie settings and `VITE_API_URL` are ready for a cross-site deployment.
- Invitations are links shared by the owner; sending them by email would need an email service and verified addresses.
- Ingredient matching is word-based, so unusual names may not match; matching "tomato puree" to "tomato" is avoided, but synonyms outside the alias list are missed.
- Dates are compared by UTC day, so a status can change about 5.5 hours away from local midnight in India.
- Households cannot be deleted and ownership cannot be transferred.
- The client has no automated tests; screens were checked by rendering them with real server data and by manual use.
- Units are saved but not converted for display.

## 10. Conclusion

FreshTrack covers the full path from buying food to using or wasting it: an accurate pantry, dynamic expiry status, a transparent prioritisation algorithm, recipe matching, waste and cost tracking, shared households with role-based access, and analytics. The main engineering choices were computing status on read, making stock changes atomic, scoping every query on the server, and keeping the algorithms as pure functions so they can be tested exactly.

## Appendix: running the project

```
cd server && copy .env.example .env   (set MONGODB_URI and JWT_SECRET)  &&  npm install  &&  npm run dev
cd client && npm install && npm run dev        -> http://localhost:5173
cd server && npm test                          -> 84 tests
```
