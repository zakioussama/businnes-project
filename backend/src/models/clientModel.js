import pool from '../config/database.js';

class Client {
  static async create({ fullName, phone, email, notes, createdBy }) {
    const [result] = await pool.query(
      'INSERT INTO clients (full_name, phone, email, notes, created_by) VALUES (?, ?, ?, ?, ?)',
      [fullName, phone, email, notes, createdBy]
    );
    return { id: result.insertId, fullName, phone, email, notes, createdBy };
  }

  static async findAll() {
    const [rows] = await pool.query('SELECT * FROM clients');
    return rows;
  }

  static async findById(id) {
    const [rows] = await pool.query('SELECT * FROM clients WHERE id = ?', [id]);
    return rows[0];
  }

  static async update(id, { fullName, phone, email, notes }) {
    const [result] = await pool.query(
      'UPDATE clients SET full_name = ?, phone = ?, email = ?, notes = ? WHERE id = ?',
      [fullName, phone, email, notes, id]
    );
    return result.affectedRows > 0;
  }

  static async delete(id) {
    const [result] = await pool.query('DELETE FROM clients WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }
}

export default Client;
