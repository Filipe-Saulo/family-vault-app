import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Keyboard, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import { useCategoryPurposes } from '@/services/category-purpose/list-category-purposes-service';
import { useCreateCategory } from '@/services/category/create-category-service';
import type { Category } from '@/types/entities/category';
import { PurposeCode } from '@/types/enums/purpose-code';

interface NewCategoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (category: Category) => void;
}

/** Creates an expense category without leaving the bill review (confirming a bill only takes expense categories). */
export function NewCategoryDialog({ open, onOpenChange, onCreated }: NewCategoryDialogProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [description, setDescription] = useState('');
  const { data: purposes, isLoading: isLoadingPurposes } = useCategoryPurposes(true);
  const { mutate: createCategory, isPending, error, reset } = useCreateCategory();
  const expensePurpose = purposes?.find((purpose) => purpose.code === PurposeCode.Expense);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Edge-to-edge (SDK 57): the window does not shrink with the keyboard, and the dialog stays centered on the whole
  // screen, with its buttons behind the keyboard. The bottom margin centers it in the space above the keyboard.
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (event) => setKeyboardHeight(event.endCoordinates.height));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  // Every way of closing (cancel, backdrop, back button, success) passes here: clear it so the next open starts clean.
  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setDescription('');
      reset();
    }
    onOpenChange(next);
  };

  const onSubmit = () => {
    if (!expensePurpose || !description.trim()) return;
    createCategory(
      { description: description.trim(), categoryPurposeId: expensePurpose.categoryPurposeId },
      {
        onSuccess: async (category) => {
          // The review only selects categories it can see: wait for the lookup to bring the new one first.
          setIsRefreshing(true);
          try {
            await queryClient.refetchQueries({ queryKey: ['categories', 'lookup'] });
          } finally {
            setIsRefreshing(false);
          }
          queryClient.invalidateQueries({ queryKey: ['categories'] });
          onCreated(category);
          handleOpenChange(false);
        },
      }
    );
  };

  const isSaving = isPending || isRefreshing;
  const purposeMissing = !isLoadingPurposes && !expensePurpose;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent style={{ marginBottom: keyboardHeight }}>
        <DialogHeader>
          <DialogTitle>{t('categories.new')}</DialogTitle>
          <DialogDescription>{t('categories.newDescription')}</DialogDescription>
        </DialogHeader>
        <View className="gap-1.5">
          <Label nativeID="new-category-description-label">{t('categories.description')}</Label>
          <Input
            value={description}
            onChangeText={setDescription}
            placeholder={t('categories.newPlaceholder')}
            aria-labelledby="new-category-description-label"
            autoFocus
            onSubmitEditing={onSubmit}
            returnKeyType="done"
          />
        </View>
        {purposeMissing && (
          <Text className="text-center text-sm text-error">{t('categories.purposeFailed')}</Text>
        )}
        {error && <Text className="text-center text-sm text-error">{error.message}</Text>}
        <DialogFooter>
          {/* The footer is column-reverse on phones: the first button ends up at the bottom. */}
          <DialogClose asChild>
            <Button variant="outline" disabled={isSaving}>
              <Text>{t('common.cancel')}</Text>
            </Button>
          </DialogClose>
          <Button onPress={onSubmit} disabled={isSaving || !description.trim() || !expensePurpose}>
            <Text>{isSaving ? t('mcpTokens.creating') : t('categories.create')}</Text>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
