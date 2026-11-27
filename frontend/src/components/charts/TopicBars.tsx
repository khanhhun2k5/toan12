import type { StudentStats } from '@toan12/shared';
import { fmtScore } from '../../lib/format';
import { HBars } from './HBars';

/** Tỉ lệ đạt theo chủ đề, sắp tăng dần (chủ đề yếu lên đầu), tối đa 8 */
export function TopicBars({ byTopic }: { byTopic: StudentStats['byTopic'] }) {
  const rows = byTopic
    .filter((t) => t.max > 0)
    .map((t) => ({ label: t.topic || 'Chưa phân loại', ratio: t.earned / t.max, detail: `${t.count} câu, ${fmtScore(t.earned)}/${fmtScore(t.max)} điểm` }))
    .sort((a, b) => a.ratio - b.ratio)
    .slice(0, 8);
  return (
    <HBars
      rows={rows}
      label="Tỉ lệ đạt theo chủ đề, chủ đề yếu nhất ở trên"
      caption="Tỉ lệ điểm đạt theo chủ đề"
      emptyTitle="Chưa có dữ liệu theo chủ đề"
      emptyHint="Sau vài bài được chấm, các chủ đề cần ôn sẽ hiện ở đây."
    />
  );
}
