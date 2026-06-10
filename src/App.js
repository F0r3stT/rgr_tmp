// src/App.js
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import MainPage from './pages/Main';
import DetailPage from './pages/Detail';
import FormPage from './pages/Form'; 
import DeleteConfirmPage from './pages/Delete';
import SelectionPage from './pages/Select'; 
import LoginPage from './pages/Login';       
import RegisterPage from './pages/Register'; 
import SensorsPage from './pages/Sensors';
import MapPage from './pages/MapPage';
import AuditPage from './pages/AuditPage'; // <-- Импорт страницы аудита

const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

function App() {
  return (
    <BrowserRouter>
      {/* ВСЕ роуты должны быть строго внутри тега Routes! */}
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        
        {/* Защищенный блок маршрутов */}
        <Route path="/" element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }>
          <Route index element={<MainPage />} />
          <Route path="detail" element={<SelectionPage />} />
          <Route path="sensors" element={<SensorsPage />} />
          
          {/* Наша новая страница аудита */}
          <Route path="audit" element={<AuditPage />} /> 
          <Route path="map" element={<MapPage />} />

          {/* ЕДИНЫЕ УНИВЕРСАЛЬНЫЕ РОУТЫ ДЛЯ ПРОСМОТРА, ФОРМ И УДАЛЕНИЯ */}
          <Route path="detail/:category/:id" element={<DetailPage />} />
          <Route path="add/:category" element={<FormPage />} />
          <Route path="edit/:category/:id" element={<FormPage />} />
          <Route path="delete/:category/:id" element={<DeleteConfirmPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;