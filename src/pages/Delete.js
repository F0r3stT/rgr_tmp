// src/pages/Delete.js
import React, { useContext, useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ExtinguisherContext } from '../store/extinguisherSlice';
import { sensorService } from '../services/api';
import Loader from "../components/Loader";

const DeleteConfirmPage = () => {
  const { category, id } = useParams();
  const navigate = useNavigate();
  const isExt = category === 'extinguisher';

  const [sensor, setSensor] = useState(null);
  const [sensLoading, setSensLoading] = useState(!isExt);

  const { current: extItem, loading: extLoading, loadOne: loadExt, deleteItem: delExt, clearCurrent: clearExt } = useContext(ExtinguisherContext);

  useEffect(() => {
    if (isExt) {
      loadExt(id);
    } else {
      sensorService.getOne(id).then(res => {
        setSensor(res.data);
        setSensLoading(false);
      }).catch(() => navigate('/sensors'));
    }
    return () => { if (isExt) clearExt(); };
  }, [category, id, isExt, loadExt, clearExt, navigate]);

  const handleDelete = async () => {
    if (isExt) {
      const success = await delExt(id);
      if (success) navigate('/detail');
    } else {
      await sensorService.remove(id);
      navigate('/sensors');
    }
  };

  const loading = isExt ? extLoading : sensLoading;
  const item = isExt ? extItem : sensor;

  if (loading || !item) return <Loader />;

  return (
    <div style={{maxWidth: '600px', margin: '2rem auto', padding: '1rem'}}>
      <Link to={`/detail/${category}/${id}`} style={{textDecoration: 'none', color: '#283593', marginBottom: '1rem', display: 'inline-block'}}>← Отмена</Link>
      
      <div style={{border: '2px solid #ffcdd2', borderRadius: '8px', padding: '2rem', background: 'white'}}>
        <h2 style={{color: '#d32f2f', margin: '0 0 1rem 0'}}>
          Удаление {isExt ? 'огнетушителя' : 'датчика ПБ'}
        </h2>
        <p style={{margin: '0 0 0.5rem 0'}}>Вы действительно хотите безвозвратно удалить это устройство из системы?</p>

        <div style={{background: '#fafafa', borderLeft: `4px solid ${isExt ? '#f59e0b' : '#ef4444'}`, padding: '1rem', marginBottom: '2rem', marginTop: '1rem'}}>
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem'}}>
            <h3 style={{margin: 0}}>{item.name}</h3>
            <span style={{background: '#e0e0e0', padding: '4px 8px', borderRadius: '4px', fontSize: '0.85rem'}}>{item.type}</span>
          </div>
          <p style={{margin: '0.5rem 0'}}><strong>Место:</strong> {item.location}</p>
        </div>

        <div style={{display: 'flex', gap: '1rem'}}>
          <button 
            onClick={handleDelete} 
            disabled={loading} 
            style={{background: '#e53935', color: 'white', border: 'none', padding: '0.75rem 1.5rem', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold'}}
          >
            Да, удалить
          </button>
          <button 
            onClick={() => navigate(`/detail/${category}/${id}`)} 
            style={{background: '#9e9e9e', color: 'white', border: 'none', padding: '0.75rem 1.5rem', borderRadius: '6px', cursor: 'pointer'}}
          >
            Отмена
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeleteConfirmPage;