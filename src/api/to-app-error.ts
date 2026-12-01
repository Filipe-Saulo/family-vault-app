import { isAxiosError } from 'axios';

import { AppError } from '@/errors/AppError';
import { t } from '@/i18n';
import type { ApiResponse } from '@/types/entities/api-response';

export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;

  if (isAxiosError<ApiResponse<unknown>>(error)) {
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return new AppError(t('errors.timeout'));
    }
    if (!error.response) {
      return new AppError(t('errors.noConnection'));
    }
    if (error.response.status >= 500) {
      return new AppError(t('errors.server'));
    }
    if (error.response.data?.message) {
      return new AppError(error.response.data.message);
    }
    return new AppError(t('errors.generic'));
  }

  return new AppError(t('errors.unexpected'));
}
