import * as SecureStore from 'expo-secure-store';
import axios from 'axios';

// Change this to your backend IP
export const API_URL = 'http://192.168.31.189:5000/api';

const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;
