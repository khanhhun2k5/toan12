// Client API duy nhất của frontend. Mọi lời gọi mạng đi qua đây.
import { t, tMsg } from '@toan12/shared';
import type {
  AssignmentKind,
  OralOutcome,
  OralReview,
  AssignmentStatus,
  Assignment,
  AttemptResult,
  AttemptStart,
  PrintableAssignment,
  Exam,
  ExamInput,
  ExamSummary,
  FeeReport,
  IntegrityEventInput,
  Paged,
  ParentInfo,
  Praise,
  Progress,
  Question,
  QuestionInput,
  QuestionType,
  SalaryHistory,
  SalaryMonth,
  Session,
  SessionInput,
  TeachingDay,
  StudentAnswer,
  StudentInfo,
  LearningData,
  TopicInfo,
  TutorOverview,
  User,
} from '@toan12/shared';

export const DEFAULT_ERROR = t('Có lỗi kết nối, vui lòng thử lại.');

export class ApiError extends Error {
  status: number;
  errors?: string[];
  code?: string;
  /** Toàn bộ body lỗi (vd: 409 kèm attemptId) */
  body?: Record<string, unknown>;
  constructor(status: number, message: string, extra: { errors?: string[]; code?: string; body?: Record<string, unknown> } = {}) {
    super(tMsg(message) || DEFAULT_ERROR);
    this.name = 'ApiError';
    this.status = status;
    this.errors = extra.errors?.map(tMsg);
    this.code = extra.code;
    this.body = extra.body;
  }
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
interface Opts {
  /** 401 không tự chuyển về /login (dùng cho /auth/me, /auth/login) */
  noAuthRedirect?: boolean;
  /** Cho phép gửi khi đóng tab */
  keepalive?: boolean;
  signal?: AbortSignal;
}

let unauthorizedHandler: (() => void) | null = null;
/** main.tsx đăng ký: xoá cache user và chuyển về /login khi gặp 401. */
export function setUnauthorizedHandler(fn: () => void) {
  unauthorizedHandler = fn;
}

async function request<T>(method: Method, path: string, body?: unknown, opts: Opts = {}): Promise<T> {
  const headers: Record<string, string> = {};
  const write = method !== 'GET';
  if (write) {
    headers['Content-Type'] = 'application/json';
    headers['X-Requested-With'] = 'fetch';
  }
  let res: Response;
  try {
    res = await fetch('/api' + path, {
      method,
      headers,
      credentials: 'same-origin',
      body: write && body !== undefined ? JSON.stringify(body) : undefined,
      keepalive: opts.keepalive,
      signal: opts.signal,
    });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    throw new ApiError(0, DEFAULT_ERROR);
  }
  let data: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }
  if (!res.ok) {
    const d = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
    const msg = typeof d.error === 'string' && d.error ? d.error : DEFAULT_ERROR;
    if (res.status === 401 && !opts.noAuthRedirect) unauthorizedHandler?.();
    throw new ApiError(res.status, msg, {
      errors: Array.isArray(d.errors) ? (d.errors as string[]) : undefined,
      code: typeof d.code === 'string' ? d.code : undefined,
      body: d,
    });
  }
  return data as T;
}

function qs(params?: Record<string, string | number | boolean | null | undefined>): string {
  if (!params) return '';
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '') continue;
    u.set(k, String(v));
  }
  const s = u.toString();
  return s ? '?' + s : '';
}

const get = <T>(p: string, o?: Opts) => request<T>('GET', p, undefined, o);
const post = <T>(p: string, b?: unknown, o?: Opts) => request<T>('POST', p, b ?? {}, o);
const put = <T>(p: string, b?: unknown, o?: Opts) => request<T>('PUT', p, b ?? {}, o);
const patch = <T>(p: string, b?: unknown, o?: Opts) => request<T>('PATCH', p, b ?? {}, o);
const del = <T>(p: string, o?: Opts) => request<T>('DELETE', p, undefined, o);

// ---------- Kiểu phụ ----------

export interface QuestionListParams {
  q?: string;
  type?: QuestionType | '';
  topic?: string;
  /** undefined = mọi dạng; '~' = câu chưa phân dạng */
  subtopic?: string;
  usage?: 'used' | 'unused' | '';
  notDoneBy?: string;
  /** Chỉ các câu của một đề, theo thứ tự trong đề */
  examId?: string;
  level?: number | '';
  page?: number;
  pageSize?: number;
}
export interface CreateUserInput {
  role: 'student' | 'parent';
  username: string;
  password: string;
  displayName: string;
  school?: string;
  note?: string;
  phone?: string;
  childIds?: string[];
}
export interface UpdateUserInput {
  displayName?: string;
  active?: boolean;
  school?: string;
  note?: string;
  phone?: string;
  childIds?: string[];
}
export interface ParentChild extends StudentInfo {
  progress: Progress;
  lastScore10: number | null;
  pendingHomework: number;
}
export type PraiseSticker = 'star' | 'rocket' | 'medal' | 'heart' | 'fire';
export interface AssignInput {
  oralReview?: boolean;
  allowPause?: boolean;
  examId: string;
  studentIds: string[];
  kind: AssignmentKind;
  dueAt: string | null;
  note?: string;
}

