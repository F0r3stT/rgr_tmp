import React, { useContext, useEffect } from 'react'; // Добавили React
import { ExtinguisherContext } from '../store/slices/extinguisherSlice';
import { Link } from 'react-router-dom';
import Loader from "../components/Loader";
import ErrorMessage from "../components/ErrorMessage";
import './SelectionPage.css';

const SelectionPage = ({ action }) => {
  // Достаем данные и функцию loadAll из контекста
  const { items, loading, err: error, loadAll } = useContext(ExtinguisherContext);

  useEffect(() => {
  loadAll();
}, [loadAll]);

  const config = {
    detail: {
      title: ' Детализация огнетушителей',
      subtitle: 'Выберите огнетушитель для просмотра подробной информации',
      buttonText: ' Подробнее →',
      linkPrefix: '/detail/'
    },
    edit: {
      title: ' Редактирование огнетушителей',
      subtitle: 'Выберите огнетушитель для внесения изменений',
      buttonText: 'Изменить →',
      linkPrefix: '/edit/'
    },
    delete: {
      title: ' Удаление огнетушителей',
      subtitle: 'Выберите огнетушитель для удаления из базы',
      buttonText: ' Удалить →',
      linkPrefix: '/delete/',
      buttonColor: '#e74c3c'
    }
  };

  const currentConfig = config[action];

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

  if (loading) return <Loader />;
  if (error) return <ErrorMessage message={error} onRetry={() => loadAll()} />;

  return (
    <div className="selection-page">
      <div className="selection-header">
        <h2>{currentConfig.title}</h2>
        <p>{currentConfig.subtitle}</p>
      </div>

      <div className="cards-grid">
        {items && items.map(item => (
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
              <p className="card-desc">{item.description}</p>
            </div>

            <div className="card-action">
              <Link 
                to={`${currentConfig.linkPrefix}${item.id}`} 
                className="card-btn"
                style={{ color: currentConfig.buttonColor || '#1b5e20' }}
              >
                {currentConfig.buttonText}
              </Link>
            </div>
          </div>
        ))}
      </div>
      
      {items && items.length === 0 && (
        <div className="no-data">Огнетушители не найдены</div>
      )}
    </div>
  );
};

export default SelectionPage;