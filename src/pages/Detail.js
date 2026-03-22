import React, { useEffect, useContext } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ExtinguisherContext } from '../store/slices/extinguisherSlice';
import Loader from "../components/Loader";
import ErrorMessage from "../components/ErrorMessage";
import './DetailPage.css';

const DetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  // Достаем данные и функции из контекста
  const { current: currentItem, loading, err: error, loadOne, clearCurrent } = useContext(ExtinguisherContext);

  useEffect(() => {
  loadOne(id);
  return () => clearCurrent();
}, [id, loadOne, clearCurrent]);

  if (loading) return <Loader />;
  if (error) return <ErrorMessage message={error} onRetry={() => loadOne(id)} />;
  if (!currentItem) return <div className="not-found">Огнетушитель не найден</div>;

  const {
    name,
    type,
    lastCheckDate,
    nextCheckDate,
    location,
    responsible,
    description
  } = currentItem;

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('ru-RU');
  };

  return (
    <div className="detail-page">
      <div className="detail-header">
        <h2 className="detail-title">{name}</h2>
        <div className="detail-actions">
          <Link to={`/edit/${id}`} className="btn btn-primary">Редактировать</Link>
          <button onClick={() => navigate('/')} className="btn btn-secondary">Назад</button>
        </div>
      </div>

      <div className="detail-card">
        <div className="detail-row">
          <span className="detail-label">Тип:</span>
          <span className="detail-value">{type}</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">Местоположение:</span>
          <span className="detail-value">{location}</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">Ответственный:</span>
          <span className="detail-value">{responsible}</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">Последняя проверка:</span>
          <span className="detail-value">{formatDate(lastCheckDate)}</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">Следующая проверка:</span>
          <span className="detail-value">{formatDate(nextCheckDate)}</span>
        </div>
        <div className="detail-row description">
          <span className="detail-label">Описание:</span>
          <p className="detail-description">{description}</p>
        </div>
      </div>
    </div>
  );
};

export default DetailPage;