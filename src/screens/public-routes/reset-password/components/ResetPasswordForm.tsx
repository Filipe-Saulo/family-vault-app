import { Controller, type Control, type FieldErrors } from 'react-hook-form';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import { formatResendLabel } from '@/lib/resend-countdown';
import type { ResetPasswordRequestSchema } from '@/schemas/services/account/reset-password-request-schema';

interface ResetPasswordFormProps {
  control: Control<ResetPasswordRequestSchema>;
  errors: FieldErrors<ResetPasswordRequestSchema>;
  isSubmitting: boolean;
  onSubmit: () => void;
  onResend: () => void;
  isResending: boolean;
  resendRemaining: number;
  resendMessage?: string | null;
  apiError?: Error | null;
}

export function ResetPasswordForm({
  control,
  errors,
  isSubmitting,
  onSubmit,
  onResend,
  isResending,
  resendRemaining,
  resendMessage,
  apiError,
}: ResetPasswordFormProps) {
  const { t } = useTranslation();
  return (
    <View className="gap-4">
      {apiError && <Text className="text-center text-sm text-error">{apiError.message}</Text>}
      {resendMessage && <Text variant="muted" className="text-center text-sm">{resendMessage}</Text>}

      <View className="gap-1.5">
        <Label>{t('common.code')}</Label>
        <Controller
          control={control}
          name="code"
          render={({ field: { value, onChange, onBlur } }) => (
            <Input
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              keyboardType="number-pad"
              maxLength={6}
              placeholder="000000"
            />
          )}
        />
        {errors.code && <Text className="text-sm text-error">{errors.code.message}</Text>}
      </View>

      <View className="gap-1.5">
        <Label>{t('resetPassword.newPassword')}</Label>
        <Controller
          control={control}
          name="password"
          render={({ field: { value, onChange, onBlur } }) => (
            <Input secureTextEntry value={value} onChangeText={onChange} onBlur={onBlur} />
          )}
        />
        {errors.password && <Text className="text-sm text-error">{errors.password.message}</Text>}
      </View>

      <View className="gap-1.5">
        <Label>{t('resetPassword.confirmNewPassword')}</Label>
        <Controller
          control={control}
          name="passwordConfirm"
          render={({ field: { value, onChange, onBlur } }) => (
            <Input secureTextEntry value={value} onChangeText={onChange} onBlur={onBlur} />
          )}
        />
        {errors.passwordConfirm && (
          <Text className="text-sm text-error">{errors.passwordConfirm.message}</Text>
        )}
      </View>

      <Button onPress={onSubmit} disabled={isSubmitting}>
        <Text>{isSubmitting ? t('resetPassword.submitting') : t('resetPassword.submit')}</Text>
      </Button>

      <Button variant="outline" onPress={onResend} disabled={isResending || resendRemaining > 0}>
        <Text>{isResending ? t('resend.sending') : formatResendLabel(resendRemaining)}</Text>
      </Button>
    </View>
  );
}
