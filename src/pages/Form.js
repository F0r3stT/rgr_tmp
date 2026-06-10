// src/pages/Form.js
import React, { useContext, useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { extinguisherSchema, sensorSchema } from '../utils/validation';
import { ExtinguisherContext } from '../store/extinguisherSlice';
import { sensorService } from '../services/api';
import Loader from '../components/Loader';
import './Form.css';

// ЖЕСТКО ЗАДАННЫЕ КОМНАТЫ (Должны точно совпадать с ROOM_COORDINATES в MapPage)
const FLOOR_ROOMS = {
  'Подвал': ['Склад ГСМ', 'Бойлерная', 'Венткамера', 'Архив подвала', 'Коридор подвала', 'Лестница левая', 'Лестница правая'],
  '1 этаж': ['Главный вход', 'Пост охраны', 'Диспетчерская', 'Сборочный цех', 'Основной коридор', 'Лестница левая', 'Лестница правая'],
  '2 этаж': ['Серверная', 'Офис open-space', 'Кабинет директора', 'Бухгалтерия', 'Центральный холл', 'Лестница левая', 'Лестница правая'],
  '3 этаж': ['Лаборатория №1', 'Лаборатория №2', 'Учебный класс', 'Конференц-зал', 'Коридор 3 этажа', 'Лестница левая', 'Лестница правая']
};

const FormPage = () => {
  const { category, id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const isExt = category === 'extinguisher'; 

  const [sensorLoading, setSensorLoading] = useState(isEditMode && !isExt);
  const [selectedFloor, setSelectedFloor] = useState('1 этаж');

  const { current: extItem, loading: extLoading, addItem: addExt, changeItem: updateExt, loadOne: loadExt, clearCurrent: clearExt } = useContext(ExtinguisherContext);
  const validationSchema = isExt ? extinguisherSchema : sensorSchema;

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset, setValue } = useForm({
    resolver: yupResolver(validationSchema)
  });

  const formatDateForInput = (isoString) => isoString ? new Date(isoString).toISOString().split('T')[0] : '';
  
  // Разбираем строку "1 этаж, Серверная" обратно в селекторы
  const parseLocationField = (fullLocation) => {
    if (!fullLocation) return { floor: '1 этаж', room: 'Главный вход' };
    const parts = fullLocation.split(', ');
    if (parts.length >= 2) return { floor: parts[0], room: parts[1] };
    return { floor: '1 этаж', room: fullLocation };
  };

  useEffect(() => {
    if (isEditMode) {
      if (isExt) {
        loadExt(id);
      } else {
        sensorService.getOne(id).then(res => {
          const d = res.data;
          const { floor, room } = parseLocationField(d.location);
          setSelectedFloor(floor);
          
          reset({
            name: d.name, type: d.type, location: d.location,
            installationDate: formatDateForInput(d.installationDate),
            lastMaintenanceDate: formatDateForInput(d.lastMaintenanceDate),
            nextMaintenanceDate: formatDateForInput(d.nextMaintenanceDate)
          });
          setValue('floorSelect', floor);
          setValue('roomSelect', room);
          setSensorLoading(false);
        }).catch(() => navigate('/sensors'));
      }
    } else {
      reset({ type: isExt ? 'Порошковый' : 'Дымовой' });
      setValue('floorSelect', '1 этаж');
      setValue('roomSelect', FLOOR_ROOMS['1 этаж'][0]);
    }
    return () => { if (isExt) clearExt(); };
}, [isEditMode, isExt, id, loadExt, clearExt, navigate, reset, setValue]);

  useEffect(() => {
    if (isEditMode && isExt && extItem) {
      const { floor, room } = parseLocationField(extItem.location);
      setSelectedFloor(floor);
      
      reset({
        name: extItem.name, type: extItem.type, location: extItem.location, responsible: extItem.responsible, description: extItem.description,
        lastCheckDate: formatDateForInput(extItem.lastCheckDate),
        nextCheckDate: formatDateForInput(extItem.nextCheckDate)
      });
      setValue('floorSelect', floor);
      setValue('roomSelect', room);
    }
}, [extItem, isEditMode, isExt, reset, setValue]);

  const handleFormSubmit = async (formData) => {
    // СКЛЕИВАЕМ ЭТАЖ И КОМНАТУ ПЕРЕД ОТПРАВКОЙ ("1 этаж, Серверная")
    const compositeLocation = `${formData.floorSelect}, ${formData.roomSelect}`;
    const payload = { ...formData, location: compositeLocation };

    try {
      if (isExt) {
        const success = isEditMode ? await updateExt(id, payload) : await addExt(payload);
        if (success) navigate('/detail');
      } else {
        if (isEditMode) await sensorService.update(id, payload);
        else await sensorService.create(payload);
        navigate('/sensors');
      }
    } catch (err) {
      alert(`Ошибка сохранения ${isExt ? 'огнетушителя' : 'датчика'}`);
    }
  };

  const loading = isExt ? extLoading : sensorLoading;
  if (isEditMode && loading) return <Loader />;

  return (
    <div className="form-page">
      <h2 className="form-title">{isEditMode ? 'Редактировать оборудование' : 'Добавить оборудование'}</h2>
      
      <form onSubmit={handleSubmit(handleFormSubmit)} className="form">
        <div className="form-group">
          <label>Название / Маркировка *</label>
          <input type="text" className="form-control" {...register('name')} />
          {errors.name && <p className="error-text">{errors.name.message}</p>}
        </div>

        <div className="form-group">
          <label>Тип *</label>
          <select className="form-control" {...register('type')}>
            {isExt ? (
              <>
                <option value="Порошковый">Порошковый</option>
                <option value="Углекислотный">Углекислотный</option>
              </>
            ) : (
              <>
                <option value="Дымовой">Дымовой</option>
                <option value="Тепловой">Тепловой</option>
                <option value="Ручной">Ручной (Кнопка)</option>
              </>
            )}
          </select>
        </div>

        {/* ЖЕСТКИЕ ВЫПАДАЮЩИЕ СПИСКИ ЛОКАЦИИ */}
        <div className="form-row">
          <div className="form-group">
            <label>Этаж *</label>
            <select 
              className="form-control" 
              {...register('floorSelect')}
              onChange={(e) => {
                setSelectedFloor(e.target.value);
                // При смене этажа сразу выбираем первую комнату нового этажа
                setValue('roomSelect', FLOOR_ROOMS[e.target.value][0]);
              }}
            >
              <option value="1 этаж">1 этаж</option>
              <option value="2 этаж">2 этаж</option>
              <option value="3 этаж">3 этаж</option>
              <option value="Подвал">Подвал</option>
            </select>
          </div>

          <div className="form-group">
            <label>Точное помещение (вкл. Лестницы) *</label>
            <select className="form-control" {...register('roomSelect')}>
              {FLOOR_ROOMS[selectedFloor]?.map(room => (
                <option key={room} value={room}>{room}</option>
              ))}
            </select>
          </div>
          {/* Скрытое поле location для Yup-валидации */}
          <input type="hidden" value="fixed" {...register('location')} />
        </div>

        {/* Даты и описание */}
        {isExt ? (
          <>
            <div className="form-row">
              <div className="form-group">
                <label>Последняя проверка *</label>
                <input type="date" className="form-control" {...register('lastCheckDate')} />
              </div>
              <div className="form-group">
                <label>Следующее ТО *</label>
                <input type="date" className="form-control" {...register('nextCheckDate')} />
              </div>
            </div>
            <div className="form-group">
              <label>Ответственный *</label>
              <input type="text" className="form-control" {...register('responsible')} />
            </div>
            <div className="form-group">
              <label>Описание *</label>
              <textarea className="form-control" {...register('description')}></textarea>
            </div>
          </>
        ) : (
          <>
            <div className="form-row">
              <div className="form-group">
                <label>Дата монтажа *</label>
                <input type="date" className="form-control" {...register('installationDate')} />
              </div>
              <div className="form-group">
                <label>Следующее ТО *</label>
                <input type="date" className="form-control" {...register('nextMaintenanceDate')} />
              </div>
            </div>
          </>
        )}

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>Сохранить</button>
          <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>Отмена</button>
        </div>
      </form>
    </div>
  );
};

export default FormPage;