// server.js (в корне проекта)
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('./database/db'); 

const app = express();
const PORT = 5000;
const SECRET_KEY = process.env.JWT_SECRET;

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));app.use(express.json());

// =========================================================================
// 1. MIDDLEWARE: ФУНКЦИИ ПРОВЕРКИ (ОБЯЗАТЕЛЬНО ДОЛЖНЫ БЫТЬ В САМОМ ВЕРХУ)
// =========================================================================

const nodemailer = require('nodemailer');
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,
  },
});

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) return res.status(401).json({ error: 'Доступ запрещен. Токен отсутствует.' });

  jwt.verify(token, SECRET_KEY, (err, user) => {
    if (err) return res.status(403).json({ error: 'Недействительный или просроченный токен.' });
    req.user = user; 
    next();
  });
};

// Проверка уровней доступа ролей 
const checkRole = (allowedRoles) => {
  return (req, res, next) => {
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Доступ запрещен. Ваша роль не позволяет изменять данные.' });
    }
    next();
  };
};

// =========================================================================
// 2. ХРАНИЛИЩА В ОПЕРАТИВНОЙ ПАМЯТИ (БЕЗ SQL)
// =========================================================================

const userReadNotifications = new Map(); // Для прочитанных уведомлений
const pendingRegistrations = new Map();  // Для 2FA кодов при регистрации

// =========================================================================
// 3. РОУТЫ (МАРШРУТЫ)
// =========================================================================

// --- УВЕДОМЛЕНИЯ (СИНХРОНИЗАЦИЯ ЧЕРЕЗ ОПЕРАТИВНУЮ ПАМЯТЬ) ---
app.get('/notifications/read', authenticateToken, (req, res) => {
  const userId = req.user.id;
  const readSet = userReadNotifications.get(userId) || new Set();
  res.status(200).json(Array.from(readSet));
});

app.post('/notifications/read', authenticateToken, (req, res) => {
  const userId = req.user.id;
  const { ids } = req.body;
  if (!ids || !ids.length) return res.json({ success: true });
  const readSet = userReadNotifications.get(userId) || new Set();
  ids.forEach(id => readSet.add(id));
  userReadNotifications.set(userId, readSet);
  res.status(200).json({ success: true });
});

// --- АВТОРИЗАЦИЯ И РЕГИСТРАЦИЯ (2FA) ---
app.post('/register-init', async (req, res) => {
  const { username, email, password } = req.body;
  try {
    const userExists = await pool.query('SELECT id FROM users WHERE email = $1 OR username = $2', [email, username]);
    if (userExists.rows.length > 0) {
      return res.status(400).json({ error: 'Инспектор с таким Логином или Email уже числится в базе.' });
    }
    const code = Math.floor(1000 + Math.random() * 9000).toString();
    const hashedPassword = await bcrypt.hash(password, 10);
    pendingRegistrations.set(email, { 
      username, email, password_hash: hashedPassword, code, 
      expires: Date.now() + 15 * 60000 
    });

 await transporter.sendMail({
  from: `"Журнал ПБ" <${process.env.GMAIL_USER}>`,
  to: email,
  subject: 'Ваш код подтверждения',
  html: `<h2>Код доступа: <b>${code}</b></h2>
         <p>Действителен 15 минут.</p>`,
});
    res.status(200).json({ message: 'Секретный код направлен на почту.' });
  } catch (error) {
    res.status(500).json({ error: 'Сбой генерации кода доступа.' });
  }
});

app.post('/register-verify', async (req, res) => {
  const { email, code } = req.body;
  const pendingUser = pendingRegistrations.get(email);
  if (!pendingUser) return res.status(400).json({ error: 'Код устарел или запрос не создавался.' });
  if (Date.now() > pendingUser.expires) {
    pendingRegistrations.delete(email);
    return res.status(400).json({ error: 'Время действия кода истекло.' });
  }
  if (pendingUser.code !== code) return res.status(400).json({ error: 'Введен неверный код доступа.' });

  try {
    await pool.query(
      'INSERT INTO users (username, email, password_hash, role) VALUES ($1, $2, $3, $4)',
      [pendingUser.username, pendingUser.email, pendingUser.password_hash, 'Пользователь'] 
    );
    pendingRegistrations.delete(email); 
    res.status(201).json({ message: 'Мандат инспектора успешно подтвержден.' }); 
  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера при записи в реестр.' }); 
  }
});

