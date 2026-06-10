// src/pages/Register.js
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authService } from '../services/api';
import './Auth.css';

const RegisterPage = () => {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({ username: '', email: '', password: '' });
  const [verifyCode, setVerifyCode] = useState(['', '', '', '']);
  const [error, setError] = useState('');
  
  // Стейты для ошибок валидации в реальном времени
  const [valErrors, setValErrors] = useState({ username: '', email: '', password: '' });
  
  const [loading, setLoading] = useState(false);
  const universeRef = useRef(null);
  const navigate = useNavigate();

  // Генератор теплых искр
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

  // --- ЛОГИКА ЖЕСТКОЙ ВАЛИДАЦИИ ---
  const validateField = (name, value) => {
    let errorMsg = '';
    if (name === 'username') {
      if (value.length < 3) errorMsg = 'Логин должен быть от 3 символов';
      else if (!/^[a-zA-Z0-9_]+$/.test(value)) errorMsg = 'Только латинские буквы, цифры и "_"';
    }
    if (name === 'email') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(value)) errorMsg = 'Введите корректный формат почты (например, name@mail.ru)';
    }
    if (name === 'password') {
      const passRegex = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d@$!%*#?&]{8,}$/;
      if (!passRegex.test(value)) errorMsg = 'Минимум 8 символов, обязательно буквы и цифры';
    }
    setValErrors(prev => ({ ...prev, [name]: errorMsg }));
    return errorMsg === '';
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    validateField(name, value); // Проверяем на лету
  };

  const handleCodeChange = (index, value) => {
    if (value.length > 1) return;
    const newCode = [...verifyCode];
    newCode[index] = value;
    setVerifyCode(newCode);
    if (value !== '' && index < 3) document.getElementById(`code-${index + 1}`).focus();
  };

  const handleInitRegister = async (e) => {
    e.preventDefault();
    // Финальная проверка всех полей перед отправкой
    const isUserValid = validateField('username', formData.username);
    const isEmailValid = validateField('email', formData.email);
    const isPassValid = validateField('password', formData.password);

    if (!isUserValid || !isEmailValid || !isPassValid) {
      setError('Пожалуйста, исправьте ошибки в полях ввода');
      return;
    }

    setError(''); setLoading(true);
    try {
      await authService.registerInit(formData);
      setStep(2);
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка инициализации регистрации');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      await authService.registerVerify({ email: formData.email, code: verifyCode.join('') });
      alert('Профиль безопасности успешно создан!');
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.error || 'Отказ в доступе. Неверный код.');
    } finally {
      setLoading(false);
    }
  };

  // Проверка: можно ли нажать кнопку (все поля заполнены и нет ошибок)
  const isFormValid = formData.username && formData.email && formData.password && 
                      !valErrors.username && !valErrors.email && !valErrors.password;

  return (
    <div className="auth-universe" ref={universeRef}>
      <div className="auth-cyber-card">
        <div className="auth-header">
          <div className="auth-icon">🧯</div>
          <h2 className="auth-title">{step === 1 ? 'Регистрация' : 'Протокол 2FA'}</h2>
          <div className="auth-subtitle">Система пожарной безопасности</div>
        </div>
        
        {error && <div className="auth-error">{error}</div>}
        
        {step === 1 ? (
          <form onSubmit={handleInitRegister}>
            <div className="auth-form-group">
              <input type="text" name="username" className={`auth-input ${valErrors.username ? 'invalid' : ''}`} placeholder=" " value={formData.username} onChange={handleChange} required />
              <label className="auth-label">Личный Идентификатор</label>
              {valErrors.username && <span className="validation-error-text">{valErrors.username}</span>}
            </div>

            <div className="auth-form-group">
              <input type="email" name="email" className={`auth-input ${valErrors.email ? 'invalid' : ''}`} placeholder=" " value={formData.email} onChange={handleChange} required />
              <label className="auth-label">Корпоративный Email</label>
              {valErrors.email && <span className="validation-error-text">{valErrors.email}</span>}
            </div>

            <div className="auth-form-group">
              <input type="password" name="password" className={`auth-input ${valErrors.password ? 'invalid' : ''}`} placeholder=" " value={formData.password} onChange={handleChange} required />
              <label className="auth-label">Ключ доступа (Пароль)</label>
              {valErrors.password && <span className="validation-error-text">{valErrors.password}</span>}
            </div>

            <button type="submit" className="cyber-btn" disabled={loading || !isFormValid}>
              {loading ? 'Проверка данных...' : 'Запросить доступ'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyCode}>
            <p style={{ color: '#475569', textAlign: 'center', marginBottom: '2rem', lineHeight: '1.6', fontWeight: '500' }}>
              Мы отправили код подтверждения на <br/><strong style={{ color: '#dc2626' }}>{formData.email}</strong>.<br/>
              <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>(Посмотрите консоль сервера)</span>
            </p>
            <div className="verify-code-box">
              {verifyCode.map((digit, index) => (
                <input key={index} id={`code-${index}`} type="text" className="verify-input" value={digit} onChange={(e) => handleCodeChange(index, e.target.value)} required autoComplete="off" />
              ))}
            </div>
            <button type="submit" className="cyber-btn" disabled={loading}>
              {loading ? 'Верификация...' : 'Подтвердить мандат'}
            </button>
            <div className="auth-switch" style={{ marginTop: '1rem' }}>
              <span className="auth-switch-link" onClick={() => setStep(1)}>← Отмена</span>
            </div>
          </form>
        )}
        
        {step === 1 && (
          <div className="auth-switch">
            Уже есть аккаунт? 
            <Link to="/login" className="auth-switch-link">Войти в систему</Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default RegisterPage;