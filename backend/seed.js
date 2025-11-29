import bcrypt from 'bcrypt';
import pool from './src/config/database.js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

/**
 * Seeds the database with a default admin user if one doesn't already exist.
 */
const seedAdminUser = async () => {
  console.log('Starting to seed the admin user...');

  const username = 'admin';
  const password = 'password123'; // It is strongly recommended to change this in a production environment
  const role = 'admin';

  let connection;
  try {
    connection = await pool.getConnection();
    console.log('Database connection acquired.');

    // Check if an admin user already exists to prevent duplicates
    const [existingUsers] = await connection.query('SELECT id FROM users WHERE username = ?', [username]);

    if (existingUsers.length > 0) {
      console.log('Admin user already exists. No action needed.');
      return;
    }

    console.log('Admin user not found, creating one...');

    // Hash the default password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    console.log('Password hashed.');

    // Insert the new admin user into the database
    const [result] = await connection.query(
      'INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
      [username, hashedPassword, role]
    );

    console.log('-----------------------------------------');
    console.log('✅ Admin user seeded successfully!');
    console.log(`   ID: ${result.insertId}`);
    console.log(`   Username: ${username}`);
    console.log(`   Password: ${password}`);
    console.log('-----------------------------------------');

  } catch (error) {
    console.error('❌ Error seeding admin user:', error.message);
    process.exit(1); // Exit with failure code
  } finally {
    if (connection) {
      connection.release();
      console.log('Database connection released.');
    }
    // End the pool so the script terminates
    await pool.end();
  }
};

seedAdminUser();
