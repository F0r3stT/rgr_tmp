// src/pages/MapPage.js
import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { sensorService } from '../services/api';
import { ExtinguisherContext } from '../store/extinguisherSlice';
import Loader from '../components/Loader';
import { NotificationContext } from '../store/NotificationContext';
import './MapPage.css';
 
const FLOORS = ['Подвал', '1 этаж', '2 этаж', '3 этаж'];
 
// ─────────────────────────────────────────────────────────────────────────────
// КООРДИНАТЫ КОМНАТ (% от размеров контейнера карты)
// ─────────────────────────────────────────────────────────────────────────────
const ROOM_COORDINATES = {
  // ── ПОДВАЛ ──────────────────────────────────────────────────────────────────
  'Склад ГСМ':       { x: 25, y: 25 }, 
  'Бойлерная':       { x: 69, y: 25 }, 
  'Коридор подвала': { x: 50, y: 50 }, 
  'Венткамера':      { x: 31, y: 75 }, 
  'Архив подвала':   { x: 75, y: 75 }, 
 
  // ── 1 ЭТАЖ ──────────────────────────────────────────────────────────────────
  'Сборочный цех':   { x: 25, y: 29 }, 
  'Основной коридор':{ x: 50, y: 59 }, 
  'Пост охраны':     { x: 22, y: 81 }, 
  'Главный вход':    { x: 50, y: 86 }, 
  'Диспетчерская':   { x: 78, y: 81 }, 
 
  // ── 2 ЭТАЖ ──────────────────────────────────────────────────────────────────
  'Серверная':          { x: 19, y: 20 }, 
  'Офис open-space':    { x: 63, y: 20 }, 
  'Кабинет директора':  { x: 22, y: 63 }, 
  'Центральный холл':   { x: 53, y: 63 }, 
  'Бухгалтерия':        { x: 81, y: 63 }, 
 
  // ── 3 ЭТАЖ ──────────────────────────────────────────────────────────────────
  'Лаборатория №1':  { x: 28, y: 25 }, 
  'Лаборатория №2':  { x: 72, y: 25 }, 
  'Коридор 3 этажа': { x: 50, y: 50 }, 
  'Учебный класс':   { x: 28, y: 77 }, 
  'Конференц-зал':   { x: 72, y: 77 }, 
};
 
const STAIRCASE_BY_FLOOR = {
  'Подвал': { left: { x: 8,  y: 50 }, right: { x: 92, y: 50 } },
  '1 этаж': { left: { x: 8,  y: 29 }, right: { x: 92, y: 29 } },
  '2 этаж': { left: { x: 8,  y: 63 }, right: { x: 92, y: 63 } },
  '3 этаж': { left: { x: 8,  y: 50 }, right: { x: 92, y: 50 } },
};
 
