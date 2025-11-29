import pool from '../config/database.js';

class Ticket {
  static async create({ title, userId, clientId, type, priority, description }) {
    const [result] = await pool.query(
      'INSERT INTO tickets (title, user_id, client_id, type, priority, description, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [title, userId, clientId, type, priority, description, 'open']
    );
    return { id: result.insertId };
  }

  static async findAll() {
    const [rows] = await pool.query(`
        SELECT 
            t.id, t.title, t.status, t.priority, t.type, t.created_at,
            creator.username AS created_by,
            assignee.username AS assigned_to,
            c.full_name AS client_name
        FROM tickets t
        JOIN users creator ON t.user_id = creator.id
        LEFT JOIN users assignee ON t.assigned_to = assignee.id
        LEFT JOIN clients c ON t.client_id = c.id
        ORDER BY t.updated_at DESC
    `);
    return rows;
  }
  
  static async findByCreator(userId) {
     const [rows] = await pool.query(`
        SELECT 
            t.id, t.title, t.status, t.priority, t.type, t.created_at,
            assignee.username AS assigned_to,
            c.full_name AS client_name
        FROM tickets t
        LEFT JOIN users assignee ON t.assigned_to = assignee.id
        LEFT JOIN clients c ON t.client_id = c.id
        WHERE t.user_id = ?
        ORDER BY t.updated_at DESC
    `, [userId]);
    return rows;
  }

  static async findById(id) {
    const [rows] = await pool.query(`
        SELECT 
            t.id, t.title, t.status, t.priority, t.type, t.created_at, t.description, t.user_id, t.client_id, t.assigned_to, t.updated_at,
            creator.username AS created_by,
            assignee.username AS assigned_to_user_name,
            c.full_name AS client_name
        FROM tickets t
        JOIN users creator ON t.user_id = creator.id
        LEFT JOIN users assignee ON t.assigned_to = assignee.id
        LEFT JOIN clients c ON t.client_id = c.id
        WHERE t.id = ?
    `, [id]);
    return rows[0];
  }

  static async assign(id, assignedTo) {
    const [result] = await pool.query(
      "UPDATE tickets SET assigned_to = ?, status = 'assigned' WHERE id = ?",
      [assignedTo, id]
    );
    return result.affectedRows > 0;
  }

  static async updateStatus(id, status) {
    const [result] = await pool.query(
      'UPDATE tickets SET status = ? WHERE id = ?',
      [status, id]
    );
    return result.affectedRows > 0;
  }

  static async delete(id) {
    const [result] = await pool.query('DELETE FROM tickets WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }
}

export default Ticket;
