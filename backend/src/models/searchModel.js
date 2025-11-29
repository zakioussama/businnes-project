import pool from '../config/database.js';

class Search {
  /**
   * Searches across multiple tables for a given query string.
   * @param {string} query - The string to search for.
   * @returns {Promise<Array<{id: number, name: string, type: string}>>} A list of matching results.
   */
  static async searchAll(query) {
    const searchQuery = `%${query}%`;
    let combinedResults = [];

    try {
      console.log('[SearchModel] Searching clients...');
      const [clientRows] = await pool.query("SELECT id, full_name AS name, 'client' AS type FROM clients WHERE full_name LIKE ?", [searchQuery]);
      combinedResults.push(...clientRows);
    } catch (e) {
      console.error('[SearchModel] Error searching clients:', e.message);
      throw e; // Re-throw to be caught by controller
    }

    try {
      console.log('[SearchModel] Searching products...');
      const [productRows] = await pool.query("SELECT id, product_name AS name, 'product' AS type FROM products WHERE product_name LIKE ?", [searchQuery]);
      combinedResults.push(...productRows);
    } catch (e) {
      console.error('[SearchModel] Error searching products:', e.message);
      throw e;
    }

    try {
      console.log('[SearchModel] Searching suppliers...');
      const [supplierRows] = await pool.query("SELECT id, name, 'supplier' AS type FROM suppliers WHERE name LIKE ?", [searchQuery]);
      combinedResults.push(...supplierRows);
    } catch (e) {
      console.error('[SearchModel] Error searching suppliers:', e.message);
      throw e;
    }

    return combinedResults;
  }
}

export default Search;
