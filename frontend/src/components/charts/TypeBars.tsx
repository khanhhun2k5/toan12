import type { QuestionType, StudentStats } from '@toan12/shared';
import { fmtScore } from '../../lib/format';
import { HBars } from './HBars';

const SHORT_LABEL: Record<QuestionType, string> = { mcq: 'Trắc nghiệm', tf: 'Đúng / Sai', short: 'Trả lời ngắn' };

/** Tỉ lệ điểm đạt theo dạng câu */
export function TypeBars({ byType }: { byType: StudentStats['byType'] }) {
  const rows = byType
    .filter((t) => t.max > 0)
    .map((t) => ({ label: SHORT_LABEL[t.type], ratio: t.earned / t.max, detail: `${fmtScore(t.earned)}/${fmtScore(t.max)} điểm` }));
  return (
    <HBars
      rows={rows}
      label="Tỉ lệ đạt theo dạng câu"
      caption="Tỉ lệ điểm đạt theo dạng câu"
      emptyTitle="Chưa có dữ liệu theo dạng câu"
      emptyHint="Làm và nộp bài để xem em mạnh dạng câu nào."
    />
  );
}
