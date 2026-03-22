import React, { useContext, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ExtinguisherContext } from '../store/slices/extinguisherSlice';
import Loader from "../components/Loader";

const DeleteConfirmPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  // Достаем всё из контекста. deleteLoading теперь просто loading.
  const { current: currentItem, loading, loadOne, deleteItem, clearCurrent } = useContext(ExtinguisherContext);

  useEffect(() => {
  loadOne(id);
  return () => clearCurrent();
}, [id, loadOne, clearCurrent]);

  const handleDelete = async () => {
    const success = await deleteItem(id);
    if (success) navigate('/delete');
  };

  if (loading || !currentItem) return <Loader />;

  return (
    <div style={{maxWidth: '600px', margin: '2rem auto', padding: '1rem'}}>
      <Link to="/delete" style={{textDecoration: 'none', color: '#283593', marginBottom: '1rem', display: 'inline-block'}}>← Назад к списку</Link>
      
      <div style={{border: '2px solid #ffcdd2', borderRadius: '8px', padding: '2rem', background: 'white'}}>
        <h2 style={{color: '#d32f2f', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: '0 0 1rem 0'}}>
          Подтверждение удаления
        </h2>
        <p style={{margin: '0 0 0.5rem 0'}}>Вы действительно хотите удалить следующий огнетушитель?</p>
        <p style={{margin: '0 0 1.5rem 0', fontWeight: 'bold'}}>Это действие нельзя отменить!</p>

        <div style={{background: '#fafafa', borderLeft: '4px solid #283593', padding: '1rem', marginBottom: '2rem'}}>
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem'}}>
            <h3 style={{margin: 0}}>{currentItem.name}</h3>
            <span style={{background: '#e0e0e0', padding: '4px 8px', borderRadius: '4px', fontSize: '0.85rem'}}>{currentItem.type}</span>
          </div>
          <p style={{margin: '0.5rem 0'}}><strong>Место:</strong> {currentItem.location}</p>
          <p style={{margin: '0.5rem 0'}}><strong>Последняя проверка:</strong> {new Date(currentItem.lastCheckDate).toLocaleDateString()}</p>
          <p style={{margin: '0.5rem 0'}}><strong>Ответственный:</strong> {currentItem.responsible}</p>
        </div>

        <div style={{display: 'flex', gap: '1rem'}}>
          <button 
            onClick={handleDelete} 
            disabled={loading} 
            style={{background: '#e53935', color: 'white', border: 'none', padding: '0.75rem 1.5rem', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold'}}
          >
            Да, удалить огнетушитель
          </button>
          <button 
            onClick={() => navigate('/delete')} 
            style={{background: '#9e9e9e', color: 'white', border: 'none', padding: '0.75rem 1.5rem', borderRadius: '4px', cursor: 'pointer'}}
          >
            Отмена
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeleteConfirmPage;