import type { AxiosInstance } from 'axios';

/**
 * Fetches data from an API route with a configured Axios instance
 * @param instance Axios instance used to fetch the data
 * @param route Route URI to get data from
 * @returns Full axios response with data of type R
 */
export const get = <R>(instance: AxiosInstance, route: string) => {
  return instance.get<R>(route);
};

/**
 * Sends a post request to an API route with a configured Axios instance
 * @param instance Axios instance used to send data
 * @param route Route URI to get data from
 * @param data Request body for the API service
 * @returns Full axios response with data of type R
 */
export const post = <R, D>(instance: AxiosInstance, route: string, data: D) => {
  return instance.post<any, R, D, any>(route, data);
};

/**
 * Sends a put request to an API route with a configured Axios instance
 * @param instance Axios instance used to create data
 * @param route Route URI to get data from
 * @param data Request body for the API service
 * @returns Full axios response with data of type R
 */
export const put = <R, D>(instance: AxiosInstance, route: string, data: D) => {
  return instance.put<any, R, D, any>(route, data);
};

/**
 * Sends a patch data to an API route with a configured Axios instance
 * @param instance Axios instance used to create data
 * @param route Route URI to get data from
 * @param data Request body for the API service
 * @returns Full axios response with data of type R
 */
export const patch = <R, D>(instance: AxiosInstance, route: string, data: D) => {
  return instance.put<any, R, D, any>(route, data);
};

/**
 * Sends a delete request to an API route with a configured Axios instance
 * @param instance Axios instance used to fetch the data
 * @param route Route URI to get data from
 * @returns Full axios response with data of type R
 */
export const httpDelete = (instance: AxiosInstance, route: string) => {
  return instance.delete(route);
};
