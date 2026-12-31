// Integration tests: the real app against the real database (SUPABASE_DB_URL and
// OPENAI_API_KEY from backend/.env), served on an ephemeral port. Run with `npm test`.
//
// They never write. Every write route is exercised only on paths that are rejected
// before any SQL runs - a bad admin code, or a correct one with a missing field - and
// chat only with an empty message, which returns before calling OpenAI or logging.
import {after, before, describe, test} from 'node:test';
import assert from 'node:assert/strict';
import {config as load_dotenv} from 'dotenv';

load_dotenv({quiet: true});

const {app, close_app} = await import('../app.js');
const {handle_lambda_request} = await import('../_aws_lambda.mjs');

let server;
let base;

before(async () => {
    server = app.listen(0, '127.0.0.1');
    await new Promise((resolve) => server.once('listening', resolve));
    base = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
    server.close();
    await close_app();
});

const get_json = async (path, init) => {
    const response = await fetch(`${base}${path}`, init);
    return {status: response.status, headers: response.headers, body: await response.json()};
};

const write = (method, path, body, headers = {}) => get_json(path, {
    method,
    headers: {'Content-Type': 'application/json', ...headers},
    body: JSON.stringify(body),
});

describe('public reads', () => {
    for (const path of ['/applications', '/skills', '/skill-types', '/support-status']) {
        test(`GET ${path} returns a page`, async () => {
            const {status, body} = await get_json(`${path}?limit=2`);
            assert.equal(status, 200);
            assert.ok(Array.isArray(body.data));
            assert.equal(body.pagination.limit, 2);
        });
    }

    test('applications search matches title or description', async () => {
        const {body: all} = await get_json('/applications?limit=1');
        const word = all.data[0].title.split(' ')[0].toLowerCase();

        const {body} = await get_json(`/applications?search=${encodeURIComponent(word)}`);
        assert.ok(body.data.length > 0);
        for (const row of body.data) {
            assert.ok(`${row.title} ${row.description}`.toLowerCase().includes(word));
        }
    });

    test('skills filter by skill type name', async () => {
        const {body: types} = await get_json('/skill-types?limit=1');
        const skill_type = types.data[0].skill_type;

        const {body} = await get_json(`/skills?skill_type=${encodeURIComponent(skill_type)}`);
        assert.ok(body.data.length > 0);
        assert.ok(body.data.every((row) => row.skill_type === skill_type));
    });
});

describe('admin writes', () => {
    test('rejected without the admin code', async () => {
        const {status, body} = await write('POST', '/skill-types', {skill_type: 'never written'});
        assert.equal(status, 401);
        assert.equal(body, 'Invalid token.');
    });

    test('rejected with a wrong admin code', async () => {
        const {status} = await write('DELETE', '/skills', {skill_key: 1}, {Authorization: 'wrong'});
        assert.equal(status, 401);
    });

    // The correct code reaches validation, which fails on the empty body before any SQL.
    test('accepted with the admin code, whatever its header casing', {
        skip: !process.env.APPSBYMATTHEW_ADMIN_CODE && 'APPSBYMATTHEW_ADMIN_CODE not set',
    }, async () => {
        const {status, body} = await write('POST', '/skill-types', {}, {
            authorization: process.env.APPSBYMATTHEW_ADMIN_CODE,
        });
        assert.equal(status, 400);
        assert.equal(body, 'One or more required fields are missing or invalid.');
    });
});

describe('admin code check', () => {
    test('rejected without a code, or with a wrong one', async () => {
        for (const headers of [{}, {Authorization: 'wrong'}]) {
            const {status, body} = await write('POST', '/admin/verify', {}, headers);
            assert.equal(status, 401);
            assert.equal(body, 'Invalid token.');
        }
    });

    test('accepted with the admin code', {
        skip: !process.env.APPSBYMATTHEW_ADMIN_CODE && 'APPSBYMATTHEW_ADMIN_CODE not set',
    }, async () => {
        const {status, body} = await write('POST', '/admin/verify', {}, {
            Authorization: process.env.APPSBYMATTHEW_ADMIN_CODE,
        });
        assert.equal(status, 200);
        assert.deepEqual(body, {is_admin: true});
    });
});

