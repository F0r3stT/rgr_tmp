// src/pages/Login.js
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authService } from '../services/api';
import './Auth.css';

const LoginPage = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const universeRef = useRef(null);
  const navigate = useNavigate();

  // Генератор искр (Одинаковый для бесшовного перехода)
  useEffect(() => {
    const universe = universeRef.current;
    if (!universe) return;
    const createSpark = () => {
      const spark = document.createElement('div');
      spark.className = 'fire-spark';
      spark.style.left = `${Math.random() * 100}vw`;
      spark.style.width = `${Math.random() * 6 + 3}px`;
      spark.style.height = spark.style.width;
      spark.style.animationDuration = `${Math.random() * 4 + 3}s`;
      universe.appendChild(spark);
      setTimeout(() => { if (universe.contains(spark)) spark.remove() }, 6000);
    };
    const sparkInterval = setInterval(createSpark, 150);
    return () => clearInterval(sparkInterval);
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!username || !password) {
      setError('Заполните все поля');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const { data } = await authService.login({ username, password });
      localStorage.setItem('token', data.token);
      localStorage.setItem('role', data.role);
      localStorage.setItem('username', data.username);
      navigate('/'); 
    } catch (err) {
      setError(err.response?.data?.error || 'Неверный логин или пароль');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-universe" ref={universeRef}>
      <div className="auth-cyber-card">
        <div className="auth-header">
          <div className="auth-icon">🧯</div>
          <h2 className="auth-title">Вход в систему</h2>
          <div className="auth-subtitle">ТЕРМИНАЛ АВТОРИЗАЦИИ</div>
        </div>
        
        {error && <div className="auth-error">{error}</div>}
        
        <form onSubmit={handleLogin}>
          <div className="auth-form-group">
            <input type="text" className="auth-input" placeholder=" " value={username} onChange={(e) => setUsername(e.target.value)} required />
            <label className="auth-label">Идентификатор (Логин)</label>
          </div>
          
          <div className="auth-form-group">
            <input type="password" className="auth-input" placeholder=" " value={password} onChange={(e) => setPassword(e.target.value)} required />
            <label className="auth-label">Ключ безопасности</label>
          </div>
          
          <button type="submit" className="cyber-btn" disabled={loading || !username || !password}>
            {loading ? 'Установка соединения...' : 'Активировать пульт'}
          </button>
        </form>
        
        <div className="auth-switch">
          Нет мандата доступа? 
          <Link to="/register" className="auth-switch-link">Зарегистрируйтесь</Link>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;