import axios from 'axios';
import { API_URL_CHANGED_EVENT, getApiBaseUrl } from './apiConfig';

export const defaultinstance = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 15000,
});

defaultinstance.interceptors.request.use((config) => {
  config.baseURL = getApiBaseUrl();
  return config;
});

if (typeof window !== 'undefined') {
  window.addEventListener(API_URL_CHANGED_EVENT, () => {
    defaultinstance.defaults.baseURL = getApiBaseUrl();
  });
}
