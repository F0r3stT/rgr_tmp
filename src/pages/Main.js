import React, { useEffect, useContext, useState } from 'react';
import { ExtinguisherContext } from "../store/slices/extinguisherSlice";
import { useNavigate } from 'react-router-dom';
import Loader from "../components/Loader"; 
import ErrorMessage from "../components/ErrorMessage";
import CheckHistogram from "../components/Checkhistogram";
import './Main.css';

const MainPage = () => {
  const navigate = useNavigate();
  const [showMinLoader, setShowMinLoader] = useState(true);
  const { 
    items, 
    loading, 
    err, 
    loadAll } = useContext(ExtinguisherContext);

  useEffect(() => {
  loadAll();
  
  const timer = setTimeout(() => setShowMinLoader(false), 1000);
  
  //очищение таймер при уходе со страницы
  return () => clearTimeout(timer); 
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

  const stats = {
    total: items.length,
    overdue: items.filter(i => getStatus(i.nextCheckDate) === 'overdue').length,
    warning: items.filter(i => getStatus(i.nextCheckDate) === 'warning').length,
    ok: items.filter(i => getStatus(i.nextCheckDate) === 'ok').length,
  };

  const renderBadge = (status) => {
    if (status === 'overdue') return <span className="badge" style={{background: '#e74c3c', color: 'white', padding: '4px 8px', borderRadius: '4px'}}>ПРОСРОЧЕНО</span>;
    if (status === 'warning') return <span className="badge" style={{background: '#f1c40f', color: 'black', padding: '4px 8px', borderRadius: '4px'}}>СКОРО</span>;
    return <span className="badge" style={{background: '#2ecc71', color: 'white', padding: '4px 8px', borderRadius: '4px'}}>В НОРМЕ</span>;
  };

  if ((loading && items.length === 0) || showMinLoader) {
  return <Loader text="Загрузка данных..." />;
}
  if (err) return <ErrorMessage message={err} onRetry={loadAll} />;

  return (
    <div className="main-page">
      <h2 className="page-header" style={{color: '#666',fontSize: '1.5rem', marginBottom: '0.5rem'}}>Главная страница</h2>

      {/* Статистика */}
      <div className="panel" style={{background: 'white', padding: '1rem', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)', marginBottom: '2rem'}}>
        <h3 style={{marginBottom: '0.75rem', borderBottom: '1px solid #eee', paddingBottom: '0.5rem', fontSize: '1.1rem'}}>Статистика проверок</h3>
        <div style={{display: 'flex', gap: '1rem'}}>
          <div style={{flex: 1, padding: '0.5rem', background: '#1b5e20', color: 'white', borderRadius: '6px', textAlign: 'center'}}>
            <div style={{fontSize: '1.5rem', fontWeight: 'bold'}}>{stats.total}</div>
            <div style={{fontSize: '0.9rem'}}>Всего</div>
          </div>
          <div style={{flex: 1, padding: '0.5rem', background: '#e74c3c', color: 'white', borderRadius: '6px', textAlign: 'center'}}>
            <div style={{fontSize: '1.5rem', fontWeight: 'bold'}}>{stats.overdue}</div>
            <div style={{fontSize: '0.9rem'}}>Просрочено</div>
          </div>
          <div style={{flex: 1, padding: '0.5rem', background: '#f1c40f', color: 'black', borderRadius: '6px', textAlign: 'center'}}>
            <div style={{fontSize: '1.5rem', fontWeight: 'bold'}}>{stats.warning}</div>
            <div style={{fontSize: '0.9rem'}}>Скоро проверка</div>
          </div>
          <div style={{flex: 1, padding: '0.5rem', background: '#2ecc71', color: 'white', borderRadius: '6px', textAlign: 'center'}}>
            <div style={{fontSize: '1.5rem', fontWeight: 'bold'}}>{stats.ok}</div>
            <div style={{fontSize: '0.9rem'}}>В норме</div>
          </div>
        </div>
      </div>

      {/* Гистограмма */}
      <CheckHistogram items={items} />

      {/* Таблица */}
      <div className="panel" style={{background: 'white', padding: '1.5rem', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)'}}>
        <h3 style={{marginBottom: '1rem', borderBottom: '1px solid #eee', paddingBottom: '0.5rem'}}>Список огнетушителей</h3>
        <table style={{width: '100%', borderCollapse: 'collapse', textAlign: 'left'}}>
          <thead>
            <tr style={{background: '#f8fafc'}}>
              <th style={{padding: '0.75rem', borderBottom: '2px solid #e2e8f0'}}>Название</th>
              <th style={{padding: '0.75rem', borderBottom: '2px solid #e2e8f0'}}>След. проверка</th>
              <th style={{padding: '0.75rem', borderBottom: '2px solid #e2e8f0'}}>Местоположение</th>
              <th style={{padding: '0.75rem', borderBottom: '2px solid #e2e8f0'}}>Статус</th>
            </tr>
          </thead>
          <tbody>
            {items && items.length > 0 ? (
              items.map(item => (
                <tr 
                  key={item.id} 
                  className="table-row-clickable" 
                  onClick={() => navigate(`/detail/${item.id}`)}
                >
                  <td style={{padding: '1rem', color: '#1b5e20', fontWeight: '500'}}>{item.name}</td>
                  <td style={{padding: '1rem'}}>{item.nextCheckDate ? new Date(item.nextCheckDate).toLocaleDateString('ru-RU') : 'Нет данных'}</td> 
                  <td style={{padding: '1rem'}}>{item.location}</td>
                  <td style={{padding: '1rem'}}>{renderBadge(getStatus(item.nextCheckDate))}</td> 
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="4" style={{padding: '1rem', textAlign: 'center'}}>Нет данных</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default MainPage;