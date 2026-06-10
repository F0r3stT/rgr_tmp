// src/pages/Select.js
import React, { useContext, useEffect, useState } from 'react'; // Добавили useState
import { ExtinguisherContext } from '../store/extinguisherSlice';
import { Link } from 'react-router-dom';
import Loader from "../components/Loader";
import ErrorMessage from "../components/ErrorMessage";
import './Select.css';

const SelectionPage = () => {
  const { items, loading, err: error, loadAll } = useContext(ExtinguisherContext);
  
  // 1. Стейт для поиска
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadAll();
  }, [loadAll]);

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

  const renderBadge = (status) => {
    if (status === 'overdue') return <span className="card-badge overdue">ПРОСРОЧЕНО</span>;
    if (status === 'warning') return <span className="card-badge warning">СКОРО</span>;
    return <span className="card-badge ok">В НОРМЕ</span>;
  };

  if (loading) return <Loader text="Загрузка реестра..." />;
  if (error) return <ErrorMessage message={error} onRetry={() => loadAll()} />;

  // 2. Фильтрация огнетушителей (ищем по имени или по локации)
  const filteredItems = items ? items.filter(item => 
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    item.location.toLowerCase().includes(searchTerm.toLowerCase())
  ) : [];

  return (
    <div className="selection-page">
      <div className="selection-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2>Реестр огнетушителей</h2>
          <p>Нажмите на карточку для просмотра подробной информации и управления</p>
        </div>

        {/* 3. Инпут для ввода запроса */}
        <input 
          type="text" 
          placeholder="Поиск по названию или месту..." 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{ padding: '10px 15px', borderRadius: '8px', border: '1px solid #cbd5e1', width: '100%', maxWidth: '300px', fontSize: '0.95rem' }}
        />
      </div>

      <div className="cards-grid">
        {/* 4. Выводим отфильтрованные данные (filteredItems) */}
        {filteredItems.map(item => (
          <div className="extinguisher-card" key={item.id}>
            <div className="card-top">
              {renderBadge(getStatus(item.nextCheckDate))}
              <span className="card-date">
                {item.nextCheckDate ? new Date(item.nextCheckDate).toLocaleDateString('ru-RU') : 'Нет даты'}
              </span>
            </div>
            
            <h3 className="card-title">{item.name}</h3>
            
            <div className="card-info">
              <p><strong>Место:</strong> {item.location}</p>
              <p><strong>Тип:</strong> {item.type}</p>
            </div>

            <div className="card-action">
              <Link to={`/detail/extinguisher/${item.id}`} className="card-btn" style={{ color: '#2563eb' }}>
                Открыть карточку ➜
              </Link>
            </div>
          </div>
        ))}
      </div>
      
      {filteredItems.length === 0 && (
        <div className="no-data">Оборудование не найдено</div>
      )}
    </div>
  );
};

export default SelectionPage;