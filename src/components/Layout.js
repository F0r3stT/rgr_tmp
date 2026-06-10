// src/components/Layout.js
import React, { useState, useContext } from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { NotificationContext } from '../store/NotificationContext';
import './Layout.css';

const Layout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isAddMenuOpen, setIsAddMenuOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);

  // Стейт для прочитанных уведомлений
const { notifications, readIds, markAsReadInDB, fireAlert, closeFireAlert } = useContext(NotificationContext);

const unreadCount = notifications.filter(n => !readIds.has(n.id)).length;

const handleToggleNotif = () => {
    if (!isNotifOpen && unreadCount > 0) {
      const unreadIds = notifications.filter(n => !readIds.has(n.id)).map(n => n.id);
      markAsReadInDB(unreadIds);
    }
    setIsNotifOpen(!isNotifOpen);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('username');
    navigate('/login');
  };

  const username = localStorage.getItem('username') || 'Инспектор';
  const role = localStorage.getItem('role') || 'Пользователь';

  const isExtinguisherActive = location.pathname === '/detail' || location.pathname.includes('/extinguisher');
  const isSensorActive = location.pathname === '/sensors' || location.pathname.includes('/sensor');
  const isMainActive = location.pathname === '/';

  return (
    <div className="layout">
      {/* ГЛОБАЛЬНЫЙ ПЕРЕХВАТЧИК ПОЖАРА */}
      {fireAlert && (
        <div className="fire-alert-overlay">
          <div className="fire-alert-box">
            <div className="fire-icon-pulse">🔥</div>
            <h2>ВНИМАНИЕ! ПОЖАРНАЯ ТРЕВОГА!</h2>
            <p>Зафиксировано срабатывание датчика в зоне:</p>
            <h3>{fireAlert.location}</h3>
            <button className="btn-accept-alert" onClick={closeFireAlert}>Принять сигнал</button>
          </div>
        </div>
      )}

      <header className="header">
        <div className="header-container">
          <div className="logo-section" onClick={() => navigate('/')}>
            <div className="logo-icon">🧯</div>
            <div className="logo-text">
              <h1>Журнал пожарной безопасности</h1>
              <span>Единая система учета</span>
            </div>
          </div>

          <nav className="nav-menu">
            <Link to="/" className={`nav-link ${isMainActive ? 'active' : ''}`}>Сводка</Link>
            <Link to="/map" className={`nav-link ${location.pathname === '/map' ? 'active' : ''}`}>План здания</Link>
            <Link to="/detail" className={`nav-link ${isExtinguisherActive ? 'active' : ''}`}>Огнетушители</Link>
            <Link to="/sensors" className={`nav-link ${isSensorActive ? 'active' : ''}`}>Датчики ПБ</Link>
            {role === 'Администратор' && (
              <Link to="/audit" className={`nav-link ${location.pathname === '/audit' ? 'active' : ''}`}>Аудит системы</Link>
            )}
          </nav>

          <div className="header-actions">
            
            {/* БЛОК УВЕДОМЛЕНИЙ (ВИДЕН ТОЛЬКО АДМИНИСТРАТОРУ) */}
            {role === 'Администратор' && (
              <div className="notification-container" onMouseLeave={() => setIsNotifOpen(false)}>
                <button className="notification-bell" onClick={handleToggleNotif}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="bell-icon">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                    <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                  </svg>
                  <span className={`notification-badge ${unreadCount === 0 ? 'empty' : ''}`}>
                    {unreadCount}
                  </span>
                </button>
                
                {isNotifOpen && (
                  <div className="notification-dropdown">
                    <div className="notif-header">Системные уведомления ({notifications.length})</div>
                    <div className="notif-list">
                      {notifications.length === 0 ? (
                        <div style={{ padding: '15px', color: '#64748b', textAlign: 'center' }}>Все системы в норме</div>
                      ) : (
                        notifications.map(n => (
                          <div key={n.id} className={`notif-item ${n.type}`}>
                            <div className="notif-title">{n.title}</div>
                            <div className="notif-text">{n.text}</div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* МЕНЮ ДОБАВЛЕНИЯ */}
            {role !== 'Пользователь' && (
              <div className="dropdown-container">
                <button className="btn-add-item" onClick={() => setIsAddMenuOpen(!isAddMenuOpen)}>+ Добавить ▾</button>
                {isAddMenuOpen && (
                  <div className="dropdown-menu">
                    <div className="dropdown-item" onClick={() => { setIsAddMenuOpen(false); navigate('/add/extinguisher'); }}><span style={{ fontSize: '1.2rem' }}>🧯</span> Огнетушитель</div>
                    <div className="dropdown-item" onClick={() => { setIsAddMenuOpen(false); navigate('/add/sensor'); }}><span style={{ fontSize: '1.2rem' }}>🚨</span> Датчик ПБ</div>
                  </div>
                )}
              </div>
            )}
            
            <div className="user-profile">
              <div className="user-info">
                <span className="user-name">{username}</span>
                <span className="user-role">{role}</span>
              </div>
              <button onClick={handleLogout} className="btn-logout" title="Выйти из системы">➜</button>
            </div>
          </div>
        </div>
      </header>
      
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;