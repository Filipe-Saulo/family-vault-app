import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { logout } from '@/lib/session';
import {
  changePasswordRequestSchema,
  type ChangePasswordRequestSchema,
} from '@/schemas/services/account/change-password-request-schema';
import { useChangePassword } from '@/services/account/change-password-service';
import { useNoticeStore } from '@/store/noticeStore';

import { ChangePasswordForm } from '../components/ChangePasswordForm';

export function ChangePasswordContainer() {
  const { t } = useTranslation();
  const { mutate, isPending, error } = useChangePassword();
  const showNotice = useNoticeStore((state) => state.showNotice);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ChangePasswordRequestSchema>({
    resolver: zodResolver(changePasswordRequestSchema),
    defaultValues: { currentPassword: '', password: '', passwordConfirm: '' },
  });

  const onSubmit = handleSubmit((values) => {
    mutate(values, {
      onSuccess: () => {
        // The API revoked every session: leave the private area and go back to login.
        logout();
        showNotice({ title: t('profile.passwordChangedTitle'), message: t('profile.passwordChangedMessage') });
      },
    });
  });

  return (
    <ChangePasswordForm control={control} errors={errors} isSubmitting={isPending} onSubmit={onSubmit} apiError={error} />
  );
}
