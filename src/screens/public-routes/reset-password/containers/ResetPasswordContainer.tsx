import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { useResendCountdown } from '@/lib/resend-countdown';
import type { PublicRoutes } from '@/navigation/public-routes/publicRoutes';
import {
  resetPasswordRequestSchema,
  type ResetPasswordRequestSchema,
} from '@/schemas/services/account/reset-password-request-schema';
import { useForgotPassword } from '@/services/account/forgot-password-service';
import { useResetPassword } from '@/services/account/reset-password-service';
import { useNoticeStore } from '@/store/noticeStore';

import { ResetPasswordForm } from '../components/ResetPasswordForm';

export function ResetPasswordContainer() {
  const { t } = useTranslation();
  const navigation = useNavigation<NativeStackNavigationProp<PublicRoutes>>();
  const { phone, email, sentAt } = useRoute<RouteProp<PublicRoutes, 'resetPassword'>>().params;
  const { remaining, restart } = useResendCountdown(sentAt);
  const showNotice = useNoticeStore((state) => state.showNotice);
  const { mutate, isPending, error, reset: resetMutation } = useResetPassword();
  const { mutate: resend, isPending: isResending, error: resendError } = useForgotPassword();
  const [resendMessage, setResendMessage] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordRequestSchema>({
    resolver: zodResolver(resetPasswordRequestSchema),
    defaultValues: { code: '', password: '', passwordConfirm: '' },
  });

  const onSubmit = handleSubmit((values) => {
    setResendMessage(null);
    mutate(
      { ...values, phone, email },
      {
        onSuccess: () => {
          navigation.navigate('login');
          showNotice({ title: t('resetPassword.doneTitle'), message: t('resetPassword.doneMessage') });
        },
      }
    );
  });

  const onResend = () => {
    resetMutation();
    setResendMessage(null);
    resend(
      email ? { method: 'email', email } : { method: 'sms', phone },
      {
        onSuccess: () => {
          restart();
          setResendMessage(t('resetPassword.codeSent'));
        },
      }
    );
  };

  return (
    <ResetPasswordForm
      control={control}
      errors={errors}
      isSubmitting={isPending}
      onSubmit={onSubmit}
      onResend={onResend}
      isResending={isResending}
      resendRemaining={remaining}
      resendMessage={resendMessage}
      apiError={error ?? resendError}
    />
  );
}
