const fs = require('fs');
const path = require('path');
const { pool } = require('./db');
const bcrypt = require('bcryptjs');

async function initDatabase() {
    console.log('Инициализация базы данных пожарной безопасности');
    
    try {
        const schemaPath = path.join(__dirname, 'schema.sql');
        const sqlSchema = fs.readFileSync(schemaPath, 'utf8');
        
        await pool.query(sqlSchema);
        console.log('[ОК] Таблицы, триггеры и структуры успешно созданы.');
        
        const adminPasswordHash = await bcrypt.hash('admin123', 10);
        await pool.query(`
            INSERT INTO users (username, email, password_hash, role) 
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (username) DO NOTHING
        `, ['admin', 'admin@security.com', adminPasswordHash, 'Администратор']);
        
        console.log('[ОК] Базовый администратор проверен/создан.');
        console.log('----------------------------------------------------');
        console.log('Данные для входа: admin / admin123');
        console.log('Статус: База данных полностью готова к работе.');
        
    } catch (err) {
        console.error('[ОШИБКА] Не удалось инициализировать базу данных:', err.message);
    } finally {
        process.exit(0);
    }
}

initDatabase();