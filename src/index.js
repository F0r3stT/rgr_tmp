import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';

// Импортируем оба наших провайдера
import { ExtinguisherProvider } from './store/extinguisherSlice'; 
import { NotificationProvider } from './store/NotificationContext'; 

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <NotificationProvider>
      <ExtinguisherProvider>
        <App />
      </ExtinguisherProvider>
    </NotificationProvider>
  </React.StrictMode>
);