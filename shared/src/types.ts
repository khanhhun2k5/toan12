// Kiểu dữ liệu dùng chung giữa backend (Workers) và frontend (React).
// Đây là "hợp đồng API": đổi ở đây thì cả hai phía phải đổi theo.

export type Role = 'tutor' | 'parent' | 'student';

export interface User {
  id: string;
  role: Role;
  username: string;
  displayName: string;
  active: boolean;
  createdAt: string; // ISO
}

export interface StudentInfo extends User {
  role: 'student';
  school: string | null;
  note: string | null;
  parentIds: string[];
}

export interface ParentInfo extends User {
  role: 'parent';
  phone: string | null;
  childIds: string[];
}

// ---------- Câu hỏi ----------

export type QuestionType = 'mcq' | 'tf' | 'short';
export type Choice = 'A' | 'B' | 'C' | 'D';
export const CHOICES: readonly Choice[] = ['A', 'B', 'C', 'D'];

/** 1 Nhận biết, 2 Thông hiểu, 3 Vận dụng, 4 Vận dụng cao */
export type Level = 1 | 2 | 3 | 4;
export const LEVEL_LABELS: Record<Level, string> = {
  1: 'Nhận biết',
  2: 'Thông hiểu',
  3: 'Vận dụng',
  4: 'Vận dụng cao',
};

export const TYPE_LABELS: Record<QuestionType, string> = {
  mcq: 'Trắc nghiệm 4 phương án',
  tf: 'Đúng / Sai',
  short: 'Trả lời ngắn',
};

/** Đáp án đúng theo từng dạng. */
export type AnswerKey =
  | { type: 'mcq'; value: Choice }
  | { type: 'tf'; value: [boolean, boolean, boolean, boolean] }
  | { type: 'short'; value: string };

/** Câu trả lời của học sinh (null = bỏ trống). */
export type StudentAnswer =
  | { type: 'mcq'; value: Choice | null }
  | { type: 'tf'; value: [boolean | null, boolean | null, boolean | null, boolean | null] }
  | { type: 'short'; value: string | null };

/** Map hash(tikz code) -> chuỗi SVG đã render sẵn. */
export type FigureMap = Record<string, string>;

export interface QuestionInput {
  type: QuestionType;
  /** Nội dung dạng LaTeX: $...$, $$...$$, \begin{tikzpicture}...\end{tikzpicture} */
  content: string;
  /** mcq: 4 phương án A-D; tf: 4 mệnh đề a-d; short: [] */
  options: string[];
  answer: AnswerKey;
  solution: string;
  topic: string;
  /** Dạng bài (cấp dưới của chủ đề); '' nếu chưa phân loại */
  subtopic?: string;
  level: Level;
  tags: string[];
  figures: FigureMap;
}

export interface QuestionUsage {
  examId: string;
  title: string;
}

export interface Question extends QuestionInput {
  id: string;
  subtopic: string;
  createdAt: string;
  updatedAt: string;
  /** Các đề (chưa xoá) đang chứa câu này; chỉ có trong danh sách câu hỏi */
  usedIn?: QuestionUsage[];
}

export interface TopicInfo {
  topic: string;
  count: number;
  subtopics: { subtopic: string; count: number }[];
}

/** Câu hỏi gửi cho học sinh khi làm bài: KHÔNG có đáp án, lời giải. */
export interface QuestionForStudent {
  id: string;
  type: QuestionType;
  content: string;
  options: string[];
  figures: FigureMap;
  points: number;
}

// ---------- Đề ----------

export interface ExamQuestionRef {
  questionId: string;
  points: number;
}

export interface ExamInput {
  title: string;
  description: string;
  durationMin: number | null; // null = không giới hạn
  questions: ExamQuestionRef[];
}

export interface ExamSummary {
  id: string;
  title: string;
  description: string;
  durationMin: number | null;
  questionCount: number;
  maxScore: number;
  createdAt: string;
  updatedAt: string;
}

export interface Exam extends ExamSummary {
  questions: (ExamQuestionRef & { question: Question })[];
}

// ---------- Giao bài & làm bài ----------

export type AssignmentKind = 'homework' | 'classwork';

/**
 * pending: chưa làm, chưa quá hạn · in_progress: đang làm dở
 * submitted: nộp đúng hạn · late: nộp trễ · overdue: quá hạn chưa nộp
 */
export type AssignmentStatus = 'pending' | 'in_progress' | 'submitted' | 'late' | 'overdue';

export const STATUS_LABELS: Record<AssignmentStatus, string> = {
  pending: 'Chưa làm',
  in_progress: 'Đang làm',
  submitted: 'Đã nộp',
  late: 'Nộp trễ',
  overdue: 'Quá hạn',
};

