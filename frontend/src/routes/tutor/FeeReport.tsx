// Báo cáo tháng gửi phụ huynh: tình hình học tập, buổi học, phiếu + kết quả, tiền từng buổi, tổng tiền,
// thông tin chuyển khoản và mã QR. Xuất ảnh PNG (gửi Zalo) hoặc in / lưu PDF.
// Khối báo cáo dùng màu cố định (nền trắng) để ảnh và bản in giống nhau ở cả chế độ sáng lẫn tối.
import { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, CaretLeft, CaretRight, DownloadSimple, Printer, QrCode } from '../../components/icons';
import { STATUS_LABELS, formatVnd, monthLabel, searchNormalize, type FeeReport as Report, type LearningData, type SessionSheet, t } from '@toan12/shared';
import { api } from '../../lib/api';
import { fmtDateTime, fmtScore, fmtYmd, shiftMonth } from '../../lib/format';
import { Button, ErrorState, IconButton, PageSkeleton, Select, cx } from '../../components/ui';
import { Dialog } from '../../components/Dialog';
import { useToast } from '../../components/Toast';
import { MonthReport } from '../../features/learning/MonthReport';
import { PaymentQrForm } from '../../features/paymentQr';
import { TEXT_FONTS, printWhenReady } from '../../lib/printFonts';

const FONT_KEY = 'toan12.report-font';
/** Font của báo cáo, nhớ trên trình duyệt; tách riêng với font in đề */
function useReportFont() {
  const [id, setId] = useState(() => {
    try {
      return localStorage.getItem(FONT_KEY) ?? '';
    } catch {
      return ''; // bị chặn lưu: dùng mặc định
    }
  });
  const font = TEXT_FONTS.find((f) => f.id === id) ?? TEXT_FONTS[0]!;
  const set = (next: string) => {
    setId(next);
    try {
      localStorage.setItem(FONT_KEY, next);
    } catch {
      /* không lưu được thì vẫn dùng cho lần này */
    }
  };
  // Font có chân có chữ thường thấp hơn: chỉnh để mọi font đọc to bằng nhau, không phải đổi từng cỡ chữ
  const style = font === TEXT_FONTS[0] ? undefined : { fontFamily: `'${font.family}', 'Be Vietnam Pro', sans-serif`, fontSizeAdjust: 0.5 };
  return { font, set, style };
}

