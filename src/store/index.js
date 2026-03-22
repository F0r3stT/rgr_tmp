import { configureStore } from '@reduxjs/toolkit';
import extinguisherReducer from './slices/extinguisherSlice';

export const store = configureStore({
  reducer: {
    extinguishers: extinguisherReducer,
  },
});