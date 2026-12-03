import { Dialog } from '@/components/ui/dialog';
import { ErrorState } from '@/components/ErrorState';
import { TourTarget } from '@/components/tour/TourTarget';
import { formatDateOnlyBR, getMonthRange } from '@/lib/month-range';
import { useDashboardSummary } from '@/services/dashboard/get-dashboard-summary-service';
import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { DashboardCategoryBreakdown } from '../components/DashboardCategoryBreakdown';
import { DashboardFilterButton } from '../components/DashboardFilterButton';
import { DashboardFilterDialog, type DashboardFilterMode } from '../components/DashboardFilterDialog';
import { DashboardSummaryCards } from '../components/DashboardSummaryCards';

type AppliedFilter =
  | { mode: 'month'; offset: number }
  | { mode: 'range'; startDate: string; endDate: string };

export function DashboardContainer() {
  // Re-renders on language change: the month label is formatted outside React.
  useTranslation();
  const [filter, setFilter] = useState<AppliedFilter>({ mode: 'month', offset: 0 });
  const [dialogOpen, setDialogOpen] = useState(false);

  const [draftMode, setDraftMode] = useState<DashboardFilterMode>('month');
  const [draftOffset, setDraftOffset] = useState(0);
  const [draftStartDate, setDraftStartDate] = useState('');
  const [draftEndDate, setDraftEndDate] = useState('');

  const openDialog = () => {
    setDraftMode(filter.mode);
    setDraftOffset(filter.mode === 'month' ? filter.offset : 0);
    setDraftStartDate(filter.mode === 'range' ? filter.startDate : '');
    setDraftEndDate(filter.mode === 'range' ? filter.endDate : '');
    setDialogOpen(true);
  };

  const applyFilter = () => {
    setFilter(
      draftMode === 'month'
        ? { mode: 'month', offset: draftOffset }
        : { mode: 'range', startDate: draftStartDate, endDate: draftEndDate }
    );
    setDialogOpen(false);
  };

  const range =
    filter.mode === 'month'
      ? getMonthRange(filter.offset)
      : {
          startDate: filter.startDate,
          endDate: filter.endDate,
          label: `${formatDateOnlyBR(filter.startDate)} – ${formatDateOnlyBR(filter.endDate)}`,
        };

  const { data, isLoading, isError, error, refetch, isPlaceholderData } = useDashboardSummary({
    startDate: range.startDate,
    endDate: range.endDate,
  });

  return (
    <View className="gap-4">
      <TourTarget id="homePeriod">
        <DashboardFilterButton label={range.label} onPress={openDialog} />
      </TourTarget>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DashboardFilterDialog
          mode={draftMode}
          onModeChange={setDraftMode}
          offset={draftOffset}
          onOffsetChange={setDraftOffset}
          offsetLabel={getMonthRange(draftOffset).label}
          startDate={draftStartDate}
          endDate={draftEndDate}
          onStartDateChange={setDraftStartDate}
          onEndDateChange={setDraftEndDate}
          onApply={applyFilter}
        />
      </Dialog>

      {isError ? (
        <ErrorState message={error.message} onRetry={() => refetch()} />
      ) : isLoading || !data ? (
        <View className="items-center justify-center py-8">
          <ActivityIndicator />
        </View>
      ) : (
        <View>
          {/* Changing the period keeps the previous numbers on screen until the new ones arrive: faded, with a
              spinner laid over them so the cards don't move. */}
          <TourTarget id="homeDashboard" className="gap-4" style={isPlaceholderData ? { opacity: 0.4 } : undefined}>
            <DashboardSummaryCards
              totalIncome={data.totalIncome}
              totalExpense={data.totalExpense}
              balance={data.balance}
              currency={data.currency}
              approximate={data.approximate}
            />
            <DashboardCategoryBreakdown
              byCategory={data.byCategory}
              currency={data.currency}
              approximate={data.approximate}
            />
          </TourTarget>
          {isPlaceholderData && (
            <View pointerEvents="none" className="absolute inset-x-0 top-8 items-center">
              <ActivityIndicator />
            </View>
          )}
        </View>
      )}
    </View>
  );
}
