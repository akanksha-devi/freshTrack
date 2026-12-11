const env = require('./config/env');
const connectDB = require('./config/db');
const app = require('./app');
const { seedRecipes } = require('./seed');

(async () => {
  try {
    await connectDB();
    await seedRecipes();
    app.listen(env.port, () => console.log(`FreshTrack API listening on http://localhost:${env.port}/api/v1`));
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
})();
