// src/pages/Sensors.js
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom'; 
import { sensorService } from '../services/api'; 
import Loader from '../components/Loader'; 
import ErrorMessage from '../components/ErrorMessage'; 
import './Sensors.css'; 

const SensorsPage = () => {
  const [sensors, setSensors] = useState([]); 
  const [loading, setLoading] = useState(true); 
  const [error, setError] = useState(''); 
  
  // 1. СТЕЙТ ПОИСКА: здесь хранится текст, который ты вводишь
  const [searchTerm, setSearchTerm] = useState('');

  const isOverdue = (dateString) => {
    if (!dateString) return true;
    const today = new Date();
    today.setHours(0,0,0,0);
    return new Date(dateString) < today;
  };
  
  const role = localStorage.getItem('role') || 'Пользователь'; 

  const fetchSensors = async () => {
    setLoading(true); 
    setError(''); 
    try {
      const { data } = await sensorService.getAll(); 
      setSensors(data); 
    } catch (err) {
      setError('Не удалось загрузить данные телеметрии датчиков'); 
    } finally {
      setLoading(false); 
    }
  };

  useEffect(() => {
    fetchSensors(); 
  }, []);

  const handleStatusChange = async (id, currentStatus) => {
    const nextStatus = currentStatus === 'Активен' ? 'Отключен' : 'Активен'; 
    try {
      await sensorService.changeStatus(id, nextStatus); 
      setSensors(prev => prev.map(s => s.id === id ? { ...s, status: nextStatus } : s)); 
    } catch (err) {
      alert(err.response?.data?.error || 'Ошибка при изменении состояния прибора'); 
    }
  };

  const renderStatusBadge = (status) => { 
    const config = { 
      'Активен': { bg: '#e6f4ea', text: '#137333', label: 'ОК: АКТИВЕН' }, 
      'Отключен': { bg: '#f1f3f4', text: '#3c4043', label: 'ОТКЛЮЧЕН' }, 
      'Ошибка связи': { bg: '#fef7e0', text: '#b06000', label: 'ОШИБКА СВЯЗИ' }, 
      'Сработка': { bg: '#fce8e6', text: '#c5221f', label: '🔥 ТРЕВОГА / СРАБОТКА', cls: 'blink-effect' } 
    }; 
    const current = config[status] || { bg: '#eee', text: '#333', label: status }; 

    return (
      <span className={`sensor-badge ${current.cls || ''}`} style={{ backgroundColor: current.bg, color: current.text }}>
        {current.label}
      </span>
    );
  };

  if (loading) return <Loader text="Подключение к пульту ПБ..." />; 
  if (error) return <ErrorMessage message={error} onRetry={fetchSensors} />; 

  // 2. МАГИЯ ФИЛЬТРАЦИИ: Создаем новый массив на основе стейта поиска
  // Ищем совпадения и в названии, и в локации!
  const filteredSensors = sensors.filter(sensor => 
    sensor.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    sensor.location.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="sensors-page">
      <div className="sensors-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2>Мониторинг извещателей и датчиков ПБ</h2> 
          <p>Интерактивная панель телеметрии противопожарных систем объекта</p> 
        </div>
        
        {/* 3. СТРОКА ПОИСКА: при вводе текста обновляется searchTerm */}
        <input 
          type="text" 
          placeholder="Поиск по названию или зоне..." 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{ padding: '10px 15px', borderRadius: '8px', border: '1px solid #cbd5e1', width: '100%', maxWidth: '300px', fontSize: '0.95rem' }}
        />
      </div>

      <div className="sensors-grid">
        {/* 4. ВЫВОД: Теперь мы рендерим (map) не все sensors, а отфильтрованные (filteredSensors) */}
        {filteredSensors.length > 0 ? filteredSensors.map(sensor => (
          <div className={`sensor-card ${sensor.status === 'Сработка' ? 'danger-border' : ''}`} key={sensor.id}> 
            <div className="sensor-card-top">
              <span className="sensor-type-icon">
                {sensor.type === 'Дымовой' ? '💨' : sensor.type === 'Тепловой' ? '🌡️' : '🚨'} 
              </span>
              {renderStatusBadge(sensor.status)} 
            </div>

            <h3 className="sensor-title">{sensor.name}</h3> 
            <p className="sensor-meta"><strong>Тип:</strong> {sensor.type}</p> 
            <p className="sensor-meta"><strong>Локация:</strong> {sensor.location}</p> 
            
            <div className="sensor-dates">
              <div>Монтаж: <span>{new Date(sensor.installationDate).toLocaleDateString('ru-RU')}</span></div> 
              <div>ТО: 
                <span style={{ color: isOverdue(sensor.nextMaintenanceDate) ? '#dc2626' : '#334155' }}>
                  {sensor.lastMaintenanceDate ? new Date(sensor.lastMaintenanceDate).toLocaleDateString('ru-RU') : 'Нет'}
                  {isOverdue(sensor.nextMaintenanceDate) && ' ⚠️'}
                </span>
              </div> 
            </div>

            <div className="sensor-card-actions" style={{ display: 'flex', gap: '10px', marginTop: '1.25rem' }}>
              <Link 
                to={`/detail/sensor/${sensor.id}`} 
                style={{ flex: 1, textAlign: 'center', padding: '8px', background: '#f1f5f9', color: '#2563eb', textDecoration: 'none', borderRadius: '6px', fontSize: '0.85rem', fontWeight: '600', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                Подробнее ➜
              </Link>

              {role !== 'Пользователь' && (sensor.status === 'Активен' || sensor.status === 'Отключен') && (
                <button 
                  className={`btn-toggle-sensor ${sensor.status === 'Активен' ? 'deactivate' : 'activate'}`}
                  onClick={() => handleStatusChange(sensor.id, sensor.status)}
                  style={{ flex: 1, marginTop: 0 }} 
                >
                  {sensor.status === 'Активен' ? 'Отключить' : 'Включить'}
                </button>
              )}
            </div>
          </div>
        )) : (
           <p style={{ color: '#64748b' }}>По вашему запросу ничего не найдено.</p>
        )}
      </div>
    </div>
  );
};

export default SensorsPage;