import React, { useEffect, useState, useRef } from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { UploadCloud, File as FileIcon, X, CheckCircle2 } from 'lucide-react';
import { Button } from './Button';
import { useTranslation } from 'react-i18next';

export interface FileUploadProps {
  onUpload: (files: File[]) => void | Promise<void>;
  accept?: string;
  multiple?: boolean;
  maxSizeMb?: number;
  loading?: boolean;
  loadingLabel?: string;
  className?: string;
}

export const FileUpload: React.FC<FileUploadProps> = ({
  onUpload,
  accept = 'image/jpeg,image/png,image/webp',
  multiple = false,
  maxSizeMb = 10,
  loading = false,
  loadingLabel,
  className,
}) => {
  const { t } = useTranslation();
  const [isDragOver, setIsDragOver] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<Array<string | null>>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const uploadInFlight = useRef(false);
  const busy = loading || uploading;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrls = useRef(new Set<string>());

  useEffect(() => {
    const urls = previewUrls.current;
    return () => { urls.forEach((url) => URL.revokeObjectURL(url)); urls.clear(); };
  }, []);

  const releasePreview = (url: string | null | undefined) => {
    if (url && previewUrls.current.delete(url)) URL.revokeObjectURL(url);
  };

  const handleFiles = (incoming: FileList | null) => {
    if (!incoming) return;
    setErrorMessage(null);
    const valid: File[] = [];
    const newPreviews: Array<string | null> = [];

    Array.from(incoming).forEach((file) => {
      if (file.size > maxSizeMb * 1024 * 1024) {
        setErrorMessage(t('media.fileTooLarge', { name: file.name, size: maxSizeMb }));
        return;
      }
      valid.push(file);
      const preview = file.type.startsWith('image/') ? URL.createObjectURL(file) : null;
      if (preview) previewUrls.current.add(preview);
      newPreviews.push(preview);
    });

    if (multiple) {
      setSelectedFiles((prev) => [...prev, ...valid]);
      setPreviews((prev) => [...prev, ...newPreviews]);
    } else if (valid.length > 0) {
      previews.forEach(releasePreview);
      newPreviews.slice(1).forEach(releasePreview);
      setSelectedFiles([valid[0]]);
      setPreviews(newPreviews.slice(0, 1));
    }
  };

  const handleRemove = (index: number) => {
    releasePreview(previews[index]);
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
    setPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleConfirmUpload = async () => {
    if (selectedFiles.length === 0 || busy || uploadInFlight.current) return;
    uploadInFlight.current = true;
    setUploading(true);
    setErrorMessage(null);
    try {
      await onUpload(selectedFiles);
      previews.forEach(releasePreview);
      setSelectedFiles([]);
      setPreviews([]);
    } catch {
      setErrorMessage(t('media.fileUploadFailed'));
    } finally {
      uploadInFlight.current = false;
      setUploading(false);
    }
  };

  return (
    <div className={twMerge('w-full space-y-4', className)}>
      <div
        role="button"
        tabIndex={busy ? -1 : 0}
        aria-disabled={busy}
        aria-label={t('media.chooseFiles')}
        onKeyDown={(event) => {
          if (!busy && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!busy) setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragOver(false);
          if (!busy) handleFiles(e.dataTransfer.files);
        }}
        onClick={() => { if (!busy) fileInputRef.current?.click(); }}
        className={clsx(
          'flex flex-col items-center justify-center p-6 sm:p-8 rounded-[var(--radius-card)] border-2 border-dashed transition-all cursor-pointer text-center',
          isDragOver
            ? 'border-primary-500 bg-primary-50/50 dark:bg-primary-950/20'
            : 'border-app bg-surface/60 hover:bg-surface hover:border-primary-400',
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          disabled={busy}
          onChange={(e) => { handleFiles(e.target.files); e.currentTarget.value = ''; }}
          className="hidden"
        />
        <div className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-input)] bg-primary-50 dark:bg-primary-950/40 text-primary-600 dark:text-primary-400 mb-3 shadow-xs">
          <UploadCloud size={24} />
        </div>
        <p className="text-sm font-semibold text-app">
          {t('media.chooseOrDropFiles')}
        </p>
        <p className="text-xs text-muted mt-1">
          {t('media.fileSizeLimit', { size: maxSizeMb })}
        </p>
      </div>

      {errorMessage && (
        <p role="alert" className="text-xs text-red-500 font-medium animate-fade-in">{errorMessage}</p>
      )}

      {selectedFiles.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-xs font-semibold text-app">{t('media.filesSelected', { count: selectedFiles.length })}</h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {selectedFiles.map((file, idx) => (
              <div
                key={`${file.name}-${idx}`}
                className="relative group rounded-[var(--radius-input)] border border-app bg-surface p-2 flex flex-col items-center text-center overflow-hidden"
              >
                {previews[idx] ? (
                  <img
                    src={previews[idx]}
                    alt={file.name}
                    className="h-20 w-full object-contain rounded-[var(--radius-input)] mb-2 bg-surface-muted"
                  />
                ) : (
                  <div className="h-20 w-full flex items-center justify-center bg-gray-100 dark:bg-white/5 rounded-[var(--radius-input)] mb-2 text-muted">
                    <FileIcon size={24} />
                  </div>
                )}
                <span className="text-[11px] font-medium text-app truncate w-full">{file.name}</span>
                <span className="text-[10px] text-muted">{t('media.fileSize', { size: (file.size / 1024 / 1024).toFixed(2) })}</span>
                <Button variant="ghost"
                  type="button"
                  aria-label={t('media.removeSelectedFile', { name: file.name })}
                  disabled={busy}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemove(idx);
                  }}
                  className="absolute top-1.5 right-1.5 p-1 rounded-[var(--radius-input)] bg-black/60 hover:bg-black text-white transition-colors"
                >
                  <X size={12} />
                </Button>
              </div>
            ))}
          </div>
          <div className="flex justify-end pt-2">
            <Button
              variant="primary"
              size="sm"
              onClick={handleConfirmUpload}
              loading={busy}
              icon={<CheckCircle2 size={14} />}
              loadingLabel={loadingLabel}
            >
              {t('media.uploadSelectedFiles', { count: selectedFiles.length })}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
