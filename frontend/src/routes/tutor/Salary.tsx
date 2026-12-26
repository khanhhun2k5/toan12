// Lương theo tháng: tổng tiền, từng học sinh, công tắc đã thanh toán (optimistic), bảng thu 12 tháng, tin nhắn báo học phí.
import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Copy, Receipt, Wallet, CalendarCheck, CheckCircle, Hourglass, User, UsersThree, WarningCircle } from '../../components/icons';
import { formatVnd, monthLabel, vnMonth, type SalaryMonth, type SalaryRow, t } from '@toan12/shared';
import { api } from '../../lib/api';
import { useClearParams, useCopy, useNoScroll, useParamState } from '../../lib/hooks';
import { Async, Button, Card, EmptyState, IconButton, Skeleton, Switch, SectionTitle, Stat } from '../../components/ui';
import { MonthTiles, PhoneMonth } from '../../components/MonthPicker';
import { Fit, Page, Slicer } from '../../components/layout';
import { PayMark, PaymentGrid, PaymentLegend, oldDebt, payState } from '../../components/charts/PaymentGrid';
import { useToast } from '../../components/Toast';

function feeMessage(month: string, fee: number, r: SalaryRow): string {
  return t('Học phí {0} của em {1}: {2} buổi × {3} = {4}', monthLabel(month, true), r.studentName, r.sessions, formatVnd(fee), formatVnd(r.amount));
}

