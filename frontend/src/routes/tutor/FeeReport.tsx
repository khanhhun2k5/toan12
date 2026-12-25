// Báo cáo học phí tháng gửi phụ huynh: buổi học, ngày, nội dung, phiếu + kết quả, tiền từng buổi, tổng tiền,
// thông tin chuyển khoản. Xuất ảnh PNG (gửi Zalo) hoặc in / lưu PDF.
// Khối báo cáo dùng màu cố định (nền trắng) để ảnh và bản in giống nhau ở cả chế độ sáng lẫn tối.
import { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, CaretLeft, CaretRight, DownloadSimple, Printer } from '../../components/icons';
import { STATUS_LABELS, formatVnd, monthLabel, searchNormalize, type FeeReport as Report, type FeeReportSheet } from '@toan12/shared';
import { api } from '../../lib/api';
import { fmtDateTime, fmtScore, fmtYmd, shiftMonth } from '../../lib/format';
import { Button, ErrorState, IconButton, PageSkeleton, cx } from '../../components/ui';
import { useToast } from '../../components/Toast';

const SHEET_LABEL: Record<FeeReportSheet['kind'], string> = { class: 'Phiếu học tập', homework: 'Phiếu bài tập' };

export default function FeeReport() {
  const { studentId = '', month = '' } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const ref = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const q = useQuery({ queryKey: ['fee-report', studentId, month], queryFn: () => api.salary.report(studentId, month) });

  const savePng = async () => {
    if (!ref.current || !q.data) return;
    setBusy(true);
    try {
      const { domToPng } = await import('modern-screenshot');
      const url = await domToPng(ref.current, { scale: 2, backgroundColor: '#ffffff' });
      const a = document.createElement('a');
      a.href = url;
      a.download = `hoc-phi-${month}-${searchNormalize(q.data.student.name).replace(/\s+/g, '-') || 'hoc-sinh'}.png`;
      a.click();
      toast.success('Đã tải ảnh báo cáo.');
    } catch {
      toast.error('Chưa tạo được ảnh, thầy/cô thử "In / Lưu PDF" nhé.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-dvh bg-bg print:bg-white">
      <div className="no-print sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-[760px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <Link to={`/t/salary`} className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline">
            <ArrowLeft size={18} aria-hidden /> Học phí
          </Link>
          <div className="flex items-center gap-1">
            <IconButton label="Tháng trước" onClick={() => navigate(`/t/report/${studentId}/${shiftMonth(month, -1)}`, { replace: true })}>
              <CaretLeft size={20} aria-hidden />
            </IconButton>
            <span className="min-w-28 text-center font-semibold tnum">{monthLabel(month)}</span>
            <IconButton label="Tháng sau" onClick={() => navigate(`/t/report/${studentId}/${shiftMonth(month, 1)}`, { replace: true })}>
              <CaretRight size={20} aria-hidden />
            </IconButton>
          </div>
          <div className="ml-auto flex gap-2">
            <Button variant="secondary" onClick={() => void savePng()} loading={busy} disabled={!q.data}>
              <DownloadSimple size={20} aria-hidden /> Tải ảnh
            </Button>
            <Button onClick={() => window.print()} disabled={!q.data}>
              <Printer size={20} aria-hidden /> In / Lưu PDF
            </Button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[760px] px-4 py-6 print:max-w-none print:p-0">
        {q.isPending ? (
          <PageSkeleton />
        ) : q.isError ? (
          <ErrorState message={q.error.message} onRetry={() => void q.refetch()} />
        ) : (
          <div ref={ref} className="bg-white text-neutral-900 shadow-lg print:shadow-none">
            <ReportBody r={q.data} />
          </div>
        )}
      </div>
    </div>
  );
}

function sheetResult(s: FeeReportSheet): string {
  if (!s.status) return 'chưa giao online';
  if (s.score10 !== null) return `${fmtScore(s.score10)}/10`;
  return STATUS_LABELS[s.status].toLowerCase();
}

function ReportBody({ r }: { r: Report }) {
  const cancelled = r.sessions.filter((s) => s.status === 'cancelled').length;
  const sheetIds = new Set(r.sessions.flatMap((s) => s.sheets.map((x) => x.examId)));
  const otherWork = r.assignments.filter((a) => !sheetIds.has(a.examId));
  return (
    <div className="p-8 text-[15px] leading-relaxed">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b-2 border-neutral-900 pb-4">
        <div>
          <p className="text-sm font-semibold text-blue-700">Báo cáo học phí</p>
          <h1 className="text-2xl font-bold">{monthLabel(r.month)}</h1>
        </div>
        <p className="text-right">
          Học sinh: <b className="text-lg">{r.student.name}</b>
        </p>
      </header>

      <dl className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Số buổi đã học" value={String(r.sessionsDone)} />
        <Stat label="Học phí mỗi buổi" value={formatVnd(r.feePerSession)} />
        <Stat label="Điểm trung bình bài làm" value={r.averageScore === null ? 'Chưa có' : `${fmtScore(r.averageScore)}/10`} />
        <div className="rounded-xl bg-blue-700 px-4 py-3 text-white">
          <dt className="text-xs opacity-90">Tổng học phí</dt>
          <dd className="text-xl font-bold tnum">{formatVnd(r.totalAmount)}</dd>
        </div>
      </dl>

      <h2 className="mb-2 text-lg font-bold">Các buổi học</h2>
      {r.sessions.length === 0 ? (
        <p className="mb-6 text-neutral-600">Tháng này chưa có buổi học nào.</p>
      ) : (
        <table className="mb-2 w-full border-collapse text-sm">
          <thead>
            <tr className="bg-neutral-100 text-left">
              <th className="border border-neutral-300 px-2 py-1.5 font-semibold">Buổi</th>
              <th className="border border-neutral-300 px-2 py-1.5 font-semibold">Ngày</th>
              <th className="border border-neutral-300 px-2 py-1.5 font-semibold">Nội dung đã học</th>
              <th className="border border-neutral-300 px-2 py-1.5 font-semibold">Phiếu, kết quả</th>
              <th className="border border-neutral-300 px-2 py-1.5 text-right font-semibold">Học phí</th>
            </tr>
          </thead>
          <tbody>
            {r.sessions.map((s, i) => (
              <tr key={s.id} className={cx('print-avoid align-top', s.status === 'cancelled' && 'text-neutral-500')}>
                <td className="border border-neutral-300 px-2 py-1.5 tnum">{i + 1}</td>
                <td className="whitespace-nowrap border border-neutral-300 px-2 py-1.5 tnum">
                  {fmtYmd(s.date)}
                  {s.startTime && <div className="text-xs text-neutral-500">{s.startTime}</div>}
                </td>
                <td className="border border-neutral-300 px-2 py-1.5">
                  {s.status === 'cancelled' && <b>Đã huỷ. </b>}
                  {s.topic && <span className="font-semibold">{s.topic}</span>}
                  {s.content && <div>{s.content}</div>}
                  {s.tutorNote && <div className="mt-0.5 text-xs italic text-neutral-600">Nhận xét: {s.tutorNote}</div>}
                </td>
                <td className="border border-neutral-300 px-2 py-1.5">
                  {s.sheets.length === 0 ? (
                    <span className="text-neutral-400">Không có</span>
                  ) : (
                    s.sheets.map((x) => (
                      <div key={x.kind}>
                        <span className="text-neutral-600">{SHEET_LABEL[x.kind]}:</span> {x.title}
                        <span className="font-semibold"> ({sheetResult(x)})</span>
                      </div>
                    ))
                  )}
                </td>
                <td className="whitespace-nowrap border border-neutral-300 px-2 py-1.5 text-right tnum">{formatVnd(s.fee)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="font-bold">
              <td colSpan={4} className="border border-neutral-300 px-2 py-1.5 text-right">
                Tổng cộng ({r.sessionsDone} buổi{cancelled ? `, ${cancelled} buổi huỷ không tính` : ''})
              </td>
              <td className="whitespace-nowrap border border-neutral-300 px-2 py-1.5 text-right tnum">{formatVnd(r.totalAmount)}</td>
            </tr>
          </tfoot>
        </table>
      )}

      {otherWork.length > 0 && (
        <section className="print-avoid mt-5">
          <h2 className="mb-2 text-lg font-bold">Bài tập khác trong tháng</h2>
          <ul className="grid gap-1 text-sm sm:grid-cols-2">
            {otherWork.slice(0, 10).map((a, i) => (
              <li key={i} className="flex justify-between gap-3 rounded-lg bg-neutral-100 px-3 py-1.5">
                <span className="min-w-0 truncate">{a.examTitle}</span>
                <span className="shrink-0 font-semibold">{a.score10 !== null ? `${fmtScore(a.score10)}/10` : STATUS_LABELS[a.status]}</span>
              </li>
            ))}
          </ul>
          {otherWork.length > 10 && <p className="mt-1 text-sm text-neutral-500">và {otherWork.length - 10} bài khác.</p>}
        </section>
      )}

      <footer className="print-avoid mt-6 grid gap-3 border-t border-neutral-300 pt-4 sm:grid-cols-[1fr_auto] sm:items-end">
        <div className="text-sm">
          {r.paymentInfo ? (
            <>
              <p className="font-semibold">Thông tin chuyển khoản</p>
              <p className="whitespace-pre-line">{r.paymentInfo}</p>
              <p className="mt-1 text-neutral-600">
                Nội dung: <b>HP {r.month.slice(5)}/{r.month.slice(0, 4)} {r.student.name}</b>
              </p>
            </>
          ) : (
            <p className="text-neutral-500">Thêm thông tin chuyển khoản trong Cài đặt để in kèm báo cáo.</p>
          )}
        </div>
        <p className={cx('rounded-lg px-3 py-1.5 text-sm font-semibold', r.paid ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-900')}>
          {r.paid ? `Đã thanh toán${r.paidAt ? ` lúc ${fmtDateTime(r.paidAt)}` : ''}` : 'Chưa thanh toán'}
        </p>
      </footer>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-neutral-100 px-4 py-3">
      <dt className="text-xs text-neutral-600">{label}</dt>
      <dd className="text-xl font-bold tnum">{value}</dd>
    </div>
  );
}
