import { useQueryClient } from '@tanstack/react-query';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { useCallback, useEffect, useRef, useState } from 'react';
import { t } from '@/i18n';

import { ACCEPTED_DOCUMENT_TYPES, prepareUploadFile, type PickedAsset } from '@/lib/charge-upload-file';
import { useUploadStatus } from '@/services/charge/get-upload-status-service';
import { useUploadCharge } from '@/services/charge/upload-charge-service';

export type UploadSource = 'file' | 'camera' | 'library';

// Safety net only: the API reports the document state, so polling normally ends well before this. If it is reached
// (e.g. without an AI key on the API the document waits indefinitely), the panel stops polling.
const POLL_LIMIT_MS = 2 * 60 * 1000;

// JPEG at 0.7 keeps a phone photo well under the API's 10 MB limit.
const IMAGE_QUALITY = 0.7;

async function pickAsset(source: UploadSource): Promise<PickedAsset | { error: string } | null> {
  if (source === 'file') {
    const result = await DocumentPicker.getDocumentAsync({
      type: ACCEPTED_DOCUMENT_TYPES,
      copyToCacheDirectory: true,
    });
    if (result.canceled) return null;
    const asset = result.assets[0];
    return { uri: asset.uri, name: asset.name, mimeType: asset.mimeType, size: asset.size };
  }

  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      return { error: t('chargeUpload.cameraPermission') };
    }
  }

  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    quality: IMAGE_QUALITY,
    preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
  };
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled) return null;
  const asset = result.assets[0];
  return { uri: asset.uri, name: asset.fileName, mimeType: asset.mimeType, size: asset.fileSize };
}

export function useChargeUpload() {
  const queryClient = useQueryClient();
  const [pickError, setPickError] = useState<string | null>(null);
  const [documentId, setDocumentId] = useState<number | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [source, setSource] = useState<UploadSource | null>(null);

  const { mutate: uploadFile, reset: resetUpload, isPending: isUploading, error: uploadError } = useUploadCharge();
  const status = useUploadStatus(documentId, documentId !== null && !timedOut);
  const statusKind = status.data?.kind;

  useEffect(() => {
    if (documentId === null) return;
    const timer = setTimeout(() => setTimedOut(true), POLL_LIMIT_MS);
    return () => clearTimeout(timer);
  }, [documentId]);

  // The document left processing: refresh the lists so the new bill (or failure) shows up.
  useEffect(() => {
    if (statusKind && statusKind !== 'processing') {
      queryClient.invalidateQueries({ queryKey: ['charges', 'list'] });
      queryClient.invalidateQueries({ queryKey: ['charges', 'failures'] });
    }
  }, [statusKind, queryClient]);

  const clear = useCallback(() => {
    setPickError(null);
    setDocumentId(null);
    setSource(null);
    setTimedOut(false);
    resetUpload();
  }, [resetUpload]);

  // A bill that was "ready" and then turns up as handled was confirmed or dismissed by the user right after the
  // upload (handling it refreshes every charges query, this status included). That is not a re-upload of a handled
  // file, so the panel closes instead of saying "já foi enviado"; the list shows the confirmation notice.
  const previousStatusKind = useRef(statusKind);
  useEffect(() => {
    const previous = previousStatusKind.current;
    previousStatusKind.current = statusKind;
    if (previous === 'ready' && statusKind === 'already-handled') clear();
  }, [statusKind, clear]);

  const start = useCallback(
    async (source: UploadSource) => {
      clear();
      let picked: Awaited<ReturnType<typeof pickAsset>>;
      try {
        picked = await pickAsset(source);
      } catch {
        setPickError(t('chargeUpload.openFailed'));
        return;
      }
      if (!picked) return;
      if ('error' in picked) {
        setPickError(picked.error);
        return;
      }
      const prepared = prepareUploadFile(picked);
      if ('error' in prepared) {
        setPickError(prepared.error);
        return;
      }
      uploadFile(prepared.file, {
        onSuccess: (result) => {
          setSource(source);
          setDocumentId(result.documentId);
        },
      });
    },
    [clear, uploadFile]
  );

  return {
    start,
    clear,
    isUploading,
    errorMessage: pickError ?? uploadError?.message ?? null,
    documentId,
    source,
    status: status.data,
    statusErrorMessage: status.isError && !status.data ? status.error.message : null,
    retryStatus: () => status.refetch(),
    timedOut,
  };
}