export function Salary() {
  const qc = useQueryClient();
  const toast = useToast();
  const [month, setMonth] = useParamState('thang', vnMonth());
  const [student, setStudent] = useParamState('hs');
  const clear = useClearParams('hs');
  const fit = useNoScroll();
  const q = useQuery({ queryKey: ['salary', month], queryFn: () => api.salary.month(month) });
  const hist = useQuery({ queryKey: ['salary-history'], queryFn: () => api.salary.history(12) });

  const history = (hist.data?.students ?? []).filter((r) => !student || r.studentId === student);
  const debt = oldDebt(history);
  const owing = history.filter((r) => r.months.some((m) => payState(m) === 'due'));
  const oldest = owing.flatMap((r) => r.months.filter((m) => payState(m) === 'due').map((m) => m.month)).sort()[0];
  /** Dấu trên ô tháng: còn em nào chưa đóng thì tháng đó chưa thu đủ */
  const mark = (m: string) => {
    const states = history.map((r) => r.months.find((x) => x.month === m)).map((x) => x && payState(x));
    const state = states.includes('due') ? 'due' : states.includes('open') ? 'open' : states.includes('paid') ? 'paid' : null;
    return state && { icon: <PayMark state={state} size={14} />, text: { due: t('chưa thu đủ'), open: t('đang trong tháng'), paid: t('đã thu đủ') }[state] };
  };
  // Mọi em từng học trong 12 tháng, cộng các em có buổi ở tháng đang xem (tháng cũ hơn 12 tháng)
  const names = [...new Map([...(hist.data?.students ?? []), ...(q.data?.rows ?? [])].map((r) => [r.studentId, r.studentName]))].sort((a, b) => a[1].localeCompare(b[1], 'vi'));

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
      title={t('Lương')}
      panel={{
        active: Number(!!student),
        onClear: clear,
        children: (
          <>
            <div className="hidden fit:block">
              <MonthTiles month={month} onChange={setMonth} mark={mark} />
            </div>
            <Slicer
              label={t('Học sinh')}
              value={student}
              onChange={setStudent}
              options={[{ value: '', label: t('Tất cả'), icon: <UsersThree size={16} aria-hidden /> }, ...names.map(([id, name]) => ({ value: id, label: name, icon: <User size={16} aria-hidden /> }))]}
            />
          </>
        ),
      }}
    >
      <PhoneMonth month={month} onChange={setMonth} />
      <Async q={q} skeleton={<div className="grid grid-cols-2 gap-3 lg:grid-cols-4" role="status" aria-label={t('Đang tải')}><Skeleton className="h-20" /><Skeleton className="h-20" /><Skeleton className="h-20" /><Skeleton className="h-20" /></div>}>
        {(s) => {
          const list = s.rows.filter((r) => !student || r.studentId === student).sort((a, b) => Number(a.paid) - Number(b.paid)); // chưa đóng lên trước
          const sum = (rows: SalaryRow[]) => rows.reduce((n, r) => n + r.amount, 0);
          const total = sum(list);
          const got = sum(list.filter((r) => r.paid));
          const sessions = list.reduce((n, r) => n + r.sessions, 0);
          const toggle = (r: SalaryRow) => <Switch checked={r.paid} onChange={(v) => pay.mutate({ studentId: r.studentId, paid: v })} label={t('Đã thanh toán, {0}', r.studentName)} />;
          const report = (r: SalaryRow) => (
            <Link to={`/t/report/${r.studentId}/${s.month}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-primary hover:bg-primary-soft pointer-coarse:h-11">
              <Receipt size={18} aria-hidden />{t(' Báo cáo')}
            </Link>
          );
          return (
            <>
              <div className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4">
                <Stat icon={Wallet} label={t('Thu nhập {0}', monthLabel(s.month, true))} value={formatVnd(total)} hint={t('{0} buổi, {1} mỗi buổi', sessions, formatVnd(s.feePerSession))} />
                <Stat icon={CheckCircle} label={t('Đã thu')} value={formatVnd(got)} hint={t('{0}% thu nhập trong tháng', total ? Math.round((got / total) * 100) : 0)} />
                <Stat icon={Hourglass} label={t('Còn phải thu tháng này')} value={formatVnd(total - got)} hint={t('{0} học sinh chưa thanh toán', list.filter((r) => !r.paid && r.amount > 0).length)} />
                <Stat icon={WarningCircle} tone={debt ? 'focus' : undefined} label={t('Nợ các tháng trước')} value={hist.data ? formatVnd(debt) : '...'} hint={hist.data && (debt ? t('{0} học sinh, từ {1}', owing.length, monthLabel(oldest!, true)) : t('Đã thu đủ'))} />
              </div>
              <div className="grid grid-cols-[minmax(0,1fr)] gap-3 fit:min-h-0 fit:flex-1 fit:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
                <Card className="flex min-w-0 flex-col fit:min-h-0">
                  <SectionTitle icon={Receipt}>{t('Học phí từng học sinh')}</SectionTitle>
                  {list.length === 0 ? (
                    <EmptyState title={student ? t('Tháng này em chưa có buổi học') : t('Tháng này chưa có buổi học')} hint={t('Ghi buổi học ở mục Buổi học, lương sẽ tự tính ở đây.')} />
                  ) : (
                    <Fit items={list} row={48} head={30} unit={t('học sinh')} resetKey={month + student}>
                      {(slice) =>
                        !fit ? (
                          <ul>
                            {slice.map((r) => (
                              <li key={r.studentId} className="grid gap-1 border-t border-line py-2.5">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <p className="font-semibold">{r.studentName}</p>
                                    <p className="text-sm text-muted tnum">
                                      {t('{0} buổi × {1}', r.sessions, formatVnd(s.feePerSession))}
                                    </p>
                                  </div>
                                  <p className="shrink-0 text-base font-bold tnum">{formatVnd(r.amount)}</p>
                                </div>
                                <div className="flex items-center gap-2">
                                  {toggle(r)} <span className="mr-auto text-sm">{t('Đã thu')}</span>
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
                                <th className="font-medium">{t('Học sinh')}</th>
                                <th className="w-14 font-medium">{t('Số buổi')}</th>
                                <th className="w-28 pr-3 text-right font-medium">{t('Thành tiền')}</th>
                                <th className="w-16 font-medium">{t('Đã thu')}</th>
                                <th className="w-38">
                                  <span className="sr-only">{t('Báo cáo và tin nhắn')}</span>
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
                                      <CopyMessage text={feeMessage(s.month, s.feePerSession, r)} />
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
                  <SectionTitle icon={CalendarCheck}>{t('Thu học phí theo tháng')}</SectionTitle>
                  <Async q={hist} skeleton={<Skeleton className="h-40" />}>
                    {(h) => (
                      <>
                        <PaymentGrid data={h} rows={history} month={month} onMonth={setMonth} />
                        <PaymentLegend />
                      </>
                    )}
                  </Async>
                </Card>
              </div>
            </>
          );
        }}
      </Async>
    </Page>
  );
}

function CopyMessage({ text }: { text: string }) {
  const { copied, copy } = useCopy();
  const I = copied ? Check : Copy;
  return (
    <IconButton label={copied ? t('Đã chép tin nhắn') : t('Sao chép tin nhắn báo học phí')} className="!size-9 pointer-coarse:!size-11" onClick={() => void copy(text)}>
      <I size={18} className={copied ? 'text-good' : undefined} aria-hidden />
    </IconButton>
  );
}
