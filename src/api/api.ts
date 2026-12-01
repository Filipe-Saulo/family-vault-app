import { AxiosError, create, isAxiosError, type InternalAxiosRequestConfig } from 'axios';

import { getLanguage } from '@/i18n';
import { authStoreHelpers } from '@/store/authStore';
import type { ApiResponse } from '@/types/entities/api-response';

// Endpoints an expired/invalid access token can hit directly - never trigger
// the refresh flow for these, or a failed login would loop into a refresh attempt.
const PUBLIC_ROUTES = ['/register', '/register/code','/app/login', '/app/google', '/app/refreshtoken', '/password/forgot', '/password/reset', '/logout'];

type RetryableRequestConfig = InternalAxiosRequestConfig & { _retry?: boolean };

// Set EXPO_PUBLIC_API_URL in .env.local (gitignored; see .env.example). On a
// physical device use the machine's LAN IP - localhost from the phone means the
// phone itself. Expo inlines EXPO_PUBLIC_* at bundle time, so restart the bundler
// after changing it.
const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:5090/api';

export const api = create({
  baseURL: API_URL,
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  // The API answers messages, e-mails and SMS in this language.
  config.headers['Accept-Language'] = getLanguage();
  const token = authStoreHelpers.getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let isRefreshing = false;
let failedQueue: {
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}[] = [];

function processQueue(error: unknown, token: string | null) {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error || !token) reject(error);
    else resolve(token);
  });
  failedQueue = [];
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;
    const requestUrl = originalRequest?.url ?? '';
    const isPublicRoute = PUBLIC_ROUTES.some((route) => requestUrl.includes(route));

    if (!originalRequest || error.response?.status !== 401 || isPublicRoute || originalRequest._retry) {
      return Promise.reject(error);
    }

    // The request left with an older token than the current one: a refresh already
    // finished meanwhile, so just replay it with the current token (no second refresh).
    const sentAuthorization = originalRequest.headers?.Authorization;
    const currentToken = authStoreHelpers.getToken();
    if (currentToken && sentAuthorization && sentAuthorization !== `Bearer ${currentToken}`) {
      originalRequest._retry = true;
      originalRequest.headers.Authorization = `Bearer ${currentToken}`;
      return api(originalRequest);
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({
          resolve: (token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            resolve(api(originalRequest));
          },
          reject,
        });
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      const expiredToken = authStoreHelpers.getToken();
      const refreshToken = authStoreHelpers.getRefreshToken();
      if (!refreshToken) {
        throw new Error('Refresh token não encontrado.');
      }

      // AccountController reads the (expired) access token from the Authorization
      // header and the refresh token from the body - see app/refreshtoken.
      const { data } = await api.post<ApiResponse<{ token: string; refreshToken: string }>>(
        '/app/refreshtoken',
        { refreshToken },
        { headers: { Authorization: `Bearer ${expiredToken}` } }
      );

      authStoreHelpers.updateTokens(data.data);
      processQueue(null, data.data.token);

      originalRequest.headers.Authorization = `Bearer ${data.data.token}`;
      return api(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError, null);
      // Only a 4xx answer (e.g. 401) means the session is dead. Network errors, timeouts
      // and 5xx (API down, gateway during a deploy) keep the user logged in so the next
      // call can try the refresh again.
      const status = isAxiosError(refreshError) ? refreshError.response?.status : undefined;
      const sessionIsDead =
        !isAxiosError(refreshError) || (status !== undefined && status >= 400 && status < 500);
      if (sessionIsDead) {
        authStoreHelpers.clearAuthData();
      }
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);
