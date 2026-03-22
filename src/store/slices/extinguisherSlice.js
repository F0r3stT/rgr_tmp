import React, { createContext, useState, useCallback } from 'react';
import { extinguisherService as api } from '../../services/api';

export const ExtinguisherContext = createContext();

export const useExtinguishers = () => {
  const context = React.useContext(ExtinguisherContext);
  if (!context) {
    throw new Error('incidents должны быть внутри Provider');
  }
  return context;
};

export const ExtinguisherProvider = ({ children }) => {
  const [items, setItems] = useState([]);
  const [current, setCurrent] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  
  const loadAll = useCallback(async () => {
  setLoading(true);
  setErr('');
  try {
    const res = await api.getAll();
    setItems(res.data);
  } catch (e) {
    setErr('Ошибка загрузки');
  } finally {
    setLoading(false);
  }
}, []);

  const loadOne = useCallback(async (id) => {
  setLoading(true);
  setErr('');
  try {
    const res = await api.getOne(id);
    setCurrent(res.data);
  } catch (e) {
    setErr('Запись не найдена');
  } finally {
    setLoading(false);
  }
}, []);

  async function addItem(data) {
    setLoading(true);
    setErr('');
    try {
      const newId = items.length > 0 ? Math.max(...items.map(x => Number(x.id))) + 1 : 1;
      const toSend = { ...data, id: String(newId) };
      const res = await api.create(toSend);
      setItems(prev => [...prev, res.data]);
      return true;
    } catch (e) {
      setErr('Не удалось добавить');
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function changeItem(id, data) {
    setLoading(true);
    setErr('');
    try {
      const res = await api.update(id, data);
      const numId = Number(id);
      setItems(prev => prev.map(x => Number(x.id) === numId ? res.data : x));
      return true;
    } catch (e) {
      setErr('Не удалось обновить');
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function deleteItem(id) {
    setLoading(true);
    setErr('');
    try {
      await api.remove(id);
      const numId = Number(id);
      setItems(prev => prev.filter(x => Number(x.id) !== numId));
      return true;
    } catch (e) {
      setErr('Не удалось удалить');
      return false;
    } finally {
      setLoading(false);
    }
  }

  const clearCurrent = useCallback(() => setCurrent(null), []);

  return (
    <ExtinguisherContext.Provider value={{
      items, current, loading, err,
      loadAll, loadOne, addItem, changeItem, deleteItem, clearCurrent
    }}>
      {children}
    </ExtinguisherContext.Provider>
  );
};