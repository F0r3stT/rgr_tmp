// src/utils/validation.js
import * as yup from 'yup';

// 1. Схема для огнетушителей
export const extinguisherSchema = yup.object().shape({
  name: yup.string()
    .required('Название обязательно')
    .min(3, 'Минимум 3 символа')
    .max(50, 'Максимум 50 символов'),
  type: yup.string()
    .required('Тип обязателен'),
  location: yup.string()
    .required('Местоположение обязательно')
    .min(5, 'Минимум 5 символов'),
  lastCheckDate: yup.date()
    .typeError('Введите корректную дату')
    .required('Укажите дату последней проверки')
    .max(new Date(), 'Дата не может быть в будущем'),
  nextCheckDate: yup.date()
    .typeError('Введите корректную дату')
    .required('Укажите дату следующей проверки')
    .min(yup.ref('lastCheckDate'), 'Должна быть позже последней проверки'),
  responsible: yup.string()
    .required('Ответственный обязателен')
    .min(3, 'Минимум 3 символа'),
  description: yup.string()
    .required('Описание обязательно')
    .min(10, 'Минимум 10 символов')
    .max(500, 'Максимум 500 символов'),
});

// 2. Схема для датчиков (учитываем их специфичные поля)
export const sensorSchema = yup.object().shape({
  name: yup.string()
    .required('Название обязательно')
    .min(3, 'Минимум 3 символа'),
  type: yup.string()
    .required('Тип извещателя обязателен'),
  location: yup.string()
    .required('Укажите зону монтажа')
    .min(5, 'Минимум 5 символов'),
  installationDate: yup.date()
    .typeError('Введите корректную дату')
    .required('Дата монтажа обязательна')
    .max(new Date(), 'Дата не может быть в будущем'),
  lastMaintenanceDate: yup.string().nullable(), // Может быть пустым, если ТО еще не проводилось
  nextMaintenanceDate: yup.date()
    .typeError('Введите корректную дату')
    .required('Обязательно укажите дату планового ТО')
});