import {Router} from 'express';

import {chat_rate_limit} from './middleware.js';
import * as applications from '../controllers/applications.js';
import * as skill_types from '../controllers/skill_types.js';
import * as skills from '../controllers/skills.js';
import * as support_statuses from '../controllers/support_statuses.js';
import * as chat from '../controllers/chat.js';

// Mounted at /api by app.js. Nothing here changes portfolio content: that is edited
// directly in the database.
export const api_router = Router();

// Public reads
api_router.get('/applications', applications.get_many);
api_router.get('/skill-types', skill_types.get_many);
api_router.get('/skills', skills.get_many);
api_router.get('/support-status', support_statuses.get_many);

// Chat (stateless for the model - turns are logged but never read back)
api_router.post('/chat', chat_rate_limit, chat.send_message);
