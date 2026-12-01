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
import type { RegisterRequestSchema } from '@/schemas/services/account/register-request-schema';

interface RegisterFormProps {
  control: Control<RegisterRequestSchema>;
  errors: FieldErrors<RegisterRequestSchema>;
  isSubmitting: boolean;
  onSubmit: () => void;
  onMethodChange: (method: VerificationMethod) => void;
  apiError?: Error | null;
}

export function RegisterForm({ control, errors, isSubmitting, onSubmit, onMethodChange, apiError }: RegisterFormProps) {
  const { t } = useTranslation();
  const method = useWatch({ control, name: 'method' });

  return (
    <View className="gap-4">
      {apiError && <Text className="text-center text-sm text-error">{apiError.message}</Text>}

      <View className="gap-1.5">
        <Label>{t('register.firstName')}</Label>
        <Controller
          control={control}
          name="firstName"
          render={({ field: { value, onChange, onBlur } }) => (
            <Input placeholder={t('register.firstNamePlaceholder')} value={value} onChangeText={onChange} onBlur={onBlur} />
          )}
        />
        {errors.firstName && <Text className="text-sm text-error">{errors.firstName.message}</Text>}
      </View>

      <View className="gap-1.5">
        <Label>{t('register.lastName')}</Label>
        <Controller
          control={control}
          name="lastName"
          render={({ field: { value, onChange, onBlur } }) => (
            <Input placeholder={t('register.lastNamePlaceholder')} value={value} onChangeText={onChange} onBlur={onBlur} />
          )}
        />
        {errors.lastName && <Text className="text-sm text-error">{errors.lastName.message}</Text>}
      </View>

      <View className="gap-1.5">
        <Label>{t('register.age')}</Label>
        <Controller
          control={control}
          name="age"
          render={({ field: { value, onChange, onBlur } }) => (
            <Input
              value={value === undefined ? '' : String(value)}
              onChangeText={(text) => {
                const digits = text.replace(/\D/g, '');
                onChange(digits ? Number(digits) : undefined);
              }}
              onBlur={onBlur}
              keyboardType="number-pad"
              maxLength={3}
              placeholder="Ex: 30"
            />
          )}
        />
        {errors.age && <Text className="text-sm text-error">{errors.age.message}</Text>}
      </View>

      <View className="gap-1.5">
        <Label>{t('register.receiveCodeBy')}</Label>
        <ChannelToggle method={method} onChange={onMethodChange} />
      </View>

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
            name="phoneNumber"
            render={({ field: { value, onChange, onBlur } }) => (
              <PhoneField value={value ?? ''} onChange={onChange} onBlur={onBlur} placeholder={t('common.phonePlaceholder')} />
            )}
          />
          {errors.phoneNumber && <Text className="text-sm text-error">{errors.phoneNumber.message}</Text>}
        </View>
      )}

      <View className="gap-1.5">
        <Label>{t('common.password')}</Label>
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
        <Label>{t('register.confirmPassword')}</Label>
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
        <Text>{isSubmitting ? t('common.sending') : t('common.continue')}</Text>
      </Button>
    </View>
  );
}
