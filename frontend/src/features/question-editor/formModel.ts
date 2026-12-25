// Trạng thái form soạn câu và cách đổi qua lại với QuestionInput gửi lên máy chủ.
import type { AnswerKey, FigureMap, Level, QuestionInput, QuestionType } from '@toan12/shared';

export interface QuestionFormState {
  type: QuestionType;
  content: string;
  options: string[];
  mcq: 'A' | 'B' | 'C' | 'D';
  tf: boolean[];
  short: string;
  solution: string;
  topic: string;
  subtopic: string;
  level: Level;
  tags: string;
  figures: FigureMap;
}

export const blankForm = (): QuestionFormState => ({ type: 'mcq', content: '', options: ['', '', '', ''], mcq: 'A', tf: [false, false, false, false], short: '', solution: '', topic: '', subtopic: '', level: 2, tags: '', figures: {} });

export function toFormState(q: QuestionInput): QuestionFormState {
  const f = blankForm();
  f.type = q.type;
  f.content = q.content;
  f.options = q.options.length === 4 ? [...q.options] : ['', '', '', ''];
  if (q.answer.type === 'mcq') f.mcq = q.answer.value;
  if (q.answer.type === 'tf') f.tf = [...q.answer.value];
  if (q.answer.type === 'short') f.short = q.answer.value;
  f.solution = q.solution;
  f.topic = q.topic;
  f.subtopic = q.subtopic ?? '';
  f.level = q.level;
  f.tags = q.tags.join(', ');
  f.figures = { ...q.figures };
  return f;
}

function toAnswer(f: QuestionFormState): AnswerKey {
  if (f.type === 'mcq') return { type: 'mcq', value: f.mcq };
  if (f.type === 'tf') return { type: 'tf', value: [!!f.tf[0], !!f.tf[1], !!f.tf[2], !!f.tf[3]] };
  return { type: 'short', value: f.short.trim() };
}

export function toQuestionInput(f: QuestionFormState, keepHashes: Set<string>): QuestionInput {
  const figures: FigureMap = {};
  for (const [k, v] of Object.entries(f.figures)) if (keepHashes.has(k)) figures[k] = v;
  return {
    type: f.type,
    content: f.content,
    options: f.type === 'short' ? [] : f.options,
    answer: toAnswer(f),
    solution: f.solution,
    topic: f.topic.trim(),
    subtopic: f.subtopic.trim(),
    level: f.level,
    tags: f.tags.split(',').map((t) => t.trim()).filter(Boolean),
    figures,
  };
}
