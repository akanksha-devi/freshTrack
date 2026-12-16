# FreshTrack: Smart Food Inventory and Waste Prevention System

FreshTrack is a MERN web application for managing personal and shared food inventories. It helps users track pantry items and expiry dates, find recipes using available ingredients, record food waste, and review inventory information.

## Project Status

**Phase 5 is implemented in the current build.** The application includes pantry and expiry tracking, recipes, Food Rescue prioritization, waste tracking, a shopping list, analytics, and household roles.

## Features

- Register, log in, and log out.
- Add, view, search, filter, edit, and delete pantry items.
- Track expiry dates and see items that need attention.
- Match recipes with pantry ingredients and see missing ingredients.
- Use Food Rescue scores to help prioritize what to use first. The score is a planning aid, not a food-safety assessment.
- Record food waste and view estimated costs when cost information is available.
- Manage a shopping list and add purchased items to the pantry.
- Review waste and inventory analytics.
- Share a pantry through households with member roles.
- Set expiry alert windows and dietary preferences.

## Application Screenshots

### Login

![FreshTrack login](docs/screenshots/login.jpeg)

### Dashboard

![FreshTrack dashboard](docs/screenshots/dashboard.jpeg)

### Pantry

![FreshTrack pantry](docs/screenshots/pantry.jpeg)

### Recipes

![FreshTrack recipes](docs/screenshots/recipes.jpeg)

### Food Rescue

![FreshTrack Food Rescue](docs/screenshots/food_rescue.jpeg)

### Waste Tracking

![FreshTrack waste tracking](docs/screenshots/waste.jpeg)

### Shopping List

![FreshTrack shopping list](docs/screenshots/shopping.jpeg)

### Analytics

![FreshTrack analytics](docs/screenshots/analytics.jpeg)

### Households

![FreshTrack households](docs/screenshots/households.jpeg)

### Settings

![FreshTrack settings](docs/screenshots/settings.jpeg)

## Technology

| Part | Technologies |
|---|---|
| Client | React, Vite, React Router, Bootstrap, Axios, Recharts |
| Server | Node.js, Express, REST API |
| Database | MongoDB, Mongoose |
| Validation and security | Zod, bcrypt, JWT in an HTTP-only cookie |

The client communicates with the server API under `/api/v1`. The server accesses MongoDB; the browser does not connect to the database directly.

## Requirements

- Node.js 18 or later
- npm
- A MongoDB database, such as MongoDB Atlas

## Run Locally

### Start the server

Open PowerShell in the project folder and run:

```powershell
cd server
Copy-Item .env.example .env
```

Edit `server/.env` and set `MONGODB_URI` and `JWT_SECRET`. Keep this file private; **do not commit it to GitHub**.

Then start the server:

```powershell
npm install
npm run dev
```

The API runs at `http://localhost:5000/api/v1`.

### Start the client

Open a second PowerShell window in the project folder and run:

```powershell
cd client
npm install
npm run dev
```

Open the local address printed by Vite, usually `http://localhost:5173`. In development, the client sends API requests through the Vite proxy.

## Testing

The latest server test run shown during project preparation completed with **84 tests passed and 0 failed**.

The client currently does not have an `npm test` script configured.

## Future Improvements

Possible enhancements beyond the current project scope include:

- Add browser-based end-to-end tests.
- Improve ingredient matching for more ingredient names and units.
- Add optional expiry reminders.
- Explore a mobile version and barcode scanning.
- Add data export and production monitoring.

## Project Documentation

- [API documentation](docs/API.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Demo script](docs/DEMO_SCRIPT.md)
- [Postman collection](docs/FreshTrack.postman_collection.json)
- [Project report](docs/PROJECT_REPORT.md)