const MapPage = () => {
  const [sensors, setSensors] = useState([]);
  const [loadingSensors, setLoadingSensors] = useState(true);
  const [activeFloor, setActiveFloor] = useState('1 этаж');
 
  const { refreshAlerts, fireAlert } = useContext(NotificationContext);
  const [activeTooltip, setActiveTooltip] = useState(null);
  
  const navigate = useNavigate();
  const { items: extinguishers, loadAll: loadExtinguishers, loading: loadingExt } = useContext(ExtinguisherContext);
  const role = localStorage.getItem('role') || 'Пользователь';
 
  // Счётчик размещённых устройств в комнатах на текущем рендере
  // Сбрасывается при каждом обновлении UI, координируя наложение
  const roomOccupancyCounters = {};

  const parseLocation = (locationStr) => {
    const str = (locationStr || '').trim();
    let floor = '1 этаж';
    if (str.toLowerCase().startsWith('подвал'))   floor = 'Подвал';
    else if (str.toLowerCase().startsWith('2 этаж')) floor = '2 этаж';
    else if (str.toLowerCase().startsWith('3 этаж')) floor = '3 этаж';
 
    const room = str.replace(/^(Подвал|1 этаж|2 этаж|3 этаж),\s*/i, '').trim();
    return { floor, room };
  };
 
  // МОДИФИЦИРОВАННЫЙ МЕТОД: Вычисляет координаты с учётом "соседей" по комнате
  const getDevicePosition = (id, locationStr) => {
    const { floor, room } = parseLocation(locationStr);
    let basePos = { x: 50, y: 50 };
 
    if (room === 'Лестница левая')  basePos = STAIRCASE_BY_FLOOR[floor]?.left  || { x: 8,  y: 50 };
    else if (room === 'Лестница правая') basePos = STAIRCASE_BY_FLOOR[floor]?.right || { x: 92, y: 50 };
    else if (ROOM_COORDINATES[room]) basePos = ROOM_COORDINATES[room];
    else {
      const hash = String(id).split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
      basePos = { x: 15 + (hash % 65), y: 20 + ((hash * 7) % 60) };
    }
 
    // Создаем уникальный ключ комнаты для текущего этажа
    const roomKey = `${floor}-${room}`;
    
    // Получаем порядковый номер устройства в этой комнате
    const currentOccupantIndex = roomOccupancyCounters[roomKey] || 0;
    
    // Инкрементируем счетчик для следующего устройства, которое попадет в эту же комнату
    roomOccupancyCounters[roomKey] = currentOccupantIndex + 1;

    // Если это первое устройство в комнате — оставляем строго по центру
    if (currentOccupantIndex === 0) {
      return basePos;
    }

    // Если устройств больше, распределяем их по кругу (шаг в радианах)
    // Радиус смещения равен 3.5% от размеров карты (оптимально для scannability)
    const displacementRadius = 3.5; 
    const angle = currentOccupantIndex * (2 * Math.PI / 6); // Расчет распределения до 6 устройств
    
    return {
      x: basePos.x + displacementRadius * Math.cos(angle),
      y: basePos.y + displacementRadius * Math.sin(angle)
    };
  };
 
  const getSmartTooltipClass = (x, y) => {
    let cls = "map-tooltip ";
    cls += y > 60 ? "tooltip-up " : "tooltip-down ";
    cls += x < 25 ? "tooltip-right " : x > 75 ? "tooltip-left " : "tooltip-center";
    return cls;
  };
 
  const fetchSensors = async () => {
    try {
      const { data } = await sensorService.getAll();
      setSensors(data);
    } catch (err) { console.error(err); }
    finally { setLoadingSensors(false); }
  };
 
  useEffect(() => {
    fetchSensors();
    loadExtinguishers();
  }, [loadExtinguishers]);
 
  useEffect(() => {
    setActiveTooltip(null);
  }, [activeFloor]);
 
  const handleToggleTooltip = (e, targetId) => {
    e.stopPropagation();
    setActiveTooltip(prev => prev === targetId ? null : targetId);
  };
 
  const handleSmokeSimulation = async (sensorId) => {
    try {
      await sensorService.changeStatus(sensorId, 'Сработка');
      setSensors(prev => prev.map(s => s.id === sensorId ? { ...s, status: 'Сработка' } : s));
      refreshAlerts();
    } catch (err) { alert('Ошибка симуляции пожара'); }
  };
 
  const handleResetAlarm = async (sensorId) => {
    try {
      await sensorService.changeStatus(sensorId, 'Активен');
      setSensors(prev => prev.map(s => s.id === sensorId ? { ...s, status: 'Активен' } : s));
      refreshAlerts();
    } catch (err) { alert('Ошибка сброса тревоги'); }
  };
 
  if (loadingSensors || loadingExt) return <Loader text="Генерация цифровых планов этажей..." />;
 
  const visibleExtinguishers = extinguishers.filter(e => parseLocation(e.location).floor === activeFloor);
  const visibleSensors = sensors.filter(s => parseLocation(s.location).floor === activeFloor);
 
  const renderBlueprintSVG = () => {
    switch (activeFloor) {
      case 'Подвал':
        return (
          <svg className="floor-blueprint" viewBox="0 0 800 600">
            <g stroke="#334155" strokeWidth="2" fill="none" opacity="0.3">
              <path d="M 0,100 L 800,100 M 0,200 L 800,200 M 0,300 L 800,300 M 0,400 L 800,400 M 0,500 L 800,500" />
              <path d="M 100,0 L 100,600 M 200,0 L 200,600 M 300,0 L 300,600 M 400,0 L 400,600 M 500,0 L 500,600 M 600,0 L 600,600 M 700,0 L 700,600" />
            </g>
            <rect x="50" y="50" width="700" height="500" rx="8" stroke="#38bdf8" strokeWidth="4" fill="#1e293b" />
            <line x1="50" y1="250" x2="750" y2="250" stroke="#38bdf8" strokeWidth="3" />
            <line x1="50" y1="350" x2="750" y2="350" stroke="#38bdf8" strokeWidth="3" />
            <line x1="350" y1="50" x2="350" y2="250" stroke="#38bdf8" strokeWidth="3" />
            <line x1="450" y1="350" x2="450" y2="550" stroke="#38bdf8" strokeWidth="3" />
            <text x="200" y="150" fill="#94a3b8" fontSize="16" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle">СКЛАД ГСМ</text>
            <text x="550" y="150" fill="#94a3b8" fontSize="16" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle">БОЙЛЕРНАЯ</text>
            <text x="400" y="305" fill="#38bdf8" fontSize="14" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle">ТЕХНИЧЕСКИЙ КОРИДОР ПОДВАЛА</text>
            <text x="250" y="460" fill="#94a3b8" fontSize="16" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle">ВЕНТКАМЕРА</text>
            <text x="600" y="460" fill="#94a3b8" fontSize="16" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle">АРХИВ ПОДВАЛА</text>
          </svg>
        );
      case '2 этаж':
        return (
          <svg className="floor-blueprint" viewBox="0 0 800 600">
            <rect x="50" y="50" width="700" height="500" rx="8" stroke="#38bdf8" strokeWidth="4" fill="#1e293b" />
            <line x1="50" y1="200" x2="750" y2="200" stroke="#38bdf8" strokeWidth="3" />
            <line x1="300" y1="200" x2="300" y2="550" stroke="#38bdf8" strokeWidth="3" />
            <line x1="550" y1="200" x2="550" y2="550" stroke="#38bdf8" strokeWidth="3" />
            <text x="150" y="120" fill="#e11d48" fontSize="16" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle">СЕРВЕРНАЯ ЦУД</text>
            <text x="500" y="120" fill="#94a3b8" fontSize="16" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle">АДМИНИСТРАТИВНЫЙ OPEN-SPACE</text>
            <text x="175" y="380" fill="#94a3b8" fontSize="15" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle">КАБИНЕТ ДИРЕКТОРА</text>
            <text x="425" y="380" fill="#38bdf8" fontSize="14" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle">ЦЕНТРАЛЬНЫЙ ХОЛЛ</text>
            <text x="650" y="380" fill="#94a3b8" fontSize="15" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle">БУХГАЛТЕРИЯ</text>
          </svg>
        );
      case '3 этаж':
        return (
          <svg className="floor-blueprint" viewBox="0 0 800 600">
            <rect x="50" y="50" width="700" height="500" rx="8" stroke="#38bdf8" strokeWidth="4" fill="#1e293b" />
            <line x1="50" y1="250" x2="750" y2="250" stroke="#38bdf8" strokeWidth="3" />
            <line x1="50" y1="350" x2="750" y2="350" stroke="#38bdf8" strokeWidth="3" />
            <line x1="400" y1="50" x2="400" y2="250" stroke="#38bdf8" strokeWidth="3" />
            <line x1="400" y1="350" x2="400" y2="550" stroke="#38bdf8" strokeWidth="3" />
            <text x="225" y="150" fill="#94a3b8" fontSize="16" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle">ЛАБОРАТОРИЯ №1</text>
            <text x="575" y="150" fill="#94a3b8" fontSize="16" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle">ЛАБОРАТОРИЯ №2</text>
            <text x="400" y="305" fill="#38bdf8" fontSize="14" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle">КОРИДОР 3 ЭТАЖА</text>
            <text x="225" y="460" fill="#94a3b8" fontSize="16" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle">УЧЕБНЫЙ КЛАСС</text>
            <text x="575" y="460" fill="#94a3b8" fontSize="16" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle">КОНФЕРЕНЦ-ЗАЛ</text>
          </svg>
        );
      case '1 этаж':
      default:
        return (
          <svg className="floor-blueprint" viewBox="0 0 800 600">
            <path
              className={`evacuation-path ${fireAlert ? 'active' : ''}`}
              d="M 150 150 L 400 150 L 400 500"
              stroke="#22c55e" strokeWidth="6" fill="none"
            />
            <text x="400" y="530" className={`exit-sign ${fireAlert ? 'active' : ''}`} fontSize="24" textAnchor="middle">ВЫХОД / EXIT ➔</text>
            <rect x="50" y="50" width="700" height="500" rx="8" stroke="#38bdf8" strokeWidth="4" fill="#1e293b" />
            <line x1="50" y1="300" x2="750" y2="300" stroke="#38bdf8" strokeWidth="3" />
            <line x1="50" y1="400" x2="750" y2="400" stroke="#38bdf8" strokeWidth="3" />
            <line x1="350" y1="50" x2="350" y2="300" stroke="#38bdf8" strokeWidth="3" />
            <line x1="300" y1="400" x2="300" y2="550" stroke="#38bdf8" strokeWidth="3" />
            <line x1="500" y1="400" x2="500" y2="550" stroke="#38bdf8" strokeWidth="3" />
            <text x="200" y="175" fill="#94a3b8" fontSize="18" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle">СБОРНЫЙ ЦЕХ №1</text>
            <text x="400" y="355" fill="#38bdf8" fontSize="14" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle">ОСНОВНОЙ КОРИДОР</text>
            <text x="175" y="485" fill="#94a3b8" fontSize="15" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle">ПОСТ ОХРАНЫ</text>
            <text x="400" y="515" fill="#10b981" fontSize="16" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle">ГЛАВНЫЙ ВХОД</text>
            <text x="625" y="485" fill="#94a3b8" fontSize="15" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle">ДИСПЕТЧЕРСКАЯ ПБ</text>
          </svg>
        );
    }
  };
 
  return (
    <div className="map-page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
        <div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>Интерактивный командный пульт</h2>
          <p style={{ margin: '4px 0 0 0', color: '#64748b' }}>Поэтапный контроль пожарного оборудования объекта в реальном времени</p>
        </div>
        <div className="floor-selector">
          {FLOORS.map(floor => (
            <button key={floor} className={`btn-floor ${activeFloor === floor ? 'active' : ''}`} onClick={() => setActiveFloor(floor)}>
              {floor}
            </button>
          ))}
        </div>
      </div>
 
      <div className="map-container" onClick={() => setActiveTooltip(null)}>
 
        {renderBlueprintSVG()}
 
        {/* ── ОГНЕТУШИТЕЛИ ── */}
        {visibleExtinguishers.map(ext => {
          const pos = getDevicePosition(ext.id, ext.location);
          const isTooltipActive = activeTooltip === `ext-${ext.id}`;
 
          return (
            <div
              key={`ext-${ext.id}`}
              className={`map-pin pin-extinguisher ${isTooltipActive ? 'active' : ''}`}
              style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
              onClick={(e) => handleToggleTooltip(e, `ext-${ext.id}`)}
            >
              🧯
              <div
                className={`${getSmartTooltipClass(pos.x, pos.y)} ${isTooltipActive ? 'active' : ''}`}
                onClick={(e) => e.stopPropagation()}
              >
                <button className="tooltip-close" onClick={(e) => { e.stopPropagation(); setActiveTooltip(null); }}>×</button>
                <h4 className="tooltip-title">{ext.name}</h4>
                <div className="tooltip-info"><strong>Категория:</strong> <span>Огнетушитель</span></div>
                <div className="tooltip-info"><strong>Тип:</strong> <span>{ext.type}</span></div>
                <div className="tooltip-info"><strong>Место:</strong> <span>{ext.location}</span></div>
                <div className="tooltip-info">
                  <strong>ТО до:</strong>
                  <span style={{ color: new Date(ext.nextCheckDate) < new Date() ? '#ef4444' : '#10b981', fontWeight: 'bold' }}>
                    {new Date(ext.nextCheckDate).toLocaleDateString('ru-RU')}
                  </span>
                </div>
                {role === 'Администратор' && (
                  <button className="btn-action btn-edit" onClick={() => navigate(`/edit/extinguisher/${ext.id}`)}>
                    ✏️ Редактировать
                  </button>
                )}
              </div>
            </div>
          );
        })}
 
        {/* ── ДАТЧИКИ ── */}
        {visibleSensors.map(sensor => {
          const pos = getDevicePosition(sensor.id, sensor.location);
          const isTooltipActive = activeTooltip === `sens-${sensor.id}`;
 
          return (
            <div
              key={`sens-${sensor.id}`}
              className={`map-pin pin-sensor ${sensor.status} ${isTooltipActive ? 'active' : ''}`}
              style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
              onClick={(e) => handleToggleTooltip(e, `sens-${sensor.id}`)}
            >
              <div className="sensor-coverage-radius"></div>
              {sensor.type === 'Дымовой' ? '💨' : '🚨'}
              <div
                className={`${getSmartTooltipClass(pos.x, pos.y)} ${isTooltipActive ? 'active' : ''}`}
                onClick={(e) => e.stopPropagation()}
              >
                <button className="tooltip-close" onClick={(e) => { e.stopPropagation(); setActiveTooltip(null); }}>×</button>
                <h4 className="tooltip-title" style={{ color: sensor.status === 'Сработка' ? '#ef4444' : '#1e293b' }}>
                  {sensor.name}
                </h4>
                <div className="tooltip-info"><strong>Категория:</strong> <span>Датчик извещателя</span></div>
                <div className="tooltip-info"><strong>Телеметрия:</strong> <span style={{ fontWeight: 'bold' }}>{sensor.status.toUpperCase()}</span></div>
                <div className="tooltip-info"><strong>Тип:</strong> <span>{sensor.type}</span></div>
                <div className="tooltip-info"><strong>Помещение:</strong> <span>{sensor.location}</span></div>
 
                {role === 'Администратор' && (
                  <>
                    <button className="btn-action btn-edit" onClick={() => navigate(`/edit/sensor/${sensor.id}`)}>
                      ✏️ Настроить
                    </button>
                    {sensor.status === 'Сработка' ? (
                      <button className="btn-action btn-reset" onClick={() => handleResetAlarm(sensor.id)}>
                        ✅ Отключить тревогу
                      </button>
                    ) : (
                      <button className="btn-action btn-smoke" onClick={() => handleSmokeSimulation(sensor.id)}>
                        🔥 Тест задымления
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          );
        })}
 
        {visibleExtinguishers.length === 0 && visibleSensors.length === 0 && (
          <div className="empty-floor-banner">
            <span style={{ fontSize: '1.5rem' }}>🪹</span> На этом этаже оборудование пока не зарегистрировано
          </div>
        )}
      </div>
    </div>
  );
};
 
export default MapPage;