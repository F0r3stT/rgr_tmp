import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';

// Импортируем провайдер из твоего текущего файла (проверь путь!)
import { ExtinguisherProvider } from './store/slices/extinguisherSlice'; 

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    {/* Оборачиваем в контекст-провайдер вместо Redux-провайдера */}
    <ExtinguisherProvider>
      <App />
    </ExtinguisherProvider>
  </React.StrictMode>
);