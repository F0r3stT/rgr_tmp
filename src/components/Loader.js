import React from 'react';
import './Loader.css';

// Добавляем параметр { text }
const Loader = ({ text }) => {
  return (
    <div className="loader-container">
      {/* Класс spinner или loader зависит от вашего CSS, оставляем ваш */}
      <div className="loader"></div> 
      {/* Если текст передан — показываем его, иначе стандартную надпись */}
      <p>{text || 'Загрузка...'}</p>
    </div>
  );
};

export default Loader;