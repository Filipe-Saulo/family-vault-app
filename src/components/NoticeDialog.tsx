import { Image } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Text } from '@/components/ui/text';
import { useNoticeStore } from '@/store/noticeStore';

const logo = require('../../assets/logo.png');

/** The app's own take on Alert.alert with a single OK, so the message keeps the app's look. */
export function NoticeDialog() {
  const { t } = useTranslation();
  const notice = useNoticeStore((state) => state.notice);
  const closeNotice = useNoticeStore((state) => state.closeNotice);

  return (
    <Dialog
      open={notice !== null}
      onOpenChange={(open) => {
        if (!open) closeNotice();
      }}>
      <DialogContent>
        <Image source={logo} className="h-16 w-16 self-center" accessibilityIgnoresInvertColors />
        <DialogHeader>
          <DialogTitle className="text-center">{notice?.title}</DialogTitle>
          <DialogDescription className="text-center">{notice?.message}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button onPress={closeNotice}>
            <Text>{t('common.ok')}</Text>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
