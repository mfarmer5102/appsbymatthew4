import {do_get_many} from '../data/support_statuses.js';

// Express 5 forwards a rejected promise to the error handler in app.js, so
// this needs no try/catch.

export const get_many = async (req, res) => {
    res.status(200).json(await do_get_many({query: req.query}));
};
