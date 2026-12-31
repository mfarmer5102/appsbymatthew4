import {rateLimit, ipKeyGenerator} from 'express-rate-limit';

import {extract_client_metadata} from '../_library/functions/client_metadata.js';

/**
 * Resolves the caller's IP and user agent once, into res.locals.client, for the rate
 * limiters and the chat log. See client_metadata.js for why x-forwarded-for is read
 * directly instead of through Express's 'trust proxy'.
 */
export const attach_client = (req, res, next) => {
    res.locals.client = extract_client_metadata(req.headers, req.socket?.remoteAddress);
    next();
};

/**
 * Per-client request limits, counted per execution environment: each environment
 * keeps its own in-memory counts, so the effective ceiling scales with how many
 * environments are running.
 *
 * The key is the caller's IP as attach_client resolved it. x-forwarded-for can be
 * spoofed, so this slows a casual flood rather than stopping a determined one.
 */
const per_minute = (limit) => rateLimit({
    windowMs: 60 * 1000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    // ipKeyGenerator groups an IPv6 address by its /56, so rotating through one
    // allocation does not reset the count.
    keyGenerator: (req, res) => {
        const ip = res.locals.client?.ip_address;
        return ip ? ipKeyGenerator(ip) : 'unknown';
    },
    // Keyed on our own x-forwarded-for parse above, not req.ip, so this library's
    // check that 'trust proxy' is set for that header does not apply.
    validate: {xForwardedForHeader: false},
    handler: (req, res, next, options) => {
        res.status(options.statusCode).json('Too many requests.');
    },
});

// Every /api request. Generous: the site's pages make a few calls each.
export const api_rate_limit = per_minute(300);

// Each chat message costs a few model calls.
export const chat_rate_limit = per_minute(10);

// Called by the database after an edit. A refused call is not lost, since the database
// tries again while work is queued.
export const search_index_rate_limit = per_minute(30);