export interface AppSettings {
  feePerSession: number;
  /** Ngân hàng, số tài khoản, chủ tài khoản: in trên báo cáo học phí */
  paymentInfo: string;
  /** Lịch dạy cố định hằng tuần */
  teachingDays: TeachingDay[];
}
export interface SheetRef {
  sessionId: string;
}
export interface AutoSheetInput {
  sheet?: SheetRef;
  title: string;
  topic: string;
  subtopic?: string;
  level?: number | null;
  studentId?: string;
  durationMin?: number | null;
  counts: { mcq: number; tf: number; short: number };
}
export interface SuggestInput {
  topic: string;
  subtopic?: string;
  level?: number | null;
  /** Ưu tiên câu chưa giao cho các em này */
  studentIds: string[];
  counts: { mcq: number; tf: number; short: number };
  /** Câu không được chọn lại (đang có trong đề) */
  exclude?: string[];
}
export interface AiGenerateInput {
  topic: string;
  subtopic: string;
  level: number;
  counts: { mcq: number; tf: number; short: number };
  notes: string;
}

export const api = {
  auth: {
    setupStatus: () => get<{ needsSetup: boolean }>('/auth/setup-status', { noAuthRedirect: true }),
    setup: (b: { token: string; username: string; password: string; displayName: string }) =>
      post<{ user: User }>('/auth/setup', b, { noAuthRedirect: true }),
    login: (b: { username: string; password: string }) => post<{ user: User }>('/auth/login', b, { noAuthRedirect: true }),
    logout: () => post<{ ok: true }>('/auth/logout', {}, { noAuthRedirect: true }),
    me: () => get<{ user: User }>('/auth/me', { noAuthRedirect: true }),
    changePassword: (b: { oldPassword: string; newPassword: string }) => put<{ ok: true }>('/auth/password', b),
  },
  users: {
    list: (role?: 'student' | 'parent') => get<{ students?: StudentInfo[]; parents?: ParentInfo[] }>('/users' + qs({ role })),
    students: async () => (await get<{ students?: StudentInfo[] }>('/users?role=student')).students ?? [],
    parents: async () => (await get<{ parents?: ParentInfo[] }>('/users?role=parent')).parents ?? [],
    create: (b: CreateUserInput) => post<{ user: StudentInfo | ParentInfo }>('/users', b),
    update: (id: string, b: UpdateUserInput) => patch<{ user: StudentInfo | ParentInfo }>(`/users/${id}`, b),
    /** Số dữ liệu sẽ mất nếu xoá người này */
    usage: (id: string) => get<{ usage: { assignments: number; submitted: number; sessions: number; praises: number } }>(`/users/${id}/usage`),
    remove: (id: string) => del<{ ok: true }>(`/users/${id}`),
    resetPassword: (id: string, password: string) => post<{ ok: true }>(`/users/${id}/reset-password`, { password }),
  },
  questions: {
    list: (p: QuestionListParams = {}) => get<Paged<Question>>('/questions' + qs({ ...p })),
    topics: () => get<{ topics: TopicInfo[] }>('/questions/topics'),
    get: (id: string) => get<{ question: Question }>(`/questions/${id}`),
    create: (b: QuestionInput) => post<{ question: Question }>('/questions', b),
    bulk: (questions: QuestionInput[]) => post<{ created: Question[] }>('/questions/bulk', { questions }),
    update: (id: string, b: QuestionInput) => put<{ question: Question }>(`/questions/${id}`, b),
    remove: (id: string) => del<{ ok: true }>(`/questions/${id}`),
  },
  exams: {
    list: (q?: string) => get<{ exams: ExamSummary[] }>('/exams' + qs({ q })),
    get: (id: string) => get<{ exam: Exam }>(`/exams/${id}`),
    /** sheet: gắn luôn đề vừa tạo vào buổi học (cùng một transaction) */
    create: (b: ExamInput & { sheet?: SheetRef }) => post<{ exam: Exam }>('/exams', b),
    update: (id: string, b: ExamInput) => put<{ exam: Exam }>(`/exams/${id}`, b),
    remove: (id: string) => del<{ ok: true }>(`/exams/${id}`),
    /** Chỉ gợi ý câu, không tạo đề */
    suggest: (b: SuggestInput) => post<{ questions: Question[]; shortage: Partial<Record<QuestionType, number>>; reusedIds: string[] }>('/exams/suggest', b),
    auto: (b: AutoSheetInput) => post<{ exam: Exam; shortage: Record<QuestionType, number>; reused: number }>('/exams/auto', b),
  },
  ai: {
    status: () => get<{ configured: boolean; model: string; used: number; limit: number }>('/ai/status'),
    generate: (b: AiGenerateInput) => post<{ questions: QuestionInput[]; dropped: number }>('/ai/generate', b),
  },
  oralReviews: {
    list: (studentId: string) => get<{ reviews: OralReview[] }>(`/oral-reviews/student/${studentId}`),
    record: (attemptId: string, outcome: OralOutcome) => put<{ ok: true }>(`/oral-reviews/${attemptId}`, { outcome }),
  },
  assignments: {
    create: (b: AssignInput) => post<{ assignments: Assignment[] }>('/assignments', b),
    list: (p: { studentId?: string; examId?: string; status?: AssignmentStatus | ''; kind?: AssignmentKind | '' } = {}) =>
      get<{ assignments: Assignment[] }>('/assignments' + qs(p)),
    remove: (id: string) => del<{ ok: true }>(`/assignments/${id}`),
    update: (id: string, b: { dueAt?: string | null; allowPause?: boolean }) => patch<{ assignment: Assignment }>(`/assignments/${id}`, b),
    printable: (id: string) => get<PrintableAssignment>(`/assignments/${id}/print`),
    start: (id: string) => post<AttemptStart>(`/assignments/${id}/start`),
  },
  attempts: {
    saveAnswers: (id: string, answers: Record<string, StudentAnswer>, keepalive = false) =>
      put<{ ok: true; savedAt: string }>(`/attempts/${id}/answers`, { answers }, { keepalive }),
    pause: (id: string, answers: Record<string, StudentAnswer>) => post<AttemptStart>(`/attempts/${id}/pause`, { answers }),
    resume: (id: string) => post<AttemptStart>(`/attempts/${id}/resume`),
    submit: (id: string, answers: Record<string, StudentAnswer>) => post<AttemptResult>(`/attempts/${id}/submit`, { answers }),
    get: (id: string) => get<AttemptResult>(`/attempts/${id}`),
    events: (id: string, events: IntegrityEventInput[], keepalive = false) =>
      post<{ ok: true; accepted: string[] }>(`/attempts/${id}/events`, { events }, { keepalive }),
  },
  sessions: {
    list: (p: { studentId?: string; month?: string } = {}) => get<{ sessions: Session[] }>('/sessions' + qs(p)),
    create: (b: SessionInput) => post<{ session: Session }>('/sessions', b),
    update: (id: string, b: SessionInput) => put<{ session: Session }>(`/sessions/${id}`, b),
    remove: (id: string) => del<{ ok: true }>(`/sessions/${id}`),
    get: (id: string) => get<{ session: Session }>(`/sessions/${id}`),
    addSheets: (id: string, examIds: string[]) => post<{ session: Session }>(`/sessions/${id}/sheets`, { examIds }),
    removeSheet: (id: string, examId: string) => del<{ session: Session }>(`/sessions/${id}/sheets/${examId}`),
  },
  salary: {
    month: (month: string) => get<SalaryMonth>('/salary' + qs({ month })),
    student: (id: string, month: string) => get<SalaryMonth>(`/salary/student/${id}` + qs({ month })),
    history: (months = 12) => get<SalaryHistory>('/salary/history' + qs({ months })),
    setPaid: (b: { studentId: string; month: string; paid: boolean }) => put<SalaryMonth>('/salary/payments', b),
    report: (studentId: string, month: string) => get<FeeReport>('/salary/report' + qs({ studentId, month })),
  },
  settings: {
    get: () => get<AppSettings>('/settings'),
    update: (b: Partial<AppSettings>) => put<AppSettings>('/settings', b),
    /** Ảnh mã QR nhận tiền (data URL), null = chưa có / gỡ */
    paymentQr: () => get<{ image: string | null }>('/settings/payment-qr'),
    setPaymentQr: (image: string | null) => put<{ image: string | null }>('/settings/payment-qr', { image }),
  },
  praises: {
    create: (b: { studentId: string; message: string; sticker: PraiseSticker }) => post<{ praise: Praise }>('/praises', b),
  },
  progress: (studentId: string) => get<Progress>(`/progress/${studentId}`),
  stats: {
    student: (id: string) => get<LearningData>(`/stats/student/${id}`),
    overview: () => get<TutorOverview>('/stats/overview'),
  },
  parentChildren: () => get<{ children: ParentChild[] }>('/parent/children'),
};
