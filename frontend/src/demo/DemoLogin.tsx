// Trang vào của bản dùng thử: chọn vai, không cần mật khẩu.
import { t, type Role } from '@toan12/shared';
import { useState } from 'react';
import { CaretRight, ChalkboardTeacher, GraduationCap, UsersThree, type Icon } from '../components/icons';
import { AuthLayout } from '../features/auth/AuthLayout';
import { homeFor } from '../lib/auth';
import { enterAs, resetDemo } from './server';

const ROLES: { role: Role; icon: Icon; label: string; hint: string }[] = [
  { role: 'tutor', icon: ChalkboardTeacher, label: t('Vào vai gia sư'), hint: t('Ra đề, xem tình hình lớp, học phí') },
  { role: 'student', icon: GraduationCap, label: t('Vào vai học sinh'), hint: t('Làm bài, xem điểm và lời giải') },
  { role: 'parent', icon: UsersThree, label: t('Vào vai phụ huynh'), hint: t('Xem kết quả, buổi học và học phí') },
];
const LINK = 'inline-flex min-h-11 items-center font-semibold text-primary hover:underline';

export default function DemoLogin() {
  const [busy, setBusy] = useState(false);
  const enter = async (role: Role) => {
    setBusy(true);
    if (await enterAs(role)) location.assign(homeFor(role));
    else await resetDemo(); // khách đã xoá hết người ở vai này
  };
  return (
    <AuthLayout
      title={t('Dùng thử')}
      subtitle={t('Chọn một vai để xem. Mọi tên và số liệu đều là mẫu.')}
      footer={
        <>
          {t('Thay đổi của bạn chỉ lưu trong trình duyệt này, không gửi đi đâu.')}
          <span className="flex flex-wrap gap-x-5">
            <button type="button" disabled={busy} className={LINK} onClick={() => (setBusy(true), void resetDemo())}>
              {t('Tạo lại dữ liệu mẫu')}
            </button>
            <a className={LINK} href="https://github.com/khanhhun2k5/toan12" target="_blank" rel="noreferrer">
              {t('Mã nguồn trên GitHub')}
            </a>
          </span>
        </>
      }
    >
      <ul className="grid gap-3">
        {ROLES.map((r) => (
          <li key={r.role}>
            <button type="button" disabled={busy} onClick={() => void enter(r.role)} className="flex w-full items-center gap-3 rounded-xl border border-line px-3 py-3 text-left transition-colors hover:border-primary hover:bg-primary-soft disabled:opacity-60">
              <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <r.icon size={24} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{r.label}</span>
                <span className="block text-sm text-muted">{r.hint}</span>
              </span>
              <CaretRight size={18} className="shrink-0 text-muted" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </AuthLayout>
  );
}
