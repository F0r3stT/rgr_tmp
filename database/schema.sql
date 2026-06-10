-- Создание базы данных (если запускаешь скрипт вручную, раскомментируй)
-- CREATE DATABASE fire_safety;
-- \c fire_safety;

-- 1. Таблица пользователей (для авторизации)
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'Пользователь' CHECK (role IN ('Пользователь', 'Инспектор', 'Администратор')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Таблица Огнетушителей
CREATE TABLE IF NOT EXISTS extinguishers (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    type VARCHAR(50) NOT NULL CHECK (type IN ('Порошковый', 'Углекислотный', 'Воздушно-пенный', 'Хладоновый')),
    location VARCHAR(255) NOT NULL,
    responsible VARCHAR(100) NOT NULL,
    status VARCHAR(50) DEFAULT 'Исправен' CHECK (status IN ('Исправен', 'В ремонте', 'Списан', 'Просрочен')),
    last_check_date DATE NOT NULL,
    next_check_date DATE NOT NULL,
    description TEXT,
    user_id INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Таблица Датчиков пожаротушения
CREATE TABLE IF NOT EXISTS fire_sensors (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    type VARCHAR(50) NOT NULL CHECK (type IN ('Дымовой', 'Тепловой', 'Пламени', 'Комбинированный', 'Ручной')),
    location VARCHAR(255) NOT NULL,
    status VARCHAR(50) DEFAULT 'Активен' CHECK (status IN ('Активен', 'Ошибка связи', 'Отключен', 'Сработка')),
    installation_date DATE NOT NULL,
    last_maintenance_date DATE,
    next_maintenance_date DATE,
    user_id INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Логирование изменений
CREATE TABLE IF NOT EXISTS audit_log (
    id SERIAL PRIMARY KEY,
    table_name VARCHAR(50) NOT NULL,
    record_id INTEGER NOT NULL,
    action VARCHAR(15) NOT NULL,
    old_data JSONB,
    new_data JSONB,
    changed_by VARCHAR(100),
    changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ================= ФУНКЦИИ И ТРИГГЕРЫ =================

-- Функция: Автоматическое обновление updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$;

-- Навешиваем триггеры на обновление времени
DROP TRIGGER IF EXISTS trg_update_extinguishers_timestamp ON extinguishers;
CREATE TRIGGER trg_update_extinguishers_timestamp
BEFORE UPDATE ON extinguishers FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS trg_update_sensors_timestamp ON fire_sensors;
CREATE TRIGGER trg_update_sensors_timestamp
BEFORE UPDATE ON fire_sensors FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Функция: Проверка дат (Следующая проверка не может быть раньше предыдущей)
CREATE OR REPLACE FUNCTION check_valid_dates()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.next_check_date <= NEW.last_check_date THEN
        RAISE EXCEPTION 'Дата следующей проверки должна быть строго позже даты последней проверки!';
    END IF;
    RETURN NEW;
END;
$$;

-- Триггер для дат огнетушителей
DROP TRIGGER IF EXISTS trg_check_extinguisher_dates ON extinguishers;
CREATE TRIGGER trg_check_extinguisher_dates
BEFORE INSERT OR UPDATE ON extinguishers
FOR EACH ROW EXECUTE FUNCTION check_valid_dates();

-- Функция: Логирование изменений в огнетушителях
CREATE OR REPLACE FUNCTION audit_update_extinguisher()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, old_data, new_data, changed_by)
    VALUES ('extinguishers', NEW.id, 'ОБНОВЛЕНИЕ', row_to_json(OLD), row_to_json(NEW), CURRENT_USER);
    RETURN NEW;
END;
$$;

-- Таблица Инцидентов (Срабатывание датчиков или пожары)
CREATE TABLE IF NOT EXISTS fire_incidents (
    id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    incident_level INTEGER CHECK (incident_level IN (1, 2, 3, 4, 5)), -- 1-Ложное, 5-Пожар
    status VARCHAR(50) DEFAULT 'Активен' CHECK (status IN ('Активен', 'Ложное срабатывание', 'Устранен')),
    sensor_id INTEGER REFERENCES fire_sensors(id), -- Какой датчик сработал (связь)
    registered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP
);

-- Таблица Технического обслуживания (Меры реагирования/Ремонт)
CREATE TABLE IF NOT EXISTS maintenance_tasks (
    id SERIAL PRIMARY KEY,
    task_name VARCHAR(150) NOT NULL,
    task_type VARCHAR(50) CHECK (task_type IN ('Плановое ТО', 'Внеплановый ремонт', 'Замена')),
    description TEXT,
    status VARCHAR(50) DEFAULT 'Запланировано' CHECK (status IN ('Запланировано', 'В процессе', 'Выполнено')),
    extinguisher_id INTEGER REFERENCES extinguishers(id), -- Если чиним огнетушитель
    sensor_id INTEGER REFERENCES fire_sensors(id),      -- Если чиним датчик
    user_id INTEGER REFERENCES users(id),               -- Кто выполняет
    scheduled_date DATE NOT NULL,
    completed_at TIMESTAMP
);

-- Триггер аудита
DROP TRIGGER IF EXISTS trg_audit_extinguisher_update ON extinguishers;
CREATE TRIGGER trg_audit_extinguisher_update
AFTER UPDATE ON extinguishers
FOR EACH ROW EXECUTE FUNCTION audit_update_extinguisher();

-- Функция: Получить статистику по просроченному оборудованию (для дашборда)
CREATE OR REPLACE FUNCTION get_overdue_equipment_count()
RETURNS TABLE(equipment_type VARCHAR, overdue_count BIGINT) 
LANGUAGE plpgsql AS $$
BEGIN
    RETURN QUERY 
    SELECT 'Огнетушители'::VARCHAR, COUNT(*) FROM extinguishers WHERE next_check_date < CURRENT_DATE
    UNION ALL
    SELECT 'Датчики'::VARCHAR, COUNT(*) FROM fire_sensors WHERE next_maintenance_date < CURRENT_DATE;
END;
$$;