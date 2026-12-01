import { Controller, useWatch, type Control, type FieldErrors } from 'react-hook-form';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ChannelToggle } from '@/components/ChannelToggle';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PhoneField } from '@/components/ui/phone-field';
import { Text } from '@/components/ui/text';
import type { VerificationMethod } from '@/schemas/services/account/contact-issues';
import type { ForgotPasswordRequestSchema } from '@/schemas/services/account/forgot-password-request-schema';

interface ForgotPasswordFormProps {
  control: Control<ForgotPasswordRequestSchema>;
  errors: FieldErrors<ForgotPasswordRequestSchema>;
  isSubmitting: boolean;
  onSubmit: () => void;
  onMethodChange: (method: VerificationMethod) => void;
  apiError?: Error | null;
}

export function ForgotPasswordForm({
  control,
  errors,
  isSubmitting,
  onSubmit,
  onMethodChange,
  apiError,
}: ForgotPasswordFormProps) {
  const { t } = useTranslation();
  const method = useWatch({ control, name: 'method' });

  return (
    <View className="gap-4">
      <Text variant="muted">
        {t('forgotPassword.intro')}
      </Text>

      {apiError && <Text className="text-center text-sm text-error">{apiError.message}</Text>}

      <ChannelToggle method={method} onChange={onMethodChange} />

      {method === 'email' ? (
        <View className="gap-1.5">
          <Label>{t('common.email')}</Label>
          <Controller
            control={control}
            name="email"
            render={({ field: { value, onChange, onBlur } }) => (
              <Input
                placeholder={t('common.emailPlaceholder')}
                autoCapitalize="none"
                keyboardType="email-address"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
              />
            )}
          />
          {errors.email && <Text className="text-sm text-error">{errors.email.message}</Text>}
        </View>
      ) : (
        <View className="gap-1.5">
          <Label>{t('common.phone')}</Label>
          <Controller
            control={control}
            name="phone"
            render={({ field: { value, onChange, onBlur } }) => (
              <PhoneField value={value ?? ''} onChange={onChange} onBlur={onBlur} placeholder={t('common.phonePlaceholder')} />
            )}
          />
          {errors.phone && <Text className="text-sm text-error">{errors.phone.message}</Text>}
        </View>
      )}

      <Button onPress={onSubmit} disabled={isSubmitting}>
        <Text>{isSubmitting ? t('common.sending') : t('forgotPassword.submit')}</Text>
      </Button>
    </View>
  );
}
