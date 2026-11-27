// Lương theo tháng: tổng tiền, từng học sinh, công tắc đã thanh toán (optimistic), biểu đồ 12 tháng, tin nhắn báo học phí.
import { useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Copy, Receipt } from '@phosphor-icons/react';
import { formatVnd, monthLabel, vnMonth, type SalaryMonth, type SalaryRow } from '@toan12/shared';
import { api } from '../../lib/api';
import { useCopy } from '../../lib/hooks';
import { Async, Button, Card, EmptyState, ListSkeleton, PageHeader, Skeleton, Switch } from '../../components/ui';
import { MonthPicker } from '../../components/MonthPicker';
import { IncomeBars } from '../../components/charts/IncomeBars';
import { useToast } from '../../components/Toast';

function feeMessage(month: string, fee: number, r: SalaryRow): string {
  const [y, m] = month.split('-');
  return `Học phí tháng ${Number(m)}/${y} của em ${r.studentName}: ${r.sessions} buổi × ${formatVnd(fee)} = ${formatVnd(r.amount)}`;
}

export function Salary() {
  const qc = useQueryClient();
  const toast = useToast();
  const [month, setMonth] = useState(vnMonth());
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
    <div className="grid gap-5">
      <PageHeader title="Lương" subtitle="Thu nhập theo số buổi đã dạy." />
      <MonthPicker month={month} onChange={setMonth} />
      <Async q={q} skeleton={<div className="grid gap-4"><Skeleton className="h-36" /><ListSkeleton rows={3} className="h-14" /></div>}>
        {(s) => (
          <>
            <Card className="grid gap-1 bg-primary-soft">
              <p className="text-muted">{monthLabel(s.month)}</p>
              <p className="text-4xl font-bold tnum text-primary md:text-5xl">{formatVnd(s.totalAmount)}</p>
              <p className="text-muted tnum">
                {s.totalSessions} buổi, đơn giá {formatVnd(s.feePerSession)} mỗi buổi. Đã thu {formatVnd(s.paidAmount)}, còn {formatVnd(s.totalAmount - s.paidAmount)}.
              </p>
            </Card>
            {s.rows.length === 0 ? (
              <EmptyState title="Tháng này chưa có buổi học" hint="Ghi buổi học ở mục Buổi học, lương sẽ tự tính ở đây." />
            ) : (
              <Card className="overflow-x-auto !p-0">
                <table className="w-full min-w-[640px] text-left">
                  <thead className="border-b border-line text-sm text-muted">
                    <tr>
                      <th className="px-4 py-3 font-medium">Học sinh</th>
                      <th className="px-4 py-3 font-medium">Cách tính</th>
                      <th className="px-4 py-3 text-right font-medium">Thành tiền</th>
                      <th className="px-4 py-3 font-medium">Đã thanh toán</th>
                      <th className="px-4 py-3 font-medium">
                        <span className="sr-only">Tin nhắn</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {s.rows.map((r) => (
                      <tr key={r.studentId} className="border-b border-line last:border-0">
                        <td className="px-4 py-3 font-medium">{r.studentName}</td>
                        <td className="px-4 py-3 text-sm text-muted tnum">
                          {r.sessions} buổi × {formatVnd(s.feePerSession)}
                        </td>
                        <td className="px-4 py-3 text-right font-bold tnum">{formatVnd(r.amount)}</td>
                        <td className="px-4 py-3">
                          <Switch checked={r.paid} onChange={(paid) => pay.mutate({ studentId: r.studentId, paid })} label={`Đã thanh toán, ${r.studentName}`} />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-2">
                            <Link
                              to={`/t/report/${r.studentId}/${s.month}`}
                              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold text-primary hover:bg-primary-soft"
                            >
                              <Receipt size={18} aria-hidden /> Báo cáo
                            </Link>
                            <CopyMessage text={feeMessage(s.month, s.feePerSession, r)} />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            )}
          </>
        )}
      </Async>
      <Card>
        <h2 className="mb-3 text-lg font-semibold">Thu nhập 12 tháng</h2>
        <Async q={hist} skeleton={<Skeleton className="h-64" />}>
          {(h) => <IncomeBars months={h.months} />}
        </Async>
      </Card>
    </div>
  );
}

function CopyMessage({ text }: { text: string }) {
  const { copied, copy } = useCopy();
  return (
    <Button small variant="secondary" onClick={() => void copy(text)} aria-label="Sao chép tin nhắn báo học phí">
      {copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />} {copied ? 'Đã chép' : 'Sao chép tin nhắn'}
    </Button>
  );
}
