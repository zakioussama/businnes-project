import Search from '../models/searchModel.js';

/**
 * Handles global search requests across multiple data models.
 * @route GET /api/search
 */
export const globalSearch = async (req, res, next) => {
  const { q } = req.query;

  if (!q || q.trim() === '') {
    return res.status(200).json([]);
  }

  try {
    console.log(`[Search] Initiating search for query: "${q}"`);
    const results = await Search.searchAll(q);
    console.log(`[Search] Found ${results.length} results for query: "${q}"`);
    res.status(200).json(results);
  } catch (error) {
    console.error(`[Search] An error occurred during search for query: "${q}"`, error);
    next(error);
  }
};
