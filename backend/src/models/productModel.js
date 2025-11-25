import pool from '../config/database.js';

class Product {
  static async create({ supplierId, productName, type, duration, price, cost, renewable, capacity }) {
    const [result] = await pool.query(
      'INSERT INTO products (supplier_id, product_name, type, duration, price, cost, renewable, capacity) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [supplierId, productName, type, duration, price, cost, renewable, capacity]
    );
    return { id: result.insertId, supplierId, productName, price, cost };
  }

  static async findAll() {
    const [rows] = await pool.query('SELECT * FROM products');
    return rows;
  }

  static async findById(id) {
    const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [id]);
    return rows[0];
  }

  static async update(id, { supplierId, productName, type, duration, price, cost, renewable, capacity }) {
    const [result] = await pool.query(
      'UPDATE products SET supplier_id = ?, product_name = ?, type = ?, duration = ?, price = ?, cost = ?, renewable = ?, capacity = ? WHERE id = ?',
      [supplierId, productName, type, duration, price, cost, renewable, capacity, id]
    );
    return result.affectedRows > 0;
  }

  static async delete(id) {
    const [result] = await pool.query('DELETE FROM products WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }

  // Helper to check if a supplier exists
  static async supplierExists(supplierId) {
    const [rows] = await pool.query('SELECT id FROM suppliers WHERE id = ?', [supplierId]);
    return rows.length > 0;
  }
}

export default Product;
