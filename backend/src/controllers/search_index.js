import {do_refresh} from '../data/search_index.js';

export const refresh = async (req, res) => {
    res.status(200).json(await do_refresh());
};