app.post('/login', async (req, res) => {
  const { username, password } = req.body;
  try {
    const result = await pool.query('SELECT * FROM users WHERE username = $1', [username]);
    const user = result.rows[0];

    if (!user) return res.status(401).json({ error: 'Неверное имя пользователя или пароль.' }); 
    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) return res.status(401).json({ error: 'Неверное имя пользователя или пароль.' });

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role }, 
      SECRET_KEY, 
      { expiresIn: '24h' }
    );
    
    res.status(200).json({ token, username: user.username, role: user.role }); 
  } catch (err) {
    res.status(500).json({ error: 'Внутренняя ошибка сервера.' });
  }
});

// --- ДАТЧИКИ ---
app.get('/sensors', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM fire_sensors ORDER BY id ASC');
    const mapped = result.rows.map(row => ({
      id: String(row.id), name: row.name, type: row.type, location: row.location,
      status: row.status, installationDate: row.installation_date,
      lastMaintenanceDate: row.last_maintenance_date, nextMaintenanceDate: row.next_maintenance_date
    }));
    res.status(200).json(mapped);
  } catch (err) {
    res.status(500).json({ error: 'Не удалось загрузить список датчиков' });
  }
});

app.get('/sensors/:id', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM fire_sensors WHERE id = $1', [req.params.id]);
    const row = result.rows[0];
    if (!row) return res.status(404).json({ error: 'Датчик безопасности не найден.' });
    
    res.status(200).json({
      id: String(row.id), name: row.name, type: row.type, location: row.location,
      status: row.status, installationDate: row.installation_date,
      lastMaintenanceDate: row.last_maintenance_date, nextMaintenanceDate: row.next_maintenance_date
    });
  } catch (err) {
    res.status(500).json({ error: 'Внутренняя ошибка сервера телеметрии.' });
  }
});
// --- УМНОЕ ИЗМЕНЕНИЕ СТАТУСА (ЛОГИКА КРОСС-ЗОН) ---
app.put('/sensors/:id/status', authenticateToken, checkRole(['Администратор', 'Инспектор']), async (req, res) => {
  const { status } = req.body;
  const sensorId = req.params.id;

  try {
    // 1. Обновляем статус датчика
    const updateRes = await pool.query(
      'UPDATE fire_sensors SET status = $1, last_maintenance_date = CURRENT_DATE WHERE id = $2 RETURNING *',
      [status, sensorId]
    );
    
    if (updateRes.rowCount === 0) return res.status(404).json({ error: 'Датчик не найден' });
    const targetSensor = updateRes.rows[0];

    // 2. АЛГОРИТМ КРОСС-ЗОН (Только при Сработке)
    let systemAlertLevel = status; 
    let responseMessage = 'Статус датчика успешно изменен';

    if (status === 'Сработка') {
      // Ищем, сколько всего сработавших датчиков в ЭТОМ ЖЕ помещении
      const countRes = await pool.query(
        "SELECT count(*) FROM fire_sensors WHERE location = $1 AND status = 'Сработка'",
        [targetSensor.location]
      );
      
      const triggeredCount = parseInt(countRes.rows[0].count, 10);

      if (triggeredCount === 1) {
        systemAlertLevel = 'Внимание'; // Желтый статус (Алгоритм А)
        responseMessage = `[КРОСС-ЗОНА] Внимание! В зоне "${targetSensor.location}" сработал 1 датчик. Ожидание подтверждения.`;
      } else if (triggeredCount >= 2) {
        systemAlertLevel = 'Пожар'; // Красный статус, запуск СОУЭ (Алгоритм С)
        responseMessage = `[КРОСС-ЗОНА] КРИТИЧЕСКАЯ ТРЕВОГА! В зоне "${targetSensor.location}" сработало ${triggeredCount} датчиков. ПОЖАР ПОДТВЕРЖДЕН!`;
      }
    }

    res.status(200).json({ 
      message: responseMessage, 
      systemAlertLevel, // Передаем уровень угрозы на фронтенд
      sensor: targetSensor 
    });
  } catch (err) {
    res.status(400).json({ error: 'Ошибка обновления телеметрии' });
  }
});

