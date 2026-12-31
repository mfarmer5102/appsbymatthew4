// The Lambda handler: turns each API Gateway (REST API) event into a request to the same
// Express app the local server runs. The function's handler setting names this file and
// export, so renaming either breaks the deployed function.
import serverlessExpress from '@codegenie/serverless-express';

import {app} from './app.js';

const handler = serverlessExpress({
    app,
    // Named rather than detected from the event's shape.
    eventSourceName: 'AWS_API_GATEWAY_V1',
    // Without this, a {proxy+} resource is routed by the part after its prefix.
    useFullPath: true,
});

// Routes match event.path exactly as API Gateway sends it, so the library must not see
// customDomain, which makes it strip a custom domain's base path.
export const handle_lambda_request = (event, context) => handler({
    ...event,
    multiValueQueryStringParameters:
        event.multiValueQueryStringParameters ?? event.queryStringParameters,
    requestContext: {...event.requestContext, customDomain: undefined},
}, context);
