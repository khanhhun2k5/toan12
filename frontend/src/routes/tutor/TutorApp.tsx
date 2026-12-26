import { t, tMany } from '@toan12/shared';
import { lazy } from 'react';
import { Route, Routes } from 'react-router';
import { CalendarCheck, Lightning, ClipboardText, Books, Files, GearSix, House, UsersThree, Wallet } from '../../components/icons';
import { AppShell, type NavItem } from '../../components/AppShell';
import { PageSkeleton } from '../../components/ui';
import { RequireRole } from '../../lib/auth';
import { api } from '../../lib/api';
import { NotFoundPage } from '../common/pages';
import { Dashboard } from './Dashboard';
import { Questions } from './Questions';
import { Exams } from './Exams';
import { Homework } from './Homework';
import { Sessions } from './Sessions';
import { Students } from './Students';
import { Salary } from './Salary';
import { Settings } from './Settings';
import { TopSearch } from './TopSearch';

// Trang nặng (editor + TikZJax, trình chiếu, builder) tách chunk riêng
const QuestionEditor = lazy(() => import('./QuestionEditor'));
const ImportPage = lazy(() => import('./Import'));
const ExamBuilder = lazy(() => import('./ExamBuilder'));
const Present = lazy(() => import('./Present'));
const StudentDetail = lazy(() => import('./StudentDetail'));
const Result = lazy(() => import('../student/Result'));
const PrintExam = lazy(() => import('./PrintExam'));
const QuickAssign = lazy(() => import('./QuickAssign'));
const FeeReport = lazy(() => import('./FeeReport'));

// Năm mục chính theo việc hay làm; bốn trang về đề và bài nằm chung nhóm Bài tập; Cài đặt là icon ở góc phải.
const NAV: NavItem[] = [
  { to: '/t', label: t('Trang chủ'), icon: House, end: true, prefetch: (qc) => void qc.prefetchQuery({ queryKey: ['overview'], queryFn: api.stats.overview }) },
  { to: '/t/sessions', label: tMany('Buổi học'), icon: CalendarCheck },
  {
    to: 'bai-tap',
    label: t('Bài tập'),
    icon: ClipboardText,
    items: [
      { to: '/t/quick', label: t('Ra đề nhanh'), icon: Lightning, hint: t('Chọn chủ đề, tạo đề và giao luôn') },
      { to: '/t/homework', label: t('Bài đã giao'), icon: ClipboardText, hint: t('Ai đã nộp, ai quá hạn, xem điểm'), also: ['/t/result'] },
      { to: '/t/exams', label: t('Đề'), icon: Files, hint: t('Các đề và phiếu đã soạn'), prefetch: (qc) => void qc.prefetchQuery({ queryKey: ['exams', ''], queryFn: () => api.exams.list() }) },
      { to: '/t/questions', label: t('Câu hỏi'), icon: Books, hint: t('Ngân hàng câu, soạn và nhập'), also: ['/t/import'] },
    ],
  },
  { to: '/t/students', label: tMany('Học sinh'), icon: UsersThree, prefetch: (qc) => void qc.prefetchQuery({ queryKey: ['users'], queryFn: () => api.users.list() }) },
  { to: '/t/salary', label: t('Lương'), icon: Wallet, more: true },
  { to: '/t/settings', label: t('Cài đặt'), icon: GearSix, more: true, utility: true },
];

export default function TutorApp() {
  return (
    <Routes>
      <Route element={<RequireRole role="tutor" fallback={<PageSkeleton />} />}>
        {/* Chế độ trình chiếu: toàn màn hình, không có khung điều hướng */}
        <Route path="present/:examId" element={<Present />} />
        {/* Trang in / báo cáo: khổ A4, không khung điều hướng */}
        <Route path="print/:examId" element={<PrintExam />} />
        <Route path="report/:studentId/:month" element={<FeeReport />} />
        <Route element={<AppShell nav={NAV} roleLabel={t('Gia sư')} search={<TopSearch pages={NAV} />} />}>
          <Route index element={<Dashboard />} />
          <Route path="quick" element={<QuickAssign />} />
          <Route path="questions" element={<Questions />} />
          <Route path="questions/new" element={<QuestionEditor />} />
          <Route path="questions/:id" element={<QuestionEditor />} />
          <Route path="import" element={<ImportPage />} />
          <Route path="exams" element={<Exams />} />
          <Route path="exams/new" element={<ExamBuilder />} />
          <Route path="exams/:id" element={<ExamBuilder />} />
          <Route path="homework" element={<Homework />} />
          <Route path="result/:attemptId" element={<Result backTo="/t/homework" backLabel={t('Về bài đã giao')} celebrate={false} />} />
          <Route path="sessions" element={<Sessions />} />
          <Route path="students" element={<Students />} />
          <Route path="students/:id" element={<StudentDetail />} />
          <Route path="salary" element={<Salary />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
