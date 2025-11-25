import pool from '../config/database.js';

class Notification {
  /**
   * Creates a notification for a single user.
   */
  static async create({ userId, title, message }) {
    const [result] = await pool.query(
      'INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)',
      [userId, title, message]
    );
    return { id: result.insertId };
  }
  
  /**
   * Creates notifications for all users with a specific role.
   */
  static async createForRole({ role, title, message }) {
    const connection = await pool.getConnection();
    try {
      // 1. Find all users with the specified role
      const [users] = await connection.query('SELECT id FROM users WHERE role = ?', [role]);
      
      if (users.length === 0) {
        return; // No users with this role found
      }

      // 2. Prepare bulk insert data
      const notificationData = users.map(user => [user.id, title, message]);
      
      // 3. Bulk insert notifications
      await connection.query(
        'INSERT INTO notifications (user_id, title, message) VALUES ?',
        [notificationData]
      );
    } catch (error) {
        console.error(`Failed to create notifications for role '${role}':`, error.message);
    }
     finally {
      connection.release();
    }
  }

  /**
   * Finds all unread notifications for a specific user.
   */
  static async findByUser(userId) {
    const [rows] = await pool.query(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC',
      [userId]
    );
    return rows;
  }
  
  /**
   * Finds a single notification by its ID.
   */
  static async findById(id) {
    const [rows] = await pool.query('SELECT * FROM notifications WHERE id = ?', [id]);
    return rows[0];
  }


  /**
   * Marks a single notification as read.
   */
  static async markAsRead(id) {
    const [result] = await pool.query(
      'UPDATE notifications SET read_status = 1 WHERE id = ?',
      [id]
    );
    return result.affectedRows > 0;
  }
}

export default Notification;
