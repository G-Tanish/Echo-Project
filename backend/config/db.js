// Sets up the connection pool to your PostgreSQL database.

const { Pool } = require('pg');
require('dotenv').config();

// We extract the database connection into its own file 
// so that it can be easily imported into any of our route files.
const pool = new Pool({
  user: process.env.PG_USER,
  host: process.env.PG_HOST,
  database: process.env.PG_DATABASE,
  password: process.env.PG_PASSWORD,
  port: process.env.PG_PORT,
});

// Test Database Connection on startup
pool.connect((err, client, release) => {
  if (err) {
    return console.error('Error acquiring client', err.stack);
  }
  client.query('SELECT NOW()', (err, result) => {
    release();
    if (err) {
      return console.error('Error executing query', err.stack);
    }
    console.log('Connected to PostgreSQL Database at:', result.rows[0].now);
  });
});

module.exports = pool;