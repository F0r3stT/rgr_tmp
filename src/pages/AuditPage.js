// src/pages/Audit.js
import React, { useState, useEffect } from 'react';
import { auditService } from '../services/api';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';

const AuditPage = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Защита на стороне UI: если не админ, даже не пытаемся грузить
  const role = localStorage.getItem('role');

  useEffect(() => {
    if (role !== 'Администратор') {
      setError('Доступ запрещен. Эта страница доступна только Администраторам.');
      setLoading(false);
      return;
    }

    auditService.getAll()
      .then(res => {
        setLogs(res.data);
        setLoading(false);
      })
      .catch(err => {
        setError(err.response?.data?.error || 'Ошибка загрузки логов');
        setLoading(false);
      });
  }, [role]);

  if (loading) return <Loader text="Загрузка журнала аудита..." />;
  if (error) return <ErrorMessage message={error} />;

  return (
    <div className="panel" style={{ background: 'white', padding: '1.5rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
      <h2 style={{ marginBottom: '0.5rem', color: '#0f172a' }}>Журнал аудита системы</h2>
      <p style={{ color: '#64748b', marginBottom: '1.5rem' }}>Отслеживание изменений в базах данных (Требование нормативного контроля)</p>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ background: '#f8fafc' }}>
              <th style={{ padding: '1rem', borderBottom: '2px solid #e2e8f0', color: '#64748b' }}>Дата и время</th>
              <th style={{ padding: '1rem', borderBottom: '2px solid #e2e8f0', color: '#64748b' }}>Пользователь</th>
              <th style={{ padding: '1rem', borderBottom: '2px solid #e2e8f0', color: '#64748b' }}>Действие</th>
              <th style={{ padding: '1rem', borderBottom: '2px solid #e2e8f0', color: '#64748b' }}>Таблица (ID)</th>
            </tr>
          </thead>
          <tbody>
            {logs.length > 0 ? logs.map(log => (
              <tr key={log.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                <td style={{ padding: '1rem' }}>{new Date(log.changedAt).toLocaleString('ru-RU')}</td>
                <td style={{ padding: '1rem', fontWeight: 'bold' }}>{log.changedBy || 'Система'}</td>
                <td style={{ padding: '1rem' }}>
                  <span style={{ 
                    background: log.action === 'ОБНОВЛЕНИЕ' ? '#fef08a' : '#bfdbfe', 
                    padding: '4px 8px', borderRadius: '4px', fontSize: '0.85rem', fontWeight: 'bold' 
                  }}>
                    {log.action}
                  </span>
                </td>
                <td style={{ padding: '1rem' }}>{log.tableName} (ID: {log.recordId})</td>
              </tr>
            )) : (
              <tr><td colSpan="4" style={{ padding: '2rem', textAlign: 'center' }}>Логи отсутствуют</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AuditPage;