describe('errors and CORS', () => {
    test('unknown route is a 404', async () => {
        const {status, body} = await get_json('/nope');
        assert.equal(status, 404);
        assert.equal(body, 'Not found.');
    });

    test('malformed JSON is a 400', async () => {
        const response = await fetch(`${base}/chat`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: '{oops',
        });
        assert.equal(response.status, 400);
    });

    test('an empty chat message is answered without calling OpenAI', async () => {
        const {status, body} = await write('POST', '/chat', {message: ''});
        assert.equal(status, 200);
        assert.equal(body.session_id, null);
    });

    test('the site origin may send the admin header', async () => {
        const response = await fetch(`${base}/applications`, {
            method: 'OPTIONS',
            headers: {
                'Origin': 'https://www.appsbymatthew.com',
                'Access-Control-Request-Method': 'PUT',
                'Access-Control-Request-Headers': 'authorization,content-type',
            },
        });
        assert.equal(response.status, 204);
        assert.equal(response.headers.get('access-control-allow-origin'), 'https://www.appsbymatthew.com');
        assert.match(response.headers.get('access-control-allow-headers'), /Authorization/);
    });

    test('other origins get no CORS grant', async () => {
        const {headers} = await get_json('/skill-types', {headers: {Origin: 'https://evil.example'}});
        assert.equal(headers.get('access-control-allow-origin'), null);
    });
});

// The deployed entry point, given the events API Gateway sends. Only the last one reaches SQL, and it reads.
describe('Lambda handler', () => {
    const invoke = async (overrides) => {
        const response = await handle_lambda_request({
            httpMethod: 'GET',
            path: '/api/nope',
            headers: {},
            multiValueHeaders: {},
            queryStringParameters: null,
            multiValueQueryStringParameters: null,
            pathParameters: null,
            requestContext: {identity: {sourceIp: '203.0.113.7'}},
            body: null,
            isBase64Encoded: false,
            ...overrides,
        }, {});
        return {...response, body: response.body && JSON.parse(response.body)};
    };

    const json_headers = {
        headers: {'Content-Type': 'application/json'},
        multiValueHeaders: {'Content-Type': ['application/json']},
    };

    test('unknown route is a 404 with a JSON string body', async () => {
        const {statusCode, body} = await invoke({});
        assert.equal(statusCode, 404);
        assert.equal(body, 'Not found.');
    });

    test('parses a JSON body', async () => {
        const {statusCode, body} = await invoke({
            httpMethod: 'POST', path: '/api/chat', body: '{"message": ""}', ...json_headers,
        });
        assert.equal(statusCode, 200);
        assert.equal(body.session_id, null);
    });

    test('routes a write to the admin check', async () => {
        const {statusCode, body} = await invoke({
            httpMethod: 'DELETE', path: '/api/skills', body: '{"skill_key": 1}', ...json_headers,
        });
        assert.equal(statusCode, 401);
        assert.equal(body, 'Invalid token.');
    });

    for (const [label, overrides] of [
        ['a {proxy+} resource', {pathParameters: {proxy: 'chat'}}],
        ['a custom domain base path', {
            requestContext: {identity: {}, customDomain: {basePathMatched: 'api'}},
        }],
    ]) {
        test(`matches the full path behind ${label}`, async () => {
            const {statusCode} = await invoke({
                httpMethod: 'POST', path: '/api/chat', body: '{"message": ""}', ...json_headers, ...overrides,
            });
            assert.equal(statusCode, 200);
        });
    }

    test('answers a CORS preflight for the site', async () => {
        const origin = 'https://www.appsbymatthew.com';
        const {statusCode, multiValueHeaders} = await invoke({
            httpMethod: 'OPTIONS',
            path: '/api/applications',
            headers: {Origin: origin},
            multiValueHeaders: {Origin: [origin], 'Access-Control-Request-Method': ['PUT']},
        });
        assert.equal(statusCode, 204);
        assert.deepEqual(multiValueHeaders['access-control-allow-origin'], [origin]);
    });

    test('reads query parameters', {
        skip: !process.env.SUPABASE_DB_URL && 'SUPABASE_DB_URL not set',
    }, async () => {
        const {statusCode, body} = await invoke({
            path: '/api/skill-types',
            queryStringParameters: {limit: '1'},
            multiValueQueryStringParameters: {limit: ['1']},
        });
        assert.equal(statusCode, 200);
        assert.equal(body.pagination.limit, 1);
    });
});
