// Trang soạn / sửa một câu hỏi: phân loại ở dải trái, form ở giữa, xem trước như học sinh thấy bên phải.
import { t } from '@toan12/shared';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Question, QuestionInput } from '@toan12/shared';
import { PencilSimpleLine } from '../../components/icons';
import { api } from '../../lib/api';
import { useUnsavedGuard } from '../../lib/unsaved';
import { Async, Button, Card, FormErrors, PageSkeleton } from '../../components/ui';
import { Page } from '../../components/layout';
import { ConfirmDialog } from '../../components/Dialog';
import { useToast } from '../../components/Toast';
import { QuestionForm, QuestionMeta, QuestionPreview, useQuestionForm } from '../../features/question-editor/QuestionForm';

export default function QuestionEditor() {
  const { id } = useParams();
  const q = useQuery({ queryKey: ['question', id], queryFn: () => api.questions.get(id!), enabled: !!id });
  if (!id) return <Editor key="new" />;
  return (
    <Async q={q} skeleton={<PageSkeleton />}>
      {(d) => <Editor key={id} question={d.question} />}
    </Async>
  );
}

function Editor({ question }: { question?: Question }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const form = useQuestionForm(question);
  const [errors, setErrors] = useState<string[] | null>(null);
  const [warnFigs, setWarnFigs] = useState(false);
  const guard = useUnsavedGuard(form.dirty);

  const save = useMutation({
    mutationFn: (input: QuestionInput) => (question ? api.questions.update(question.id, input) : api.questions.create(input)),
    onSuccess: () => {
      toast.success(t('Đã lưu câu hỏi.'));
      for (const key of ['questions', 'question', 'question-topics', 'exam']) void qc.invalidateQueries({ queryKey: [key] });
      guard.release();
      navigate('/t/questions');
    },
    onError: (e: Error & { errors?: string[] }) => setErrors(e.errors?.length ? e.errors : [e.message]),
  });

  const submit = (force = false) => {
    const v = form.validate();
    if (!v.ok) {
      setErrors(v.errors);
      return;
    }
    if (!force && form.missingFigures) {
      setWarnFigs(true);
      return;
    }
    setErrors(null);
    setWarnFigs(false);
    save.mutate(v.value);
  };

  return (
    <Page
      icon={PencilSimpleLine}
      title={question ? t('Sửa câu hỏi') : t('Soạn câu hỏi mới')}
      stickyActions
      actions={
        <>
          <Button small variant="secondary" onClick={() => navigate('/t/questions')}>
            {t('Huỷ')}
          </Button>
          <Button small onClick={() => submit()} loading={save.isPending}>
            {t('Lưu câu hỏi')}
          </Button>
        </>
      }
    >
      {errors && <FormErrors error={{ errors }} />}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 fit:min-h-0 fit:flex-1 fit:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <Card className="flex min-w-0 flex-col fit:min-h-0">
          <QuestionForm form={form} />
        </Card>
        <div className="flex min-w-0 flex-col gap-3 fit:min-h-0">
          <Card className="grid shrink-0 grid-cols-2 gap-2.5">
            <QuestionMeta form={form} />
          </Card>
          <QuestionPreview form={form} />
        </div>
      </div>
      <ConfirmDialog
        open={warnFigs}
        onClose={() => setWarnFigs(false)}
        onConfirm={() => submit(true)}
        loading={save.isPending}
        title={t('Còn hình chưa render')}
        confirmLabel={t('Vẫn lưu')}
        cancelLabel={t('Quay lại sửa')}
        message={t('Có {0} hình TikZ chưa được render. Học sinh sẽ chỉ thấy khung "Hình chưa được render". Gia sư có muốn lưu luôn không?', form.missingFigures)}
      />
      {guard.dialog}
    </Page>
  );
}
