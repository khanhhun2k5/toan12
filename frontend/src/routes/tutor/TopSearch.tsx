// Ô tìm kiếm trên thanh tiêu đề của gia sư: người, đề, bài đã giao, buổi học, câu hỏi và các trang. Gõ không cần dấu.
// Danh sách ngắn lọc ngay trên trình duyệt; câu hỏi tìm bằng chỉ mục của máy chủ.
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { STATUS_LABELS, matchesSearch, toPlainText, t, tMany } from '@toan12/shared';
import { api } from '../../lib/api';
import { fmtScore, fmtYmd } from '../../lib/format';
import { useDebounced } from '../../lib/hooks';
import { Books, CalendarCheck, CircleNotch, ClipboardText, Files, MagnifyingGlass, UsersThree, X, type Icon } from '../../components/icons';
import { cx } from '../../components/ui';
import type { NavItem } from '../../components/AppShell';

interface Hit {
  key: string;
  to: string;
  title: string;
  note?: string;
}
interface Group {
  label: string;
  icon: Icon;
  hits: Hit[];
}
const PER_GROUP = 3;
/** Dữ liệu tìm kiếm còn mới trong nửa phút: mở ô tìm nhiều lần không tải lại */
const STALE = 30_000;

export function TopSearch({ pages }: { pages: NavItem[] }) {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  /** Màn hình hẹp: ô tìm phủ cả thanh tiêu đề */
  const [wide, setWide] = useState(false);
  const [at, setAt] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const word = text.trim();
  const asked = useDebounced(word, 250);
  const on = open && !!word;

  const users = useQuery({ queryKey: ['users'], queryFn: () => api.users.list(), enabled: open, staleTime: STALE });
  const exams = useQuery({ queryKey: ['exams', ''], queryFn: () => api.exams.list(), enabled: open, staleTime: STALE });
  const work = useQuery({ queryKey: ['assignments', { studentId: '', kind: '' }], queryFn: () => api.assignments.list({ studentId: '', kind: '' }), enabled: open, staleTime: STALE });
  const sessions = useQuery({ queryKey: ['sessions', { studentId: '', month: '' }], queryFn: () => api.sessions.list(), enabled: open, staleTime: STALE });
  const params = { q: asked, page: 1, pageSize: PER_GROUP };
  const questions = useQuery({ queryKey: ['questions', params], queryFn: () => api.questions.list(params), enabled: open && asked.length > 1, staleTime: STALE, placeholderData: keepPreviousData });
  const all = [users, exams, work, sessions, questions];
  const busy = all.some((q) => q.isFetching) || asked !== word;
  const failed = all.some((q) => q.isError);

  const close = () => {
    setOpen(false);
    setWide(false);
  };
  useEffect(() => {
    close();
    setText('');
  }, [pathname, search]);
  useEffect(() => setAt(0), [word]);
  useEffect(() => {
    const key = (e: globalThis.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k' && !document.querySelector('dialog[open]')) {
        e.preventDefault();
        setWide(true);
        requestAnimationFrame(() => input.current?.focus());
      }
    };
    const away = (e: Event) => !box.current?.contains(e.target as Node) && close();
    document.addEventListener('keydown', key);
    document.addEventListener('pointerdown', away);
    document.addEventListener('focusin', away);
    return () => {
      document.removeEventListener('keydown', key);
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('focusin', away);
    };
  }, []);

  const some = <T,>(list: T[] | undefined, textOf: (x: T) => string, hit: (x: T) => Hit) => (on ? (list ?? []).filter((x) => matchesSearch(textOf(x), word)).slice(0, PER_GROUP).map(hit) : []);
  const flat = pages.flatMap((p) => p.items ?? [p]);
  const groups: Group[] = [
    {
      label: t('Người'),
      icon: UsersThree,
      hits: [
        ...some(users.data?.students, (s) => `${s.displayName} ${s.username}`, (s) => ({ key: s.id, to: `/t/students/${s.id}`, title: s.displayName, note: t('Học sinh') })),
        ...some(users.data?.parents, (p) => `${p.displayName} ${p.username} ${p.phone ?? ''}`, (p) => ({ key: p.id, to: '/t/students?xem=parent', title: p.displayName, note: t('Phụ huynh') })),
      ],
    },
    { label: t('Đề'), icon: Files, hits: some(exams.data?.exams, (e) => `${e.title} ${e.description}`, (e) => ({ key: e.id, to: `/t/exams/${e.id}`, title: e.title, note: t('{0} câu', e.questionCount) })) },
    {
      label: t('Bài đã giao'),
      icon: ClipboardText,
      hits: some(work.data?.assignments, (a) => `${a.examTitle} ${a.studentName}`, (a) => ({
        key: a.id,
        to: a.attemptId && a.score10 !== null ? `/t/result/${a.attemptId}` : `/t/homework?hs=${a.studentId}`,
        title: a.examTitle,
        note: `${a.studentName}, ${a.score10 !== null ? `${fmtScore(a.score10)}/10` : STATUS_LABELS[a.status].toLowerCase()}`,
      })),
    },
    {
      label: tMany('Buổi học'),
      icon: CalendarCheck,
      hits: some(sessions.data?.sessions, (s) => `${s.studentName} ${t(s.topic)} ${s.content} ${fmtYmd(s.date)}`, (s) => ({ key: s.id, to: `/t/sessions?thang=${s.date.slice(0, 7)}&buoi=${s.id}`, title: t(s.topic) || t('Buổi học'), note: `${fmtYmd(s.date)}, ${s.studentName}` })),
    },
    { label: t('Câu hỏi'), icon: Books, hits: on && asked.length > 1 ? (questions.data?.items ?? []).map((q) => ({ key: q.id, to: `/t/questions/${q.id}`, title: toPlainText(q.content), note: t(q.subtopic || q.topic) })) : [] },
    { label: t('Trang'), icon: MagnifyingGlass, hits: some(flat, (p) => `${p.label} ${p.hint ?? ''}`, (p) => ({ key: p.to, to: p.to, title: p.label, note: p.hint })) },
  ].filter((g) => g.hits.length);
  const hits = groups.flatMap((g) => g.hits);
  const cur = Math.min(at, hits.length - 1);
  const go = (h: Hit) => {
    navigate(h.to);
    close();
    setText('');
    input.current?.blur();
  };
  useEffect(() => {
    if (on) document.getElementById(`${id}-${cur}`)?.scrollIntoView({ block: 'nearest' });
  }, [cur, on, id]);

  const keys = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return; // đang gõ dấu tiếng Việt
    if (e.key === 'Escape') {
      if (text) setText('');
      else {
        close();
        input.current?.blur();
      }
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (hits.length) setAt((cur + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length);
    } else if (e.key === 'Enter' && hits[cur]) go(hits[cur]);
  };

  let n = -1;
  return (
    <div ref={box} role="search" className={cx('min-w-0', wide ? 'absolute inset-0 z-10 flex items-center gap-1 bg-nav px-3 min-[1360px]:relative min-[1360px]:inset-auto min-[1360px]:p-0' : 'relative')}>
      {!wide && (
        <button
          type="button"
          aria-label={t('Tìm kiếm')}
          title={t('Tìm kiếm (Ctrl K)')}
          onClick={() => {
            setWide(true);
            requestAnimationFrame(() => input.current?.focus());
          }}
          className="inline-flex size-10 items-center justify-center rounded-lg text-nav-muted transition hover:bg-nav-active hover:text-nav-ink focus-visible:outline-white min-[1360px]:hidden pointer-coarse:size-11"
        >
          <MagnifyingGlass size={20} aria-hidden />
        </button>
      )}
      <div className={cx('relative min-w-0', wide ? 'flex-1 min-[1360px]:w-72' : 'hidden w-72 min-[1360px]:block')}>
        <MagnifyingGlass size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-nav-muted" aria-hidden />
        <input
          ref={input}
          type="text"
          role="combobox"
          aria-label={t('Tìm kiếm')}
          aria-expanded={on}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={on && cur >= 0 ? `${id}-${cur}` : undefined}
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="go"
          maxLength={100}
          placeholder={t('Tìm học sinh, đề, câu hỏi')}
          value={text}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setText(e.target.value);
            setOpen(true);
          }}
          onKeyDown={keys}
          className="h-9 w-full rounded-lg border border-white/20 bg-nav-active/70 pl-9 pr-9 text-[15px] text-nav-ink transition placeholder:text-nav-muted focus-visible:border-white focus-visible:outline-white pointer-coarse:h-11 pointer-coarse:text-base"
        />
        <span className="absolute right-1 top-1/2 flex -translate-y-1/2 items-center text-nav-muted">
          {on && busy ? <CircleNotch size={16} className="mr-2 animate-spin" aria-hidden /> : !text && !wide && <kbd className="mr-1.5 rounded border border-white/25 px-1.5 font-sans text-[11px]">Ctrl K</kbd>}
        </span>
      </div>
      {wide && (
        <button type="button" aria-label={t('Đóng tìm kiếm')} onClick={() => { close(); setText(''); }} className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-nav-muted hover:bg-nav-active hover:text-nav-ink focus-visible:outline-white min-[1360px]:hidden pointer-coarse:size-11">
          <X size={20} aria-hidden />
        </button>
      )}
      {on && (
        <div className="absolute inset-x-2 top-full z-50 max-h-[min(34rem,calc(100dvh-4.5rem))] overflow-y-auto overscroll-contain rounded-2xl border border-line bg-surface p-2 text-ink shadow-2xl min-[1360px]:inset-x-auto min-[1360px]:right-0 min-[1360px]:mt-2 min-[1360px]:w-[27rem]">
          <div id={`${id}-list`} role="listbox" aria-label={t('Kết quả tìm kiếm')}>
            {groups.map((g) => (
              <div key={g.label} role="group" aria-label={g.label} className="pb-1">
                <p className="px-2.5 pb-1 pt-1.5 text-xs font-semibold text-muted" aria-hidden>
                  {g.label}
                </p>
                {g.hits.map((h) => {
                  const i = ++n;
                  return (
                    // Bàn phím dùng ở ô nhập (aria-activedescendant), nên từng dòng chỉ cần nhận chuột và chạm
                    <div key={h.key} id={`${id}-${i}`} role="option" aria-selected={i === cur} onPointerMove={() => i !== cur && setAt(i)} onClick={() => go(h)} className={cx('flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 pointer-coarse:min-h-12', i === cur && 'bg-primary-soft')}>
                      <g.icon size={18} className="shrink-0 text-primary" aria-hidden />
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">{h.title}</span>
                      {h.note && <span className="max-w-[45%] shrink-0 truncate text-xs text-muted">{h.note}</span>}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          <p role="status" className={cx('text-sm', hits.length && !failed ? 'sr-only' : 'px-2.5 py-3 text-muted')}>
            {failed ? t('Chưa tải được một phần kết quả, thử lại sau.') : hits.length ? t('{0} kết quả', hits.length) : busy ? t('Đang tìm...') : t('Không tìm thấy "{0}".', word)}
          </p>
        </div>
      )}
    </div>
  );
}
