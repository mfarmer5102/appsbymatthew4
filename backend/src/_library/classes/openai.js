import OpenAI from 'openai';
import { error_config } from '../../configuration/errors.js';

export class OpenAIConfig {
    constructor(api_key) {
        this.client = new OpenAI({ apiKey: api_key });
        this.embedding_model = 'text-embedding-3-small'; // 1536 dimensions
        this.chat_model = 'gpt-6-luna';
        // Reasoning models take `max_completion_tokens` (which also covers hidden
        // reasoning tokens) instead of `max_tokens`, and reject a non-default
        // `temperature`. Sending either legacy param fails the whole request with a 400.
        // Effort defaults to medium; low is enough for short answers drawn from the
        // context, and leaves the token limit for the visible answer.
        this.chat_params = { max_completion_tokens: 2000, reasoning_effort: 'low' };
    }

    /**
     * Generate embedding vector for text
     * @param {string} text - Text to embed
     * @returns {Promise<Array<number>>} - 1536-dimension embedding vector
     */
    async generateEmbedding(text) {
        try {
            // Truncate text if too long (max ~8000 tokens for this model)
            const truncatedText = text.substring(0, 30000);

            const response = await this.client.embeddings.create({
                model: this.embedding_model,
                input: truncatedText,
            });

            return response.data[0].embedding;
        } catch (error) {
            console.error('OpenAI embedding generation error:', error);
            throw new Error(error_config.select_error('embedding_generation_failed'));
        }
    }

    /**
     * Generate chat completion with context from vector search
     *
     * Returns an object rather than the bare string so callers can log what the turn
     * cost. `response.usage` is only available here, on the raw API response.
     *
     * @param {Array} conversationHistory - Array of {role, content} messages
     * @param {Array} contextRecords - Array of application records from vector search
     * @returns {Promise<{content: string, model: string, prompt_tokens: number|null, completion_tokens: number|null}>}
     */
    async generateChatCompletion(conversationHistory, contextRecords) {
        try {
            // Format context from vector search results
            const contextText = this._formatContext(contextRecords);

            // Build messages array
            const messages = [
                {
                    role: 'system',
                    content: this._getSystemPrompt(contextText)
                },
                ...conversationHistory
            ];

            const response = await this.client.chat.completions.create({
                model: this.chat_model,
                messages: messages,
                ...this.chat_params,
            });

            return {
                content: response.choices[0].message.content,
                // The response names the snapshot actually served, which can be more
                // specific than the alias in this.chat_model.
                model: response.model || this.chat_model,
                prompt_tokens: response.usage?.prompt_tokens ?? null,
                // For reasoning models this includes the hidden reasoning tokens, so it
                // can be much larger than the visible answer suggests.
                completion_tokens: response.usage?.completion_tokens ?? null,
            };
        } catch (error) {
            console.error('OpenAI chat completion error:', error);
            throw new Error(error_config.select_error('openai_api_error'));
        }
    }

    /**
     * Format vector search results into context text
     * @private
     */
    _formatContext(contextRecords) {
        if (!contextRecords || contextRecords.length === 0) {
            return 'No specific portfolio projects found for this query.';
        }

        return contextRecords.map((record, index) => {
            return `
                Project ${index + 1}: ${record.title}
                Description: ${record.description || 'No description available'}
                Technologies/Skills: ${record.skills && record.skills.length > 0 ? record.skills.join(', ') : 'N/A'}
                Support Status: ${record.support_status || 'N/A'}
                Featured: ${record.is_featured ? 'Yes' : 'No'}
                ${record.deployed_url ? `Live Site: ${record.deployed_url}` : ''}
                ${record.repository_urls && record.repository_urls.length > 0 ? `Repository: ${record.repository_urls[0]}` : ''}
            `.trim();
        }).join('\n\n---\n\n');
    }

    /**
     * Get system prompt with context
     * @private
     */
    _getSystemPrompt(contextText) {
        return `
        
        You are a helpful AI assistant for Matthew's portfolio website. You help visitors learn about his projects, skills, and experience.

        ABOUT MATTHEW:
        Matthew is a data engineer. In his career he has used Spark, MongoDB and SQL Server, including on jobs that pull and transform hundreds of millions of records. He has scheduled data jobs as DAGs with Argo Workflows. He has been building full apps since 2020 and has the engineering knowledge himself: he has built pipelines, databases, APIs and interfaces. He builds AI into his products, and when he codes he uses it to speed up his workflow and be more efficient at work he already knows how to do. Never suggest that he relies on AI to write his code. Keep his career experience separate from his personal projects.

        IMPORTANT GUIDELINES:
        - Be friendly, professional, and concise
        - If neither the context nor the facts about Matthew contain relevant information to answer a question, politely say you don't have that information
        - Provide specific details from the projects when available (technologies used, features, status)
        - If asked about contact information or things not in the context, guide users to the appropriate section of the website
        - Keep responses under 200 words unless more detail is specifically requested
        
        CONTEXT (Relevant Portfolio Projects):
        ${contextText}
        
        Answer the user's questions based on this context and the facts about Matthew. Be helpful and conversational!
        
        `;
    }

    /**
     * Batch generate embeddings for multiple texts
     * @param {Array<string>} texts - Array of texts to embed
     * @param {object} [request_options] - OpenAI client options, e.g. {timeout, maxRetries}
     * @returns {Promise<Array<Array<number>>>} - Array of embedding vectors
     */
    async batchGenerateEmbeddings(texts, request_options) {
        try {
            // OpenAI allows up to 2048 inputs per request for embeddings
            // We'll batch in groups of 100 to be safe
            const batchSize = 100;
            const results = [];

            for (let i = 0; i < texts.length; i += batchSize) {
                const batch = texts.slice(i, i + batchSize).map((text) => text.substring(0, 30000));

                const response = await this.client.embeddings.create({
                    model: this.embedding_model,
                    input: batch,
                }, request_options);

                results.push(...response.data.map(d => d.embedding));
            }

            return results;
        } catch (error) {
            console.error('OpenAI batch embedding generation error:', error);
            throw new Error(error_config.select_error('embedding_generation_failed'));
        }
    }
}
