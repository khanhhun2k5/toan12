// Mã QR nhận tiền của gia sư: tải ảnh lên, xem, đổi, gỡ. Ảnh được thu nhỏ ngay trên máy trước khi gửi.
import { t } from '@toan12/shared';
import { useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Async, Button, FormErrors, Skeleton } from '../components/ui';
import { ImageSquare, QrCode, Trash } from '../components/icons';
import { useToast } from '../components/Toast';

const MAX_SIDE = 900;
const MAX_CHARS = 700_000; // cùng giới hạn với máy chủ

/** Thu nhỏ và nén: PNG giữ nét vuông của mã; ảnh chụp quá nặng thì chuyển sang JPEG. */
async function readQr(file: File): Promise<string> {
  const bmp = await createImageBitmap(file).catch(() => {
    throw new Error(t('Không đọc được ảnh này. Thầy/cô chọn ảnh PNG, JPG hoặc WebP.'));
  });
  const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bmp.width * k));
  canvas.height = Math.max(1, Math.round(bmp.height * k));
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.imageSmoothingQuality = 'high';
  g.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  for (const url of [canvas.toDataURL('image/png'), canvas.toDataURL('image/jpeg', 0.9), canvas.toDataURL('image/jpeg', 0.7)]) if (url.length <= MAX_CHARS) return url;
  throw new Error(t('Ảnh quá nặng. Thầy/cô cắt gọn quanh mã QR rồi tải lại.'));
}

export function PaymentQrForm() {
  const qc = useQueryClient();
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const q = useQuery({ queryKey: ['payment-qr'], queryFn: api.settings.paymentQr });
  const save = useMutation({
    mutationFn: async (file: File | null) => api.settings.setPaymentQr(file && (await readQr(file))),
    onSuccess: (r) => {
      qc.setQueryData(['payment-qr'], r);
      void qc.invalidateQueries({ queryKey: ['fee-report'] });
      toast.success(r.image ? t('Đã lưu mã QR nhận tiền.') : t('Đã gỡ mã QR.'));
    },
  });
  return (
    <Async q={q} skeleton={<Skeleton className="h-32" />}>
      {({ image }) => (
        <div className="grid gap-3">
          <div className="flex items-center gap-4">
            <span className="flex size-32 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-white p-1">
              {image ? <img src={image} alt={t('Mã QR nhận tiền')} className="max-h-full max-w-full object-contain" /> : <QrCode size={56} className="text-neutral-400" aria-hidden />}
            </span>
            <div className="grid justify-items-start gap-2">
              <Button small variant={image ? 'secondary' : 'primary'} loading={save.isPending} onClick={() => input.current?.click()}>
                <ImageSquare size={18} aria-hidden /> {image ? t('Đổi ảnh') : t('Tải ảnh mã QR')}
              </Button>
              {image && (
                <Button small variant="ghost" disabled={save.isPending} onClick={() => save.mutate(null)}>
                  <Trash size={18} aria-hidden />{t(' Gỡ mã QR')}
                </Button>
              )}
              <p className="text-sm text-muted">{t('In ở cuối báo cáo gửi phụ huynh.')}</p>
            </div>
          </div>
          <input
            ref={input}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            aria-label={t('Ảnh mã QR nhận tiền')}
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = ''; // chọn lại đúng ảnh cũ vẫn chạy
              if (file) save.mutate(file);
            }}
          />
          <FormErrors error={save.error} />
        </div>
      )}
    </Async>
  );
}
