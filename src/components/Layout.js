import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import './Layout.css';

const Layout = () => {
  const navigate = useNavigate();

  return (
    <div className="layout">
      <header className="header">
        <div className="header-container">
          <div className="logo" onClick={() => navigate('/')}>
            Журнал проверок огнетушителей
          </div>
          <nav className="nav">
            <NavLink to="/" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Главная</NavLink>
            <NavLink to="/detail" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Детализация</NavLink>
            <NavLink to="/add" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Добавить огнетушитель</NavLink>
            <NavLink to="/edit" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Редактировать</NavLink>
            <NavLink to="/delete" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Удалить</NavLink>
          </nav>
        </div>
      </header>
      
      <main className="main-content">
        <Outlet />
      </main>
      
      <footer className="footer">
        <div className="footer-container">
          <p>© {new Date().getFullYear()} Система учета пожарной безопасности</p>
        </div>
      </footer>
    </div>
  );
};

export default Layout;