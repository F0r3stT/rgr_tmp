import { useContext, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { extinguisherSchema } from '../utils/validation';
import { ExtinguisherContext } from '../store/slices/extinguisherSlice';import Loader from '../components/Loader';
import './FormPage.css';

const FormPage = () => {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
const { current: currentItem, loading, addItem, changeItem, loadOne, clearCurrent } = useContext(ExtinguisherContext);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue
  } = useForm({
    resolver: yupResolver(extinguisherSchema),
    defaultValues: {
      name: '',
      type: 'Порошковый',
      lastCheckDate: '',
      nextCheckDate: '',
      location: '',
      responsible: '',
      description: ''
    }
  });

  useEffect(() => {
    if (isEditMode) {
      loadOne(id);
    }
    return () => clearCurrent();
  }, [isEditMode, id, loadOne, clearCurrent]);

  useEffect(() => {
    if (isEditMode && currentItem) {
      const { name, type, lastCheckDate, nextCheckDate, location, responsible, description } = currentItem;
      setValue('name', name);
      setValue('type', type);
      setValue('lastCheckDate', lastCheckDate);
      setValue('nextCheckDate', nextCheckDate);
      setValue('location', location);
      setValue('responsible', responsible);
      setValue('description', description);
    }
  }, [currentItem, isEditMode, setValue]);

  const onSubmit = async (data) => {
  const success = isEditMode 
    ? await changeItem(id, data) 
    : await addItem(data);
    
  if (success) navigate('/');
};
  if (isEditMode && loading) return <Loader />;

  return (
    <div className="form-page">
      <h2 className="form-title">{isEditMode ? 'Редактировать огнетушитель' : 'Добавить огнетушитель'}</h2>
      
      <form onSubmit={handleSubmit(onSubmit)} className="form">
        <div className="form-group">
          <label htmlFor="name">Название *</label>
          <input
            id="name"
            type="text"
            className="form-control"
            {...register('name')}
            placeholder="Например: ОП-4"
          />
          {errors.name && <p className="error-text">{errors.name.message}</p>}
        </div>

        <div className="form-group">
          <label htmlFor="type">Тип огнетушителя *</label>
          <select id="type" className="form-control" {...register('type')}>
            <option value="Порошковый">Порошковый</option>
            <option value="Углекислотный">Углекислотный</option>
            <option value="Воздушно-пенный">Воздушно-пенный</option>
            <option value="Хладоновый">Хладоновый</option>
          </select>
          {errors.type && <p className="error-text">{errors.type.message}</p>}
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="lastCheckDate">Дата последней проверки *</label>
            <input
              id="lastCheckDate"
              type="date"
              className="form-control"
              {...register('lastCheckDate')}
            />
            {errors.lastCheckDate && <p className="error-text">{errors.lastCheckDate.message}</p>}
          </div>

          <div className="form-group">
            <label htmlFor="nextCheckDate">Дата следующей проверки *</label>
            <input
              id="nextCheckDate"
              type="date"
              className="form-control"
              {...register('nextCheckDate')}
            />
            {errors.nextCheckDate && <p className="error-text">{errors.nextCheckDate.message}</p>}
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="location">Местоположение *</label>
          <input
            id="location"
            type="text"
            className="form-control"
            {...register('location')}
            placeholder="Цех, офис, склад..."
          />
          {errors.location && <p className="error-text">{errors.location.message}</p>}
        </div>

        <div className="form-group">
          <label htmlFor="responsible">Ответственный *</label>
          <input
            id="responsible"
            type="text"
            className="form-control"
            {...register('responsible')}
            placeholder="ФИО"
          />
          {errors.responsible && <p className="error-text">{errors.responsible.message}</p>}
        </div>

        <div className="form-group">
          <label htmlFor="description">Описание *</label>
          <textarea
            id="description"
            className="form-control"
            rows="4"
            {...register('description')}
            placeholder="Подробное описание..."
          />
          {errors.description && <p className="error-text">{errors.description.message}</p>}
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Сохранение...' : (isEditMode ? 'Сохранить изменения' : 'Добавить')}
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/')}>
            Отмена
          </button>
        </div>
      </form>
    </div>
  );
};

export default FormPage;