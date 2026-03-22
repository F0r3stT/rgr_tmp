import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import MainPage from './pages/Main';
import DetailPage from './pages/Detail';
import FormPage from './pages/Form'; 
import DeleteConfirmPage from './pages/Delete';
import SelectionPage from './pages/Select'; 

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          
          <Route index element={<MainPage />} />

          <Route path="detail" element={<SelectionPage action="detail" />} />
          <Route path="edit" element={<SelectionPage action="edit" />} />
          <Route path="delete" element={<SelectionPage action="delete" />} />
          <Route path="detail/:id" element={<DetailPage />} />
          <Route path="add" element={<FormPage />} />
          <Route path="edit/:id" element={<FormPage />} />
          <Route path="delete/:id" element={<DeleteConfirmPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;