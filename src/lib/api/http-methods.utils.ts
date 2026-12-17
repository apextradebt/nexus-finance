import type { AxiosInstance, AxiosResponse } from 'axios';

/**
 * Fetches data from an API route with a configured Axios instance
 * @param instance Axios instance used to fetch the data
 * @param route Route URI to get data from
 * @returns Full axios response with data of type R
 */
export const get = <R>(instance: AxiosInstance, route: string): Promise<AxiosResponse<R>> => {
  return instance.get<R>(route);
};

/**
 * Sends a post request to an API route with a configured Axios instance
 * @param instance Axios instance used to send data
 * @param route Route URI to get data from
 * @param data Request body for the API service
 * @returns Full axios response with data of type R
 */
export const post = <R, D>(instance: AxiosInstance, route: string, data: D): Promise<AxiosResponse<R>> => {
  return instance.post<R, AxiosResponse<R>, D>(route, data);
};

/**
 * Sends a put request to an API route with a configured Axios instance
 * @param instance Axios instance used to create data
 * @param route Route URI to get data from
 * @param data Request body for the API service
 * @returns Full axios response with data of type R
 */
export const put = <R, D>(instance: AxiosInstance, route: string, data: D): Promise<AxiosResponse<R>> => {
  return instance.put<R, AxiosResponse<R>, D>(route, data);
};

/**
 * Sends a patch data to an API route with a configured Axios instance
 * @param instance Axios instance used to create data
 * @param route Route URI to get data from
 * @param data Request body for the API service
 * @returns Full axios response with data of type R
 */
export const patch = <R, D>(instance: AxiosInstance, route: string, data: D): Promise<AxiosResponse<R>> => {
  return instance.patch<R, AxiosResponse<R>, D>(route, data);
};

/**
 * Sends a delete request to an API route with a configured Axios instance
 * @param instance Axios instance used to fetch the data
 * @param route Route URI to get data from
 * @returns Full axios response with data of type R
 */
export const httpDelete = <R = unknown>(instance: AxiosInstance, route: string): Promise<AxiosResponse<R>> => {
  return instance.delete<R>(route);
};
