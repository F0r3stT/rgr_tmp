// src/store/NotificationContext.js
import React, { createContext, useState, useEffect, useCallback } from 'react';
import { sensorService, extinguisherService, notificationService } from '../services/api';

export const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([]);
  const [readIds, setReadIds] = useState(new Set()); // Синхронизируется с БД
  const [fireAlert, setFireAlert] = useState(null);

  const fetchAlerts = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const [sensRes, extRes, readRes] = await Promise.all([
        sensorService.getAll(),
        extinguisherService.getAll(),
        notificationService.getReadIds() // Берем из БД
      ]);

      const alerts = [];
      let currentFire = null;

      sensRes.data.forEach(s => {
        if (s.status === 'Сработка') {
          alerts.push({ id: `sens-${s.id}`, type: 'fire', title: '🔥 ПОЖАРНАЯ ТРЕВОГА', text: `Зона: ${s.location} (${s.name})` });
          currentFire = { name: s.name, location: s.location };
        } else if (s.status === 'Ошибка связи') {
          alerts.push({ id: `sens-${s.id}`, type: 'error', title: '⚠️ ОШИБКА СВЯЗИ', text: `Потерян сигнал: ${s.location} (${s.name})` });
        }
      });

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      extRes.data.forEach(e => {
        if (new Date(e.nextCheckDate) < today) {
          alerts.push({ id: `ext-${e.id}`, type: 'warning', title: '⏳ ПРОСРОЧЕНО ТО', text: `Огнетушитель: ${e.name} (${e.location})` });
        }
      });

      setNotifications(alerts);
      setReadIds(new Set(readRes.data)); // Сохраняем стейт из БД

      if (currentFire) setFireAlert(currentFire);
    } catch (err) {
      console.error("Ошибка загрузки центра уведомлений", err);
    }
  }, []);

  useEffect(() => {
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 15000);
    return () => clearInterval(interval);
  }, [fetchAlerts]);

  // Функция для сохранения статуса "Прочитано" в БД
  const markAsReadInDB = async (idsToMark) => {
    try {
      await notificationService.markAsRead(idsToMark);
      const newSet = new Set(readIds);
      idsToMark.forEach(id => newSet.add(id));
      setReadIds(newSet);
    } catch (err) {
      console.error("Не удалось синхронизировать уведомления с БД");
    }
  };

  const closeFireAlert = () => setFireAlert(null);

  return (
    <NotificationContext.Provider value={{ notifications, readIds, markAsReadInDB, fireAlert, closeFireAlert, refreshAlerts: fetchAlerts }}>
      {children}
    </NotificationContext.Provider>
  );
};