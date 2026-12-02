import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card, CardContent } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { formatCurrency } from '@/lib/format';

interface DashboardSummaryCardsProps {
  totalIncome: number;
  totalExpense: number;
  balance: number;
  currency?: string;
  approximate?: boolean;
}

export function DashboardSummaryCards({ totalIncome, totalExpense, balance, currency, approximate }: DashboardSummaryCardsProps) {
  const { t } = useTranslation();
  const money = (value: number) => `${approximate ? '≈ ' : ''}${formatCurrency(value, currency)}`;
  return (
    <View className="gap-3">
      <Card>
        <CardContent className="flex-row items-center justify-between">
          <Text variant="muted">{t('home.income')}</Text>
          <Text className="font-medium text-success">{money(totalIncome)}</Text>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="flex-row items-center justify-between">
          <Text variant="muted">{t('home.expenses')}</Text>
          <Text className="font-medium text-error">{money(totalExpense)}</Text>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="flex-row items-center justify-between">
          <Text variant="muted">{t('home.balance')}</Text>
          <Text className={balance >= 0 ? 'font-medium text-success' : 'font-medium text-error'}>
            {money(balance)}
          </Text>
        </CardContent>
      </Card>
    </View>
  );
}
