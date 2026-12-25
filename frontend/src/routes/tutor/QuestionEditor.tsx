// Trang soạn / sửa một câu hỏi: form bên trái, xem trước như học sinh thấy bên phải.
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Question, QuestionInput } from '@toan12/shared';
import { api } from '../../lib/api';
import { useUnsavedGuard } from '../../lib/unsaved';
import { Async, Button, FormErrors, PageHeader, PageSkeleton } from '../../components/ui';
import { ConfirmDialog } from '../../components/Dialog';
import { useToast } from '../../components/Toast';
import { QuestionForm, QuestionPreview, useQuestionForm } from '../../features/question-editor/QuestionForm';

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
      toast.success('Đã lưu câu hỏi.');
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
      window.scrollTo({ top: 0, behavior: 'smooth' });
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
    <div>
      <PageHeader
        title={question ? 'Sửa câu hỏi' : 'Soạn câu hỏi mới'}
        actions={
          <>
            <Button variant="secondary" onClick={() => navigate('/t/questions')}>
              Huỷ
            </Button>
            <Button onClick={() => submit()} loading={save.isPending}>
              Lưu câu hỏi
            </Button>
          </>
        }
      />
      {errors && (
        <div className="mb-4">
          <FormErrors error={{ errors }} />
        </div>
      )}
      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <QuestionForm form={form} />
        <div className="min-w-0 lg:sticky lg:top-20">
          <QuestionPreview form={form} />
        </div>
      </div>
      <ConfirmDialog
        open={warnFigs}
        onClose={() => setWarnFigs(false)}
        onConfirm={() => submit(true)}
        loading={save.isPending}
        title="Còn hình chưa render"
        confirmLabel="Vẫn lưu"
        cancelLabel="Quay lại sửa"
        message={`Có ${form.missingFigures} hình TikZ chưa được render. Học sinh sẽ chỉ thấy khung "Hình chưa được render". Thầy/cô có muốn lưu luôn không?`}
      />
      {guard.dialog}
    </div>
  );
}
