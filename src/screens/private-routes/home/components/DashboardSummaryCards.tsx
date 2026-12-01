import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card, CardContent } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { formatCurrency } from '@/lib/format';

interface DashboardSummaryCardsProps {
  totalIncome: number;
  totalExpense: number;
  balance: number;
}

export function DashboardSummaryCards({ totalIncome, totalExpense, balance }: DashboardSummaryCardsProps) {
  const { t } = useTranslation();
  return (
    <View className="gap-3">
      <Card>
        <CardContent className="flex-row items-center justify-between">
          <Text variant="muted">{t('home.income')}</Text>
          <Text className="font-medium text-success">{formatCurrency(totalIncome)}</Text>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="flex-row items-center justify-between">
          <Text variant="muted">{t('home.expenses')}</Text>
          <Text className="font-medium text-error">{formatCurrency(totalExpense)}</Text>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="flex-row items-center justify-between">
          <Text variant="muted">{t('home.balance')}</Text>
          <Text className={balance >= 0 ? 'font-medium text-success' : 'font-medium text-error'}>
            {formatCurrency(balance)}
          </Text>
        </CardContent>
      </Card>
    </View>
  );
}
