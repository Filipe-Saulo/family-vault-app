import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import { useMutation } from '@tanstack/react-query';
import { isAxiosError } from 'axios';

import { api } from '@/api/api';
import { toAppError } from '@/api/to-app-error';
import { AppError } from '@/errors/AppError';
import { t } from '@/i18n';
import type { ApiResponse } from '@/types/entities/api-response';
import type { AuthResponse } from '@/types/entities/auth';

// The native SDK issues the idToken for the *web* client ID (family-vault-signin-web);
// that is the `aud` the API checks in GoogleSignIn:ClientIds. Set it in .env.local.
const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;

let configured = false;

function ensureConfigured() {
  if (!WEB_CLIENT_ID) {
    throw new AppError(t('errors.googleNotConfigured'));
  }
  if (!configured) {
    GoogleSignin.configure({ webClientId: WEB_CLIENT_ID });
    configured = true;
  }
}

async function getGoogleIdToken(): Promise<string | null> {
  ensureConfigured();
  let alreadyInProgress = false;
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const response = await GoogleSignin.signIn();
    if (!isSuccessResponse(response)) return null; // user closed the account picker
    if (!response.data.idToken) {
      throw new AppError(t('errors.googleLoginFailed'));
    }
    return response.data.idToken;
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (isErrorWithCode(error)) {
      if (error.code === statusCodes.SIGN_IN_CANCELLED) return null;
      if (error.code === statusCodes.IN_PROGRESS) {
        alreadyInProgress = true;
        return null;
      }
      if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        throw new AppError(t('errors.playServices'));
      }
    }
    throw new AppError(t('errors.googleLoginFailed'));
  } finally {
    // Forget the Google account on the device so the next login shows the account picker again;
    // the app session lives in our own tokens, not in the Google SDK. Not while another sign-in
    // is still running, or it would cut that one short.
    if (!alreadyInProgress) GoogleSignin.signOut().catch(() => undefined);
  }
}

async function googleLogin() {
  const idToken = await getGoogleIdToken();
  if (!idToken) return null;

  try {
    const { data } = await api.post<ApiResponse<AuthResponse>>('/app/google', { idToken });
    if (!data.data.refreshToken) {
      throw new AppError(t('errors.loginFailed'));
    }
    return { ...data.data, refreshToken: data.data.refreshToken };
  } catch (error) {
    // toAppError turns every 5xx into a generic message; these two have a meaning of their own here.
    if (isAxiosError<ApiResponse<unknown>>(error)) {
      if (error.response?.status === 503) throw new AppError(t('errors.googleNotConfigured'));
      if (error.response?.status === 429) {
        throw new AppError(t('errors.googleRateLimit'));
      }
    }
    throw toAppError(error);
  }
}

export function useGoogleLogin() {
  return useMutation({
    mutationFn: googleLogin,
  });
}
