// Must come first: ESM evaluates imports in source order, and secrets.js reads
// process.env at module scope via a top-level await. Outside AWS there is no Secrets
// Manager, so a local .env is the only source for SUPABASE_DB_URL and friends.
import 'dotenv/config';

import {app} from './app.js';

const PORT = process.env.PORT || 2021;
app.listen(PORT, (error) => {
    // Express 5 reports a failed listen (a port in use) here instead of throwing.
    if (error) throw error;
    console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});