export const ORAL_OUTCOMES = {
  independent: 'Tự làm được',
  prompted: 'Cần gợi ý',
  revisit: 'Cần ôn lại',
} as const;

export type OralOutcome = keyof typeof ORAL_OUTCOMES;

export interface OralReview {
  attemptId: string;
  examTitle: string;
  question: QuestionForStudent;
  questionNumber: number;
  outcome: OralOutcome | null;
}

export interface Assignment {
  oralReview: boolean;
  /** Học sinh được tạm dừng khi làm bài */
  allowPause: boolean;
  /** Bài đang được tạm dừng */
  paused: boolean;
  id: string;
  examId: string;
  examTitle: string;
  studentId: string;
  studentName: string;
  kind: AssignmentKind;
  assignedAt: string;
  dueAt: string | null;
  note: string | null;
  status: AssignmentStatus;
  attemptId: string | null;
  /** Điểm quy về thang 10, null nếu chưa nộp */
  score10: number | null;
  submittedAt: string | null;
  /** Số lần rời trang / thoát toàn màn hình / sao chép khi làm bài (0 nếu chưa làm) */
  integrityCount: number;
}

export interface QuestionResult {
  questionId: string;
  points: number; // điểm tối đa
  earned: number;
  correct: boolean; // đúng hoàn toàn
  /** tf: số mệnh đề đúng (0..4) */
  tfCorrectCount?: number;
}

export interface AttemptStart {
  attemptId: string;
  assignmentId: string;
  examTitle: string;
  durationMin: number | null;
  startedAt: string;
  /** Rỗng khi đang tạm dừng: đề được giấu để thời gian nghỉ không thành thời gian làm bài */
  questions: QuestionForStudent[];
  answers: Record<string, StudentAnswer>;
  questionCount: number;
  answeredCount: number;
  allowPause: boolean;
  /** Thời điểm bắt đầu tạm dừng, null nếu đang làm */
  pausedAt: string | null;
  /** Tổng thời gian đã tạm dừng (không tính lần đang diễn ra); cộng vào hạn giờ làm bài */
  pausedMs: number;
  pauseCount: number;
}

/** Bản in của một bài đã giao. Chỉ có đáp án + lời giải khi học sinh đã nộp (gia sư luôn có). */
export interface PrintableQuestion extends QuestionForStudent {
  answer?: AnswerKey;
  solution?: string;
}
export interface PrintableAssignment {
  assignmentId: string;
  studentId: string;
  examTitle: string;
  description: string;
  durationMin: number | null;
  studentName: string;
  kind: AssignmentKind;
  dueAt: string | null;
  hasAnswers: boolean;
  questions: PrintableQuestion[];
}

export interface AttemptResult {
  attemptId: string;
  assignmentId: string;
  examTitle: string;
  studentId: string;
  startedAt: string;
  submittedAt: string;
  /** Thời gian làm thực tế, đã trừ các lần tạm dừng */
  durationSec: number;
  pauseCount: number;
  pausedSec: number;
  score: number;
  maxScore: number;
  score10: number;
  results: QuestionResult[];
  /** Sau khi nộp mới gửi kèm đáp án + lời giải */
  questions: (QuestionForStudent & { answer: AnswerKey; solution: string; topic: string })[];
  answers: Record<string, StudentAnswer>;
  /** Phần thưởng mới mở khoá nhờ lần nộp này */
  newBadges: BadgeId[];
  xpGained: number;
  /** Nhật ký giám sát làm bài, chỉ gửi cho gia sư */
  integrity?: IntegrityReport;
}

// ---------- Giám sát làm bài ----------

export type IntegrityKind = 'hidden' | 'blur' | 'fullscreen_exit' | 'copy';

export const INTEGRITY_LABELS: Record<IntegrityKind, string> = {
  hidden: 'Rời tab / thu nhỏ trình duyệt',
  blur: 'Chuyển sang cửa sổ khác',
  fullscreen_exit: 'Thoát chế độ toàn màn hình',
  copy: 'Cố sao chép nội dung đề',
};

/** Sự kiện học sinh gửi lên. awayMs null = chưa quay lại hoặc không áp dụng. */
export interface IntegrityEventInput {
  id: string;
  kind: IntegrityKind;
  at: string;
  awayMs: number | null;
}

export interface IntegrityEvent {
  kind: IntegrityKind;
  at: string;
  awayMs: number | null;
}

export interface IntegrityReport {
  events: IntegrityEvent[];
  /** Số lần rời trang (hidden + blur) */
  leaveCount: number;
  /** Tổng thời gian rời trang đã biết (giây) */
  awaySec: number;
}

