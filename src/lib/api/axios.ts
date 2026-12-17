import axios from 'axios';
import { getApiBaseUrl } from './apiConfig';

export const defaultinstance = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 5000,
});