export default function FeeReport() {
  const { studentId = '', month = '' } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const ref = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const q = useQuery({ queryKey: ['fee-report', studentId, month], queryFn: () => api.salary.report(studentId, month) });
  const learning = useQuery({ queryKey: ['stats', studentId], queryFn: () => api.stats.student(studentId) });
  const [qr, setQr] = useState(false);
  const { font, set: setFont, style } = useReportFont();
  const ready = !!q.data && !!learning.data;

  const savePng = async () => {
    if (!ref.current || !q.data) return;
    setBusy(true);
    // Ảnh luôn chụp ở khổ rộng 728px, kể cả khi bấm trên điện thoại, để phụ huynh nhận cùng một bản
    const sheet = ref.current;
    sheet.style.width = '728px';
    try {
      const [{ domToPng }] = await Promise.all([import('modern-screenshot'), document.fonts.ready]);
      const url = await domToPng(sheet, { scale: 2, backgroundColor: '#ffffff' });
      const a = document.createElement('a');
      a.href = url;
      a.download = `hoc-phi-${month}-${searchNormalize(q.data.student.name).replace(/\s+/g, '-') || 'hoc-sinh'}.png`;
      a.click();
      toast.success(t('Đã tải ảnh báo cáo.'));
    } catch {
      toast.error(t('Chưa tạo được ảnh, gia sư thử "In / Lưu PDF" nhé.'));
    } finally {
      sheet.style.width = '';
      setBusy(false);
    }
  };

  return (
    <div className="min-h-dvh bg-bg print:bg-white">
      <div className="no-print sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1140px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <Link to={`/t/salary`} className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline">
            <ArrowLeft size={18} aria-hidden />{t(' Học phí')}
          </Link>
          <div className="flex items-center gap-1">
            <IconButton label={t('Tháng trước')} onClick={() => navigate(`/t/report/${studentId}/${shiftMonth(month, -1)}`, { replace: true })}>
              <CaretLeft size={20} aria-hidden />
            </IconButton>
            <span className="min-w-28 text-center font-semibold tnum">{monthLabel(month)}</span>
            <IconButton label={t('Tháng sau')} onClick={() => navigate(`/t/report/${studentId}/${shiftMonth(month, 1)}`, { replace: true })}>
              <CaretRight size={20} aria-hidden />
            </IconButton>
          </div>
          <label className="flex items-center gap-2 text-sm font-medium">
            {t('Font')}
            <Select value={font.id} onChange={(e) => setFont(e.target.value)} className="!w-auto !min-h-10">
              {TEXT_FONTS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </Select>
          </label>
          <div className="ml-auto flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setQr(true)}>
              <QrCode size={20} aria-hidden /> {q.data && !q.data.paymentQr ? t('Thêm mã QR') : t('Mã QR')}
            </Button>
            <Button variant="secondary" onClick={() => void savePng()} loading={busy} disabled={!ready}>
              <DownloadSimple size={20} aria-hidden />{t(' Tải ảnh')}
            </Button>
            <Button onClick={() => void printWhenReady()} disabled={!ready}>
              <Printer size={20} aria-hidden />{t(' In / Lưu PDF')}
            </Button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[760px] px-4 py-6 print:max-w-none print:p-0">
        {q.isPending || learning.isPending ? (
          <PageSkeleton />
        ) : q.isError ? (
          <ErrorState message={q.error.message} onRetry={() => void q.refetch()} />
        ) : learning.isError ? (
          <ErrorState message={learning.error.message} onRetry={() => void learning.refetch()} />
        ) : (
          <div ref={ref} style={style} className="@container bg-white text-neutral-900 shadow-lg [print-color-adjust:exact] print:shadow-none">
            <ReportBody r={q.data} learning={learning.data} />
          </div>
        )}
      </div>
      <Dialog open={qr} onClose={() => setQr(false)} title={t('Mã QR nhận tiền')}>
        <PaymentQrForm />
      </Dialog>
    </div>
  );
}

function sheetResult({ assignment: a }: SessionSheet): string {
  if (!a) return '';
  return ` (${a.score10 !== null ? `${fmtScore(a.score10)}/10` : STATUS_LABELS[a.status].toLowerCase()})`;
}

const Sheets = ({ list }: { list: SessionSheet[] }) =>
  list.map((x) => (
    <div key={x.examId}>
      {x.title}
      <span className="font-semibold">{sheetResult(x)}</span>
    </div>
  ));

function ReportBody({ r, learning }: { r: Report; learning: LearningData }) {
  const cancelled = r.sessions.filter((s) => s.status === 'cancelled').length;
  const total = t('Tổng cộng ({0} buổi{1})', r.sessionsDone, cancelled ? t(', {0} buổi huỷ không tính', cancelled) : '');
  const sheetIds = new Set(r.sessions.flatMap((s) => s.sheets.map((x) => x.examId)));
  const otherWork = r.assignments.filter((a) => !sheetIds.has(a.examId));
  return (
    <div className="break-words p-4 text-[15px] leading-relaxed @lg:p-8 print:px-2 print:py-0">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b-2 border-neutral-900 pb-4">
        <div>
          <p className="text-sm font-semibold text-blue-700">{t('Báo cáo học tập và học phí')}</p>
          <h1 className="text-2xl font-bold">{monthLabel(r.month)}</h1>
        </div>
        <p className="text-right">
          {t('Học sinh: ')}<b className="text-lg">{r.student.name}</b>
        </p>
      </header>

      <dl className="print-avoid mb-6 grid grid-cols-2 gap-3 @lg:grid-cols-3">
        <Stat label={t('Số buổi đã học')} value={String(r.sessionsDone)} />
        <Stat label={t('Học phí mỗi buổi')} value={formatVnd(r.feePerSession)} />
        <div className="col-span-2 min-w-0 rounded-xl bg-blue-700 px-4 py-3 text-white @lg:col-span-1">
          <dt className="text-xs opacity-90">{t('Tổng học phí')}</dt>
          <dd className="text-xl font-bold tnum">{formatVnd(r.totalAmount)}</dd>
        </div>
      </dl>

      <MonthReport data={learning} month={r.month} />

      <h2 className="mb-2 break-after-avoid text-lg font-bold">{t('Các buổi học')}</h2>
      {r.sessions.length === 0 ? (
        <p className="mb-6 text-neutral-600">{t('Tháng này chưa có buổi học nào.')}</p>
      ) : (
        <table className="mb-2 w-full border-collapse text-sm">
          <thead>
            <tr className="bg-neutral-100 text-left">
              <th className="hidden border border-neutral-300 px-2 py-1.5 font-semibold @lg:table-cell">{t('Buổi')}</th>
              <th className="border border-neutral-300 px-2 py-1.5 font-semibold">{t('Ngày')}</th>
              <th className="border border-neutral-300 px-2 py-1.5 font-semibold">{t('Nội dung đã học')}</th>
              <th className="hidden border border-neutral-300 px-2 py-1.5 font-semibold @lg:table-cell">{t('Phiếu, kết quả')}</th>
              <th className="hidden border border-neutral-300 px-2 py-1.5 text-right font-semibold @lg:table-cell">{t('Học phí')}</th>
            </tr>
          </thead>
          <tbody>
            {r.sessions.map((s, i) => (
              <tr key={s.id} className={cx('print-avoid align-top', s.status === 'cancelled' && 'text-neutral-500')}>
                <td className="hidden border border-neutral-300 px-2 py-1.5 tnum @lg:table-cell">{i + 1}</td>
                <td className="whitespace-nowrap border border-neutral-300 px-2 py-1.5 tnum">
                  {fmtYmd(s.date)}
                  {s.startTime && <div className="text-xs text-neutral-500">{s.startTime}</div>}
                  <div className="font-semibold @lg:hidden">{formatVnd(s.fee)}</div>
                </td>
                <td className="border border-neutral-300 px-2 py-1.5">
                  {s.status === 'cancelled' && <b>{t('Đã huỷ. ')}</b>}
                  {s.topic && <span className="font-semibold">{t(s.topic)}</span>}
                  {s.content && <div>{s.content}</div>}
                  {s.tutorNote && <div className="mt-0.5 text-xs italic text-neutral-600">{t('Nhận xét: {0}', s.tutorNote)}</div>}
                  {s.sheets.length > 0 && (
                    <div className="mt-0.5 @lg:hidden">
                      <Sheets list={s.sheets} />
                    </div>
                  )}
                </td>
                <td className="hidden border border-neutral-300 px-2 py-1.5 @lg:table-cell">
                  {s.sheets.length === 0 ? <span className="text-neutral-400">{t('Không có')}</span> : <Sheets list={s.sheets} />}
                </td>
                <td className="hidden whitespace-nowrap border border-neutral-300 px-2 py-1.5 text-right tnum @lg:table-cell">{formatVnd(s.fee)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="table-row-group">
            <tr className="font-bold">
              {/* Tờ hẹp chỉ còn cột ngày và nội dung, số tiền nằm trong cột ngày */}
              <td colSpan={2} className="border border-neutral-300 px-2 py-1.5 text-right @lg:hidden">
                {total}: <span className="tnum">{formatVnd(r.totalAmount)}</span>
              </td>
              <td colSpan={4} className="hidden border border-neutral-300 px-2 py-1.5 text-right @lg:table-cell">
                {total}
              </td>
              <td className="hidden whitespace-nowrap border border-neutral-300 px-2 py-1.5 text-right tnum @lg:table-cell">{formatVnd(r.totalAmount)}</td>
            </tr>
          </tfoot>
        </table>
      )}

      {otherWork.length > 0 && (
        <section className="print-avoid mt-5">
          <h2 className="mb-2 text-lg font-bold">{t('Bài tập khác trong tháng')}</h2>
          <ul className="grid grid-cols-1 gap-1 text-sm @lg:grid-cols-2">
            {otherWork.slice(0, 10).map((a, i) => (
              <li key={i} className="flex justify-between gap-3 rounded-lg bg-neutral-100 px-3 py-1.5">
                <span className="min-w-0">{a.examTitle}</span>
                <span className="shrink-0 font-semibold">{a.score10 !== null ? `${fmtScore(a.score10)}/10` : STATUS_LABELS[a.status]}</span>
              </li>
            ))}
          </ul>
          {otherWork.length > 10 && <p className="mt-1 text-sm text-neutral-500">{t('và {0} bài khác.', otherWork.length - 10)}</p>}
        </section>
      )}

      <footer className="print-avoid mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-neutral-300 pt-4">
        {r.paymentQr && (
          <figure className="shrink-0 text-center">
            <img src={r.paymentQr} alt={t('Mã QR chuyển khoản học phí')} className="max-h-52 max-w-44 object-contain" />
            <figcaption className="mt-1 text-xs text-neutral-600">{t('Quét mã để chuyển khoản')}</figcaption>
          </figure>
        )}
        <div className="min-w-52 flex-1 text-sm">
          {(r.paymentInfo || r.paymentQr) && (
            <>
              <p className="font-semibold">{t('Thông tin chuyển khoản')}</p>
              {r.paymentInfo && <p className="whitespace-pre-line">{r.paymentInfo}</p>}
              <p className="mt-1">
                {t('Số tiền: ')}<b className="tnum">{formatVnd(r.totalAmount)}</b>
              </p>
              <p>
                {t('Nội dung: ')}<b>HP {r.month.slice(5)}/{r.month.slice(0, 4)} {r.student.name}</b>
              </p>
            </>
          )}
        </div>
        <p className={cx('rounded-lg px-3 py-1.5 text-sm font-semibold', r.paid ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-900')}>
          {r.paid ? t('Đã thanh toán{0}', r.paidAt ? t(' lúc {0}', fmtDateTime(r.paidAt)) : '') : t('Chưa thanh toán')}
        </p>
      </footer>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-xl bg-neutral-100 px-4 py-3">
      <dt className="text-xs text-neutral-600">{label}</dt>
      <dd className="text-xl font-bold tnum">{value}</dd>
    </div>
  );
}
