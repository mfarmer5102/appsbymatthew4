import secret_config from './secrets.js';
import {OpenAIConfig} from '../_library/classes/openai.js';

// One client for the whole process: the write paths' embeddings and the site's chat.
export const openai_config = new OpenAIConfig(secret_config['OPENAI_API_KEY']);
