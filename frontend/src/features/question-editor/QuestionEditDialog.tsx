// Sửa một câu ngay tại chỗ (trong đề, khi ra đề nhanh, khi xem trước câu nhập/AI), không phải rời trang.
import { t } from '@toan12/shared';
import { useState } from 'react';
import type { QuestionInput } from '@toan12/shared';
import { Button, FormErrors } from '../../components/ui';
import { ConfirmDialog, Dialog } from '../../components/Dialog';
import { QuestionForm, useQuestionForm } from './QuestionForm';

interface Props {
  initial: QuestionInput;
  title: string;
  /** Lưu ý hiển thị trên đầu, vd: câu đang dùng ở đề khác */
  notice?: string;
  onClose: () => void;
  /** Ném lỗi để giữ hộp thoại mở và hiện lỗi */
  onSave: (q: QuestionInput) => Promise<void> | void;
}

export default function QuestionEditDialog({ initial, title, notice, onClose, onSave }: Props) {
  const form = useQuestionForm(initial);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const save = async () => {
    const v = form.validate();
    if (!v.ok) return setError({ errors: v.errors });
    setBusy(true);
    setError(null);
    try {
      await onSave(v.value);
      onClose();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };
  const close = () => (form.dirty ? setLeaving(true) : onClose());

  return (
    <>
      <Dialog
        open
        wide
        onClose={close}
        title={title}
        footer={
          <>
            {form.missingFigures > 0 && <p className="mr-auto self-center text-sm text-warn">{t('Còn {0} hình chưa render', form.missingFigures)}</p>}
            <Button variant="secondary" onClick={close}>
              {t('Huỷ')}
            </Button>
            <Button onClick={() => void save()} loading={busy}>
              {t('Lưu câu hỏi')}
            </Button>
          </>
        }
      >
        {notice && <p className="rounded-xl bg-warn-soft px-3.5 py-2.5 text-sm text-ink">{notice}</p>}
        <FormErrors error={error} />
        <QuestionForm form={form} meta />
      </Dialog>
      <ConfirmDialog open={leaving} onClose={() => setLeaving(false)} onConfirm={onClose} danger title={t('Bỏ các thay đổi?')} confirmLabel={t('Bỏ thay đổi')} cancelLabel={t('Sửa tiếp')} message={t('Câu này đã sửa nhưng chưa lưu.')} />
    </>
  );
}
