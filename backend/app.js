// The Express app: the site's REST API under /api. _express.js serves it on a port, and
// _aws_lambda.mjs serves it from API Gateway events. Importing this resolves secrets
// (src/configuration/secrets.js awaits them at module scope).
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';

import {api_router} from './src/configuration/routing.js';
import {error_config} from './src/configuration/errors.js';
import {cors_options} from './src/configuration/http.js';
import {postgres_config} from './src/configuration/database.js';
import {attach_client, api_rate_limit} from './src/configuration/middleware.js';

export const app = express();

// The API is read cross-origin by the site, so helmet's default same-origin resource
// policy would get in the way.
app.use(helmet({crossOriginResourcePolicy: {policy: 'cross-origin'}}));
app.use(attach_client);

// cors() before the limiter, so a 429 still carries CORS headers the browser can read.
app.use(cors(cors_options));
app.use('/api', api_rate_limit);
app.use(express.json());
app.use('/api', api_router);

app.use((req, res) => {
    res.status(404).json('Not found.');
});

// Express 5 routes a rejected promise from any handler here. Errors keep the response
// shape the frontend already reads: a JSON string.
app.use((error, req, res, next) => {
    const [status_code, message] = error_config.prepare_error_notice(error);
    if (status_code >= 500) {
        console.error(`${req.method} ${req.path} failed:`, error);
    }
    res.status(status_code).json(message);
});

// For the tests, which would otherwise wait on idle pool connections.
export const close_app = () => postgres_config.close();
