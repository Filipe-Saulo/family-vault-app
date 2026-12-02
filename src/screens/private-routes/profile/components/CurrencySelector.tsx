import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import { useCurrencies } from '@/services/currency/list-currencies-service';
import { useUpdateUserCurrency } from '@/services/user/update-user-currency-service';
import { useUserCurrency } from '@/services/user/use-user-currency';

export function CurrencySelector() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const current = useUserCurrency();
  const { data: currencies } = useCurrencies();
  const { mutate: updateCurrency, isPending, error, reset } = useUpdateUserCurrency();
  const [pending, setPending] = useState<string | null>(null);

  const handleConfirm = () => {
    if (!pending) return;
    updateCurrency(pending, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['me'] });
        queryClient.invalidateQueries({ queryKey: ['dashboardSummary'] });
        queryClient.invalidateQueries({ queryKey: ['transactions'] });
        queryClient.invalidateQueries({ queryKey: ['charges'] });
        setPending(null);
      },
    });
  };

  return (
    <View className="gap-1.5">
      <Label>{t('currency.label')}</Label>
      <View className="flex-row flex-wrap gap-2">
        {(currencies ?? []).map((currency) => (
          <Button
            key={currency.code}
            variant={current === currency.code ? 'default' : 'outline'}
            accessibilityRole="button"
            accessibilityState={{ selected: current === currency.code }}
            onPress={() => {
              if (currency.code === current) return;
              reset();
              setPending(currency.code);
            }}>
            <Text>{currency.code}</Text>
          </Button>
        ))}
      </View>
      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => !open && setPending(null)}
        title={t('currency.confirmTitle', { currency: pending ?? '' })}
        description={t('currency.confirmDescription')}
        confirmLabel={t('currency.confirm')}
        confirmingLabel={t('currency.saving')}
        cancelLabel={t('common.cancel')}
        confirmVariant="default"
        isConfirming={isPending}
        errorMessage={error?.message}
        onConfirm={handleConfirm}
      />
    </View>
  );
}