app.post('/sensors', authenticateToken, checkRole(['Администратор', 'Инспектор']), async (req, res) => {
  const { name, type, location, installationDate, lastMaintenanceDate, nextMaintenanceDate } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO fire_sensors (name, type, location, status, installation_date, last_maintenance_date, next_maintenance_date, user_id) 
       VALUES ($1, $2, $3, 'Активен', $4, $5, $6, $7) RETURNING id`,
      [name, type, location, installationDate, lastMaintenanceDate || null, nextMaintenanceDate, req.user.id]
    );
    res.status(201).json({ id: String(result.rows[0].id), ...req.body, status: 'Активен' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/sensors/:id', authenticateToken, checkRole(['Администратор', 'Инспектор']), async (req, res) => {
  const { name, type, location, installationDate, lastMaintenanceDate, nextMaintenanceDate } = req.body;
  try {
    const result = await pool.query(
      `UPDATE fire_sensors SET name=$1, type=$2, location=$3, installation_date=$4, last_maintenance_date=$5, next_maintenance_date=$6 WHERE id=$7`,
      [name, type, location, installationDate, lastMaintenanceDate || null, nextMaintenanceDate, req.params.id]
    );
    if (result.rowCount === 0) return res.status(404).json({ error: 'Датчик не найден' });
    res.json({ id: req.params.id, ...req.body });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/sensors/:id', authenticateToken, checkRole(['Администратор', 'Инспектор']), async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM fire_sensors WHERE id = $1', [req.params.id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Датчик не найден' });
    res.json({ message: 'Успешно удалено' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// --- АУДИТ ---
app.get('/audit-logs', authenticateToken, checkRole(['Администратор']), async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM audit_log ORDER BY changed_at DESC LIMIT 100');
    const mapped = result.rows.map(row => ({
      id: row.id, tableName: row.table_name, recordId: row.record_id,
      action: row.action, oldData: row.old_data, newData: row.new_data,
      changedBy: row.changed_by, changedAt: row.changed_at
    }));
    res.status(200).json(mapped);
  } catch (err) {
    res.status(500).json({ error: 'Не удалось загрузить журнал аудита.' });
  }
});

// --- ОГНЕТУШИТЕЛИ ---
app.get('/extinguishers', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM extinguishers');
    const mapped = result.rows.map(row => ({
      id: String(row.id), name: row.name, type: row.type, location: row.location,
      responsible: row.responsible, lastCheckDate: row.last_check_date,
      nextCheckDate: row.next_check_date, description: row.description
    }));
    res.status(200).json(mapped);
  } catch (err) {
    res.status(500).json({ error: 'Не удалось загрузить данные.' });
  }
});

app.get('/extinguishers/:id', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM extinguishers WHERE id = $1', [req.params.id]);
    const row = result.rows[0];
    if (!row) return res.status(404).json({ error: 'Огнетушитель не найден.' }); 
    
    res.status(200).json({
      id: String(row.id), name: row.name, type: row.type, location: row.location,
      responsible: row.responsible, lastCheckDate: row.last_check_date,
      nextCheckDate: row.next_check_date, description: row.description
    });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

app.post('/extinguishers', authenticateToken, checkRole(['Администратор', 'Инспектор']), async (req, res) => {
  const { name, type, lastCheckDate, nextCheckDate, location, responsible, description } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO extinguishers (name, type, last_check_date, next_check_date, location, responsible, description, user_id) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
      [name, type, lastCheckDate, nextCheckDate, location, responsible, description, req.user.id]
    );
    res.status(201).json({ id: String(result.rows[0].id), ...req.body }); 
  } catch (err) {
    res.status(400).json({ error: 'Ошибка входных данных.' });
  }
});

app.put('/extinguishers/:id', authenticateToken, checkRole(['Администратор', 'Инспектор']), async (req, res) => {
  const { name, type, lastCheckDate, nextCheckDate, location, responsible, description } = req.body;
  try {
    const result = await pool.query(
      `UPDATE extinguishers SET name=$1, type=$2, last_check_date=$3, next_check_date=$4, location=$5, responsible=$6, description=$7 
       WHERE id=$8`,
      [name, type, lastCheckDate, nextCheckDate, location, responsible, description, req.params.id]
    );
    if (result.rowCount === 0) return res.status(404).json({ error: 'Запись не найдена.' });
    res.status(200).json({ id: req.params.id, ...req.body });
  } catch (err) {
    res.status(400).json({ error: 'Ошибка обновления.' });
  }
});

app.delete('/extinguishers/:id', authenticateToken, checkRole(['Администратор', 'Инспектор']), async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM extinguishers WHERE id = $1', [req.params.id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Запись не найдена.' });
    res.status(200).json({ message: 'Успешно удалено.' });
  } catch (err) {
    res.status(400).json({ error: 'Ошибка удаления.' });
  }
});

app.listen(PORT, () => {
  console.log(`Сервер бэкенда запущен на http://localhost:${PORT}`);
});