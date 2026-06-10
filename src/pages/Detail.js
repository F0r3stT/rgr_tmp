// src/pages/Detail.js
import React, { useEffect, useState, useContext } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ExtinguisherContext } from '../store/extinguisherSlice';
  import { sensorService } from '../services/api';
import Loader from "../components/Loader";
import ErrorMessage from "../components/ErrorMessage";
import './Detail.css';

const DetailPage = () => {
  const { category, id } = useParams();
  const navigate = useNavigate();
  const role = localStorage.getItem('role') || 'Пользователь';

  const { current: currentExtinguisher, loading: extLoading, err: extErr, loadOne: loadExtinguisher, clearCurrent } = useContext(ExtinguisherContext);

  const [sensor, setSensor] = useState(null);
  const [sensLoading, setSensLoading] = useState(false);
  const [sensErr, setSensErr] = useState('');

  useEffect(() => {
    if (category === 'extinguisher') {
      loadExtinguisher(id);
    } else if (category === 'sensor') {
      setSensLoading(true);
      setSensErr('');
      sensorService.getOne(id)
        .then(res => setSensor(res.data))
        .catch(err => setSensErr(err.response?.data?.error || 'Датчик не найден'))
        .finally(() => setSensLoading(false));
    }

    return () => {
      if (category === 'extinguisher') clearCurrent();
    };
  }, [category, id, loadExtinguisher, clearCurrent]);

  const loading = category === 'extinguisher' ? extLoading : sensLoading;
  const error = category === 'extinguisher' ? extErr : sensErr;

  if (loading) return <Loader text="Загрузка карточки оборудования..." />;
  if (error) return <ErrorMessage message={error} onRetry={() => window.location.reload()} />;

  // Форматирование даты
  const formatDate = (dateString) => dateString ? new Date(dateString).toLocaleDateString('ru-RU') : 'Нет данных';

  // Функция проверки на просрочку
  const isOverdue = (dateString) => {
    if (!dateString) return true;
    const today = new Date();
    today.setHours(0,0,0,0);
    return new Date(dateString) < today;
  };

  // ─── 1. ОТОБРАЖЕНИЕ КАРТОЧКИ ОГНЕТУШИТЕЛЯ ───
  if (category === 'extinguisher' && currentExtinguisher) {
    return (
      <div className="detail-page">
        <div className="detail-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2 className="detail-title">{currentExtinguisher.name}</h2>
            <span style={{ color: '#64748b', fontSize: '0.85rem', fontWeight: 'bold' }}>🧯 КАТЕГОРИЯ: ОГНЕТУШИТЕЛЬ</span>
          </div>
          
          <div className="detail-actions" style={{ display: 'flex', gap: '10px' }}>
            {role !== 'Пользователь' && (
              <>
                <Link to={`/edit/${category}/${id}`} className="btn btn-primary" style={{ background: '#f59e0b', color: 'white' }}>
                  ✏️ Изменить
                </Link>
                <Link to={`/delete/${category}/${id}`} className="btn btn-primary" style={{ background: '#ef4444', color: 'white' }}>
                  🗑️ Удалить
                </Link>
              </>
            )}
            <button onClick={() => navigate('/detail')} className="btn btn-secondary">← В реестр</button>
          </div>
        </div>

        <div className="detail-card" style={{ background: 'white', padding: '2rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', marginTop: '1.5rem' }}>
          <div className="detail-row" style={{ marginBottom: '1rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.5rem' }}>
            <span style={{ fontWeight: '600', width: '220px', display: 'inline-block', color: '#475569' }}>Тип огнетушителя:</span>
            <span>{currentExtinguisher.type}</span>
          </div>
          <div className="detail-row" style={{ marginBottom: '1rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.5rem' }}>
            <span style={{ fontWeight: '600', width: '220px', display: 'inline-block', color: '#475569' }}>Местоположение:</span>
            <span>{currentExtinguisher.location}</span>
          </div>
          <div className="detail-row" style={{ marginBottom: '1rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.5rem' }}>
            <span style={{ fontWeight: '600', width: '220px', display: 'inline-block', color: '#475569' }}>Ответственное лицо (ФИО):</span>
            <span>{currentExtinguisher.responsible}</span>
          </div>
          <div className="detail-row" style={{ marginBottom: '1rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.5rem' }}>
            <span style={{ fontWeight: '600', width: '220px', display: 'inline-block', color: '#475569' }}>Последняя проверка регламента:</span>
            <span>{formatDate(currentExtinguisher.lastCheckDate)}</span>
          </div>
          <div className="detail-row" style={{ marginBottom: '1rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.5rem' }}>
            <span style={{ fontWeight: '600', width: '220px', display: 'inline-block', color: '#475569' }}>Следующий перезаряд / ТО:</span>
            {/* АВТОМАТИЧЕСКАЯ ПОДСВЕТКА ДЛЯ ОГНЕТУШИТЕЛЯ */}
            <span style={{ fontWeight: '700', color: isOverdue(currentExtinguisher.nextCheckDate) ? '#dc2626' : '#16a34a' }}>
              {formatDate(currentExtinguisher.nextCheckDate)} {isOverdue(currentExtinguisher.nextCheckDate) && '(ПРОСРОЧЕНО)'}
            </span>
          </div>
          <div className="detail-row description" style={{ marginTop: '1.5rem' }}>
            <span style={{ fontWeight: '600', display: 'block', marginBottom: '0.5rem', color: '#475569' }}>Техническое описание:</span>
            <p style={{ background: '#f8fafc', padding: '1rem', borderRadius: '8px', color: '#475569', margin: 0 }}>
              {currentExtinguisher.description}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ─── 2. ОТОБРАЖЕНИЕ КАРТОЧКИ ДАТЧИКА ───
  if (category === 'sensor' && sensor) {
    const statusColors = {
      'Активен': { bg: '#e6f4ea', text: '#137333', label: 'СИСТЕМА В НОРМЕ' },
      'Отключен': { bg: '#f1f3f4', text: '#3c4043', label: 'ОТКЛЮЧЕН СЕРВЕРОМ' },
      'Ошибка связи': { bg: '#fef7e0', text: '#b06000', label: 'НЕТ СВЯЗИ С ПРИБОРОМ' },
      'Сработка': { bg: '#fce8e6', text: '#c5221f', label: '⚠️ СРАБОТКА / ПОЖАРНАЯ ТРЕВОГА' }
    };
    const currentStatus = statusColors[sensor.status] || { bg: '#eee', text: '#333', label: sensor.status };

    return (
      <div className="detail-page">
        <div className="detail-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2 className="detail-title">{sensor.name}</h2>
            <span style={{ color: '#e11d48', fontSize: '0.85rem', fontWeight: 'bold' }}>🚨 КАТЕГОРИЯ: ДАТЧИК ПОЖАРНОЙ БЕЗОПАСНОСТИ</span>
          </div>
          
          <div className="detail-actions" style={{ display: 'flex', gap: '10px' }}>
            {role !== 'Пользователь' && (
              <>
                <Link to={`/edit/${category}/${id}`} className="btn btn-primary" style={{ background: '#f59e0b', color: 'white' }}>
                  Изменить
                </Link>
                <Link to={`/delete/${category}/${id}`} className="btn btn-primary" style={{ background: '#ef4444', color: 'white' }}>
                  Удалить
                </Link>
              </>
            )}
            <button onClick={() => navigate('/sensors')} className="btn btn-secondary">← В пульт мониторинга</button>
          </div>
        </div>

        <div className="detail-card" style={{ background: 'white', padding: '2rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', marginTop: '1.5rem' }}>
          <div className="detail-row" style={{ marginBottom: '1.25rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.75rem', display: 'flex', alignItems: 'center' }}>
            <span style={{ fontWeight: '600', width: '220px', display: 'inline-block', color: '#475569' }}>Телеметрия / Статус:</span>
            <span style={{ backgroundColor: currentStatus.bg, color: currentStatus.text, padding: '6px 14px', borderRadius: '6px', fontWeight: '800', fontSize: '0.8rem', letterSpacing: '0.5px' }}>
              {currentStatus.label}
            </span>
          </div>
          <div className="detail-row" style={{ marginBottom: '1rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.5rem' }}>
            <span style={{ fontWeight: '600', width: '220px', display: 'inline-block', color: '#475569' }}>Тип извещателя:</span>
            <span>{sensor.type}</span>
          </div>
          <div className="detail-row" style={{ marginBottom: '1rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.5rem' }}>
            <span style={{ fontWeight: '600', width: '220px', display: 'inline-block', color: '#475569' }}>Зона / Местоположение:</span>
            <span>{sensor.location}</span>
          </div>
          <div className="detail-row" style={{ marginBottom: '1rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.5rem' }}>
            <span style={{ fontWeight: '600', width: '220px', display: 'inline-block', color: '#475569' }}>Установил (ФИО):</span>
            <span style={{ color: '#475569', fontStyle: 'italic' }}>Организация «СпецПожАвтоматика»</span>
          </div>
          <div className="detail-row" style={{ marginBottom: '1rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.5rem' }}>
            <span style={{ fontWeight: '600', width: '220px', display: 'inline-block', color: '#475569' }}>Дата монтажа системы:</span>
            <span>{formatDate(sensor.installationDate)}</span>
          </div>
          <div className="detail-row" style={{ marginBottom: '1rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.5rem' }}>
            <span style={{ fontWeight: '600', width: '220px', display: 'inline-block', color: '#475569' }}>Последнее тех. обслуживание:</span>
            <span>{formatDate(sensor.lastMaintenanceDate)}</span>
          </div>
          <div className="detail-row" style={{ marginBottom: '1rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.5rem' }}>
            <span style={{ fontWeight: '600', width: '220px', display: 'inline-block', color: '#475569' }}>Следующее плановое ТО:</span>
            <span style={{ fontWeight: '700', color: isOverdue(sensor.nextMaintenanceDate) ? '#dc2626' : '#16a34a' }}>
              {formatDate(sensor.nextMaintenanceDate)} {isOverdue(sensor.nextMaintenanceDate) && '(ТРЕБУЕТ ТО)'}
            </span>
          </div>
        </div>
      </div>
    );
  }

  // Если ничего не загрузилось
  return <div className="not-found">Оборудование не найдено в единой базе систем безопасности</div>;
};

export default DetailPage;