// src/pages/Main.js
import React, { useEffect, useContext, useState } from 'react';
import { ExtinguisherContext } from '../store/extinguisherSlice';
import { sensorService } from '../services/api'; // Импортируем API датчиков
import { useNavigate } from 'react-router-dom';
import Loader from "../components/Loader"; 
import ErrorMessage from "../components/ErrorMessage";
import CheckHistogram from "../components/Checkhistogram";
import './Main.css';

const MainPage = () => {
  const navigate = useNavigate();
  const [showMinLoader, setShowMinLoader] = useState(true);
  const [sensors, setSensors] = useState([]); // Стейт для хранения датчиков
  
  const { 
    items: extinguishers, 
    loading: extLoading, 
    err: extErr, 
    loadAll 
  } = useContext(ExtinguisherContext);

  useEffect(() => {
    // 1. Загружаем огнетушители из контекста
    loadAll();
    
    // 2. Параллельно загружаем датчики через API
    sensorService.getAll()
      .then(res => setSensors(res.data))
      .catch(err => console.error("Ошибка загрузки датчиков:", err));
    
    const timer = setTimeout(() => setShowMinLoader(false), 1000);
    return () => clearTimeout(timer); 
  }, [loadAll]);

  // Функция расчета статуса по дате (в норме, скоро, просрочено)
  const getStatus = (nextCheckDate) => {
    if (!nextCheckDate) return 'overdue';
    const today = new Date();
    today.setHours(0,0,0,0);
    const checkDate = new Date(nextCheckDate);
    checkDate.setHours(0,0,0,0);
    
    const days = Math.round((checkDate - today) / (1000 * 60 * 60 * 24));
    if (days < 0) return 'overdue';
    if (days <= 30) return 'warning';
    return 'ok';
  };

  // --- МАГИЯ ОБЪЕДИНЕНИЯ ДАННЫХ ---
  // Сводим огнетушители и датчики в один формат, чтобы скормить их гистограмме и таблице
  const combinedItems = [
    ...extinguishers.map(item => ({
      ...item,
      displayName: item.name,
      deviceCategory: '🧯 Огнетушитель',
      lastCheckDate: item.lastCheckDate, // У огнетушителей это проверка
      nextCheckDate: item.nextCheckDate,
      link: `/detail/extinguisher/${item.id}` // Ссылка на карточку огнетушителя
    })),
    ...sensors.map(item => ({
      ...item,
      displayName: item.name,
      deviceCategory: '🚨 Датчик ПБ',
      // Для гистограммы говорим, что дата ТО датчика - это аналог проверки
      lastCheckDate: item.lastMaintenanceDate || item.installationDate, 
      nextCheckDate: item.nextMaintenanceDate,
link: `/detail/sensor/${item.id}`
    }))
  ];

  // Сортируем общий список по дате (сначала те, у которых скоро ТО или просрочено)
  combinedItems.sort((a, b) => new Date(a.nextCheckDate) - new Date(b.nextCheckDate));

  // Считаем общую статистику
  const stats = {
    total: combinedItems.length,
    overdue: combinedItems.filter(i => getStatus(i.nextCheckDate) === 'overdue').length,
    warning: combinedItems.filter(i => getStatus(i.nextCheckDate) === 'warning').length,
    ok: combinedItems.filter(i => getStatus(i.nextCheckDate) === 'ok').length,
  };

  // Красивые бейджи для таблицы
  const renderBadge = (status) => {
    if (status === 'overdue') return <span className="badge" style={{background: '#e74c3c', color: 'white', padding: '4px 8px', borderRadius: '4px', fontWeight: 'bold', fontSize: '0.8rem'}}>ПРОСРОЧЕНО</span>;
    if (status === 'warning') return <span className="badge" style={{background: '#f1c40f', color: 'black', padding: '4px 8px', borderRadius: '4px', fontWeight: 'bold', fontSize: '0.8rem'}}>СКОРО ТО</span>;
    return <span className="badge" style={{background: '#2ecc71', color: 'white', padding: '4px 8px', borderRadius: '4px', fontWeight: 'bold', fontSize: '0.8rem'}}>В НОРМЕ</span>;
  };

  if ((extLoading && extinguishers.length === 0) || showMinLoader) {
    return <Loader text="Синхронизация телеметрии объектов..." />;
  }
  if (extErr) return <ErrorMessage message={extErr} onRetry={loadAll} />;

  return (
    <div className="main-page">
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem'}}>
        <h2 className="page-header" style={{color: '#0f172a', fontSize: '1.8rem', margin: 0}}>Сводка системы безопасности</h2>
      </div>

      {/* Верхние панели статистики */}
      <div className="panel" style={{background: 'white', padding: '1.5rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.02)', marginBottom: '2rem', border: '1px solid #e2e8f0'}}>
        <h3 style={{marginBottom: '1rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.75rem', fontSize: '1.1rem', color: '#334155'}}>Общий статус оборудования</h3>
        <div style={{display: 'flex', gap: '1rem', flexWrap: 'wrap'}}>
          <div style={{flex: '1 1 200px', padding: '1rem', background: '#f8fafc', border: '1px solid #e2e8f0', color: '#0f172a', borderRadius: '8px', textAlign: 'center'}}>
            <div style={{fontSize: '2rem', fontWeight: '800'}}>{stats.total}</div>
            <div style={{fontSize: '0.9rem', color: '#64748b', fontWeight: '500', textTransform: 'uppercase'}}>Всего устройств</div>
          </div>
          <div style={{flex: '1 1 200px', padding: '1rem', background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', borderRadius: '8px', textAlign: 'center'}}>
            <div style={{fontSize: '2rem', fontWeight: '800'}}>{stats.overdue}</div>
            <div style={{fontSize: '0.9rem', fontWeight: '600', textTransform: 'uppercase'}}>Требуют ТО</div>
          </div>
          <div style={{flex: '1 1 200px', padding: '1rem', background: '#fefce8', border: '1px solid #fef08a', color: '#a16207', borderRadius: '8px', textAlign: 'center'}}>
            <div style={{fontSize: '2rem', fontWeight: '800'}}>{stats.warning}</div>
            <div style={{fontSize: '0.9rem', fontWeight: '600', textTransform: 'uppercase'}}>Скоро проверка</div>
          </div>
          <div style={{flex: '1 1 200px', padding: '1rem', background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#15803d', borderRadius: '8px', textAlign: 'center'}}>
            <div style={{fontSize: '2rem', fontWeight: '800'}}>{stats.ok}</div>
            <div style={{fontSize: '0.9rem', fontWeight: '600', textTransform: 'uppercase'}}>В норме</div>
          </div>
        </div>
      </div>

      {/* Гистограмма (ТЕПЕРЬ ПОЛУЧАЕТ ОБЪЕДИНЕННЫЙ МАССИВ С ОБЕИМИ СУЩНОСТЯМИ) */}
      <CheckHistogram items={combinedItems} />

      {/* Объединенная таблица */}
      <div className="panel" style={{background: 'white', padding: '1.5rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.02)', border: '1px solid #e2e8f0'}}>
        <h3 style={{marginBottom: '1rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.75rem', color: '#334155'}}>График обслуживания (Огнетушители и Датчики)</h3>
        
        <div style={{overflowX: 'auto'}}>
          <table style={{width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '800px'}}>
            <thead>
              <tr style={{background: '#f8fafc'}}>
                <th style={{padding: '1rem', borderBottom: '2px solid #e2e8f0', color: '#64748b', fontWeight: '600'}}>Название</th>
                <th style={{padding: '1rem', borderBottom: '2px solid #e2e8f0', color: '#64748b', fontWeight: '600'}}>Категория</th>
                <th style={{padding: '1rem', borderBottom: '2px solid #e2e8f0', color: '#64748b', fontWeight: '600'}}>След. проверка / ТО</th>
                <th style={{padding: '1rem', borderBottom: '2px solid #e2e8f0', color: '#64748b', fontWeight: '600'}}>Местоположение</th>
                <th style={{padding: '1rem', borderBottom: '2px solid #e2e8f0', color: '#64748b', fontWeight: '600'}}>Статус по графику</th>
              </tr>
            </thead>
            <tbody>
              {combinedItems.length > 0 ? (
                combinedItems.map((item, idx) => (
                  <tr 
                    key={`${item.id}-${idx}`} 
                    className="table-row-clickable" 
                    onClick={() => navigate(item.link)}
                    style={{borderBottom: '1px solid #f1f5f9', cursor: 'pointer', transition: 'background 0.2s'}}
                    onMouseEnter={(e) => e.currentTarget.style.background = '#f8fafc'}
                    onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                  >
                    <td style={{padding: '1rem', color: '#0f172a', fontWeight: '600'}}>{item.displayName}</td>
                    <td style={{padding: '1rem', color: '#64748b'}}>{item.deviceCategory}</td>
                    <td style={{padding: '1rem', fontWeight: '500'}}>
                      {item.nextCheckDate ? new Date(item.nextCheckDate).toLocaleDateString('ru-RU') : 'Нет данных'}
                    </td> 
                    <td style={{padding: '1rem', color: '#475569'}}>{item.location}</td>
                    <td style={{padding: '1rem'}}>{renderBadge(getStatus(item.nextCheckDate))}</td> 
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" style={{padding: '2rem', textAlign: 'center', color: '#64748b'}}>Оборудование не найдено</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default MainPage;