// ---------- Buổi học & lương ----------

export type SessionStatus = 'done' | 'cancelled';

export interface SessionInput {
  studentId: string;
  date: string; // YYYY-MM-DD
  startTime: string | null; // HH:MM
  durationMin: number;
  topic: string;
  content: string; // nội dung đã dạy
  tutorNote: string; // nhận xét gửi phụ huynh
  /** Mức độ tập trung / tinh thần 1..5 */
  rating: number | null;
  status: SessionStatus;
}

export interface SessionSheet {
  examId: string;
  title: string;
}

export interface Session extends SessionInput {
  id: string;
  studentName: string;
  fee: number; // VND, chốt tại thời điểm tạo
  createdAt: string;
  /** Phiếu học tập (làm trên lớp) */
  classSheet: SessionSheet | null;
  /** Phiếu bài tập (về nhà) */
  homeworkSheet: SessionSheet | null;
}

/** Báo cáo học phí tháng của một học sinh (gửi phụ huynh). */
export interface FeeReportSheet {
  kind: 'class' | 'homework';
  examId: string;
  title: string;
  /** Kết quả bài làm của học sinh nếu phiếu đã được giao online */
  status: AssignmentStatus | null;
  score10: number | null;
}

export interface FeeReportSession {
  id: string;
  date: string;
  startTime: string | null;
  durationMin: number;
  topic: string;
  content: string;
  tutorNote: string;
  status: SessionStatus;
  fee: number;
  sheets: FeeReportSheet[];
}

export interface FeeReportAssignment {
  examId: string;
  examTitle: string;
  kind: AssignmentKind;
  assignedAt: string;
  status: AssignmentStatus;
  score10: number | null;
}

export interface FeeReport {
  month: string;
  student: { id: string; name: string };
  feePerSession: number;
  paymentInfo: string;
  sessions: FeeReportSession[];
  /** Bài được giao trong tháng (cả bài không gắn với buổi) */
  assignments: FeeReportAssignment[];
  sessionsDone: number;
  totalAmount: number;
  paid: boolean;
  paidAt: string | null;
  /** Điểm trung bình (thang 10) các bài đã nộp trong tháng */
  averageScore: number | null;
}

export interface SalaryRow {
  studentId: string;
  studentName: string;
  sessions: number;
  amount: number;
  paid: boolean;
  paidAt: string | null;
}

export interface SalaryMonth {
  month: string; // YYYY-MM
  feePerSession: number;
  rows: SalaryRow[];
  totalSessions: number;
  totalAmount: number;
  paidAmount: number;
}

// ---------- Khích lệ ----------

export type BadgeId =
  | 'first_submit'
  | 'perfect_10'
  | 'streak_3'
  | 'streak_7'
  | 'ten_homeworks'
  | 'early_bird'
  | 'comeback'
  | 'tf_master'
  | 'short_sniper';

export interface Praise {
  id: string;
  studentId: string;
  message: string;
  sticker: string; // id sticker (star, rocket, medal, heart, fire)
  createdAt: string;
}

export interface Progress {
  studentId: string;
  xp: number;
  level: number;
  xpToNext: number;
  /** Số bài về nhà liên tiếp nộp đúng hạn */
  streak: number;
  badges: { id: BadgeId; earnedAt: string }[];
  praises: Praise[];
}

// ---------- Thống kê ----------

export interface StudentStats {
  studentId: string;
  studentName: string;
  /** Điểm từng bài theo thời gian (thang 10) */
  timeline: { attemptId: string; date: string; title: string; score10: number; kind: AssignmentKind }[];
  /** Tỉ lệ điểm đạt theo dạng câu (0..1) */
  byType: { type: QuestionType; earned: number; max: number }[];
  /** Tỉ lệ theo chủ đề (0..1) */
  byTopic: { topic: string; earned: number; max: number; count: number }[];
  homework: Record<AssignmentStatus, number>;
  /** Theo tháng: số buổi học, điểm TB */
  monthly: { month: string; sessions: number; avgScore10: number | null; homeworkOnTime: number; homeworkTotal: number }[];
}

export interface TutorOverview {
  studentCount: number;
  parentCount: number;
  questionCount: number;
  examCount: number;
  pendingHomework: number;
  overdueHomework: number;
  sessionsThisMonth: number;
  incomeThisMonth: number;
  recentSubmissions: Assignment[];
}

// ---------- API chung ----------

export interface ApiError {
  error: string; // thông điệp tiếng Việt hiển thị được cho người dùng
  code?: string;
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
