// db.js
const { Pool } = require('pg');
require('dotenv').config(); // Убедись, что сделал npm install dotenv

const pool = new Pool({
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'root',
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'fire_safety', // Название базы
});

const query = (text, params) => pool.query(text, params);

module.exports = { pool, query };