import { Controller, type Control, type FieldErrors } from 'react-hook-form';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import type { UpdateUserRequestSchema } from '@/schemas/services/user/update-user-request-schema';

interface ProfileEditFormProps {
  control: Control<UpdateUserRequestSchema>;
  errors: FieldErrors<UpdateUserRequestSchema>;
  onSubmit: () => void;
  isSubmitting: boolean;
  apiError?: Error | null;
  successMessage?: string | null;
}

export function ProfileEditForm({
  control,
  errors,
  onSubmit,
  isSubmitting,
  apiError,
  successMessage,
}: ProfileEditFormProps) {
  const { t } = useTranslation();
  return (
    <View className="gap-4">
      {apiError && <Text className="text-center text-sm text-error">{apiError.message}</Text>}
      {successMessage && <Text className="text-center text-sm text-success">{successMessage}</Text>}

      <View className="gap-1.5">
        <Label>{t('register.firstName')}</Label>
        <Controller
          control={control}
          name="firstName"
          render={({ field: { value, onChange, onBlur } }) => (
            <Input value={value} onChangeText={onChange} onBlur={onBlur} />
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
            <Input value={value} onChangeText={onChange} onBlur={onBlur} />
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
            />
          )}
        />
        {errors.age && <Text className="text-sm text-error">{errors.age.message}</Text>}
      </View>

      <Button onPress={onSubmit} disabled={isSubmitting}>
        <Text>{isSubmitting ? t('common.saving') : t('common.save')}</Text>
      </Button>
    </View>
  );
}
