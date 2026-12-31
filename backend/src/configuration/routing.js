import {Router} from 'express';

import {chat_rate_limit, search_index_rate_limit} from './middleware.js';
import * as applications from '../controllers/applications.js';
import * as skill_types from '../controllers/skill_types.js';
import * as skills from '../controllers/skills.js';
import * as support_statuses from '../controllers/support_statuses.js';
import * as chat from '../controllers/chat.js';
import * as search_index from '../controllers/search_index.js';

// Mounted at /api by app.js. Nothing here changes portfolio content: that is edited
// directly in the database.
export const api_router = Router();

// Public reads
api_router.get('/applications', applications.get_many);
api_router.get('/skill-types', skill_types.get_many);
api_router.get('/skills', skills.get_many);
api_router.get('/support-status', support_statuses.get_many);

// Chat
api_router.post('/chat', chat_rate_limit, chat.send_message);

// The background job behind the chat's search index, called by the database. Public but
// harmless: it takes no input, returns only counts, and does nothing when no work is queued.
api_router.post('/search-index/refresh', search_index_rate_limit, search_index.refresh);
