// Lương theo tháng: tổng tiền, từng học sinh, công tắc đã thanh toán (optimistic), biểu đồ 12 tháng, tin nhắn báo học phí.
import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Copy, Receipt, Wallet, Bars, CheckCircle, Hourglass } from '../../components/icons';
import { formatVnd, monthLabel, vnMonth, type SalaryMonth, type SalaryRow } from '@toan12/shared';
import { api } from '../../lib/api';
import { useClearParams, useCopy, useNoScroll, useParamState } from '../../lib/hooks';
import { Async, Button, Card, EmptyState, IconButton, Skeleton, Switch, SectionTitle, Stat } from '../../components/ui';
import { MonthPicker } from '../../components/MonthPicker';
import { Fit, Page, Slicer } from '../../components/layout';
import { IncomeBars, IncomeLegend } from '../../components/charts/IncomeBars';
import { useToast } from '../../components/Toast';

function feeMessage(month: string, fee: number, r: SalaryRow): string {
  const [y, m] = month.split('-');
  return `Học phí tháng ${Number(m)}/${y} của em ${r.studentName}: ${r.sessions} buổi × ${formatVnd(fee)} = ${formatVnd(r.amount)}`;
}

export function Salary() {
  const qc = useQueryClient();
  const toast = useToast();
  const [month, setMonth] = useParamState('thang', vnMonth());
  const [paid, setPaid] = useParamState('tt');
  const clear = useClearParams('tt');
  const fit = useNoScroll();
  const q = useQuery({ queryKey: ['salary', month], queryFn: () => api.salary.month(month) });
  const hist = useQuery({ queryKey: ['salary-history'], queryFn: () => api.salary.history(12) });

  const pay = useMutation({
    mutationFn: (b: { studentId: string; paid: boolean }) => api.salary.setPaid({ ...b, month }),
    // Cập nhật ngay trên giao diện, lỗi thì hoàn lại
    onMutate: async (b) => {
      await qc.cancelQueries({ queryKey: ['salary', month] });
      const prev = qc.getQueryData<SalaryMonth>(['salary', month]);
      if (prev) {
        const rows = prev.rows.map((r) => (r.studentId === b.studentId ? { ...r, paid: b.paid } : r));
        const paidAmount = rows.filter((r) => r.paid).reduce((s, r) => s + r.amount, 0);
        qc.setQueryData<SalaryMonth>(['salary', month], { ...prev, rows, paidAmount });
      }
      return { prev };
    },
    onError: (e: Error, _b, ctx) => {
      if (ctx?.prev) qc.setQueryData(['salary', month], ctx.prev);
      toast.error(e.message);
    },
    onSuccess: (data) => qc.setQueryData(['salary', month], data),
    onSettled: () => void qc.invalidateQueries({ queryKey: ['salary-history'] }),
  });

  return (
    <Page
      icon={Wallet}
      title="Lương"
      panel={{
        active: Number(!!paid),
        onClear: clear,
        children: (
          <>
            <MonthPicker month={month} onChange={setMonth} />
            <Slicer
              label="Thanh toán"
              value={paid}
              onChange={setPaid}
              options={[
                { value: '', label: 'Tất cả', count: q.data?.rows.length },
                { value: 'paid', label: 'Đã thanh toán', count: q.data?.rows.filter((r) => r.paid).length },
                { value: 'unpaid', label: 'Chưa thanh toán', count: q.data?.rows.filter((r) => !r.paid).length },
              ]}
            />
          </>
        ),
      }}
    >
      <Async q={q} skeleton={<div className="grid gap-3 sm:grid-cols-3" role="status" aria-label="Đang tải"><Skeleton className="h-20" /><Skeleton className="h-20" /><Skeleton className="h-20" /></div>}>
        {(s) => {
          const list = s.rows.filter((r) => !paid || r.paid === (paid === 'paid'));
          const toggle = (r: SalaryRow) => <Switch checked={r.paid} onChange={(v) => pay.mutate({ studentId: r.studentId, paid: v })} label={`Đã thanh toán, ${r.studentName}`} />;
          const report = (r: SalaryRow) => (
            <Link to={`/t/report/${r.studentId}/${s.month}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-primary hover:bg-primary-soft pointer-coarse:h-11">
              <Receipt size={18} aria-hidden /> Báo cáo
            </Link>
          );
          return (
            <>
              <div className="grid shrink-0 gap-3 sm:grid-cols-3">
                <Stat icon={Wallet} label={`Thu nhập ${monthLabel(s.month).toLowerCase()}`} value={formatVnd(s.totalAmount)} hint={`${s.totalSessions} buổi, ${formatVnd(s.feePerSession)} mỗi buổi`} />
                <Stat icon={CheckCircle} label="Đã thu" value={formatVnd(s.paidAmount)} hint={`${s.totalAmount ? Math.round((s.paidAmount / s.totalAmount) * 100) : 0}% thu nhập trong tháng`} />
                <Stat icon={Hourglass} label="Còn phải thu" value={formatVnd(s.totalAmount - s.paidAmount)} hint={`${s.rows.filter((r) => !r.paid && r.amount > 0).length} học sinh chưa thanh toán`} />
              </div>
              <div className="grid grid-cols-[minmax(0,1fr)] gap-3 fit:min-h-0 fit:flex-1 fit:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
                <Card className="flex min-w-0 flex-col fit:min-h-0">
                  <SectionTitle icon={Receipt}>Học phí từng học sinh</SectionTitle>
                  {list.length === 0 ? (
                    <EmptyState title={s.rows.length ? 'Không có học sinh nào khớp' : 'Tháng này chưa có buổi học'} hint={s.rows.length ? 'Chọn trạng thái thanh toán khác.' : 'Ghi buổi học ở mục Buổi học, lương sẽ tự tính ở đây.'} />
                  ) : (
                    <Fit items={list} row={48} head={30} unit="học sinh" resetKey={month + paid}>
                      {(slice) =>
                        !fit ? (
                          <ul>
                            {slice.map((r) => (
                              <li key={r.studentId} className="grid gap-2 border-t border-line py-3">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <p className="font-semibold">{r.studentName}</p>
                                    <p className="text-sm text-muted tnum">
                                      {r.sessions} buổi × {formatVnd(s.feePerSession)}
                                    </p>
                                  </div>
                                  <p className="shrink-0 text-lg font-bold tnum">{formatVnd(r.amount)}</p>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                  {toggle(r)} <span className="mr-auto text-sm">Đã thu</span>
                                  {report(r)}
                                  <CopyMessage text={feeMessage(s.month, s.feePerSession, r)} />
                                </div>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <table className="w-full table-fixed text-left text-sm">
                            <thead className="text-xs text-muted">
                              <tr className="h-[30px]">
                                <th className="font-medium">Học sinh</th>
                                <th className="w-14 font-medium">Số buổi</th>
                                <th className="w-28 pr-3 text-right font-medium">Thành tiền</th>
                                <th className="w-16 font-medium">Đã thu</th>
                                <th className="w-38">
                                  <span className="sr-only">Báo cáo và tin nhắn</span>
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {slice.map((r) => (
                                <tr key={r.studentId} className="h-12 border-t border-line">
                                  <td className="truncate pr-2 font-medium" title={r.studentName}>
                                    {r.studentName}
                                  </td>
                                  <td className="tnum">{r.sessions}</td>
                                  <td className="pr-3 text-right font-bold tnum">{formatVnd(r.amount)}</td>
                                  <td>{toggle(r)}</td>
                                  <td>
                                    <div className="flex items-center justify-end gap-1">
                                      {report(r)}
                                      <CopyMessage icon text={feeMessage(s.month, s.feePerSession, r)} />
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )
                      }
                    </Fit>
                  )}
                </Card>
                <Card className="flex min-w-0 flex-col fit:min-h-0">
                  <SectionTitle icon={Bars}>Thu nhập 12 tháng</SectionTitle>
                  <Async q={hist} skeleton={<Skeleton className="h-40" />}>
                    {(h) => <IncomeBars months={h.months} />}
                  </Async>
                  <div className="shrink-0 pt-1">
                    <IncomeLegend />
                  </div>
                </Card>
              </div>
            </>
          );
        }}
      </Async>
    </Page>
  );
}

function CopyMessage({ text, icon }: { text: string; icon?: boolean }) {
  const { copied, copy } = useCopy();
  const I = copied ? Check : Copy;
  if (icon)
    return (
      <IconButton label={copied ? 'Đã chép tin nhắn' : 'Sao chép tin nhắn báo học phí'} className="!size-9" onClick={() => void copy(text)}>
        <I size={18} aria-hidden />
      </IconButton>
    );
  return (
    <Button small variant="secondary" onClick={() => void copy(text)} aria-label="Sao chép tin nhắn báo học phí">
      <I size={16} aria-hidden /> {copied ? 'Đã chép' : 'Sao chép tin nhắn'}
    </Button>
  );
}
