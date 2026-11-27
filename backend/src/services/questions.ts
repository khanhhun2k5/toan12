// Câu hỏi: map dòng DB <-> kiểu shared, dựng cột `plain` cho tìm kiếm FTS5.
import { searchNormalize, toPlainText, type Question, type QuestionInput } from '@toan12/shared';
import { parseJson, type Row } from '../lib/db';

/** plain = searchNormalize(nội dung + phương án + lời giải + chủ đề + thẻ) đã bỏ LaTeX. */
export function buildPlain(q: QuestionInput): string {
  return searchNormalize(
    [toPlainText(q.content), ...q.options.map(toPlainText), toPlainText(q.solution), q.topic, q.subtopic ?? '', q.tags.join(' ')].join(' '),
  );
}

export function rowToQuestion(r: Row): Question {
  const tags = typeof r.tags === 'string' && r.tags ? r.tags.split(',').filter(Boolean) : [];
  return {
    id: r.id as string,
    type: r.type as Question['type'],
    content: r.content as string,
    options: parseJson<string[]>(r.options, []),
    answer: parseJson<Question['answer']>(r.answer, { type: 'short', value: '' }),
    solution: r.solution as string,
    topic: r.topic as string,
    subtopic: (r.subtopic as string | undefined) ?? '',
    level: Number(r.level) as Question['level'],
    tags,
    figures: parseJson<Question['figures']>(r.figures, {}),
    createdAt: r.created_at as string,
    updatedAt: r.updated_at as string,
  };
}

/** Giá trị cột theo thứ tự INSERT_COLS. */
export const INSERT_COLS = [
  'id', 'type', 'content', 'options', 'answer', 'solution', 'figures', 'topic', 'subtopic', 'level', 'tags', 'plain', 'created_at', 'updated_at',
];

export function insertValues(id: string, q: QuestionInput, now: string): unknown[] {
  return [
    id,
    q.type,
    q.content,
    JSON.stringify(q.options),
    JSON.stringify(q.answer),
    q.solution,
    JSON.stringify(q.figures),
    q.topic,
    q.subtopic ?? '',
    q.level,
    q.tags.join(','),
    buildPlain(q),
    now,
    now,
  ];
}
