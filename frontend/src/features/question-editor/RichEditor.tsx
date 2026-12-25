// Ô soạn thảo trực quan: gõ chữ như Word, công thức và hình hiện đúng như học sinh thấy, bấm vào là sửa.
// Dữ liệu vào/ra vẫn là LaTeX (xem shared/src/richText.ts) nên ngân hàng câu, bản in, xuất ex_test không đổi.
//
// DOM KHÔNG do React quản lý: React chỉ dựng lại khi `value` đổi từ bên ngoài. Nhờ vậy bộ gõ tiếng Việt
// (Unikey, Telex của hệ điều hành) không bị ngắt giữa chừng khi đang ghép dấu.
import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react';
import { FunctionIcon, ImageSquare, TextB, TextItalic, TextUnderline } from '../../components/icons';
import katex from 'katex';
import { parseRich, serializeRich, tikzHash, type FigureMap, type Marks, type RichNode, t } from '@toan12/shared';
import { renderContent } from '../../components/MathText';
import { Button, TextArea, cx } from '../../components/ui';
import { Dialog } from '../../components/Dialog';
import { FormulaDialog, type FormulaValue } from './FormulaDialog';

export const TIKZ_SAMPLE =
  '\\begin{tikzpicture}\n  \\draw[->] (-0.5,0) -- (4,0) node[right] {$x$};\n  \\draw[->] (0,-0.5) -- (0,3) node[above] {$y$};\n  \\draw[thick,blue] (0,0) parabola (3,2.5);\n\\end{tikzpicture}';

/** Ký tự rỗng cạnh công thức để con trỏ có chỗ đứng ở đầu/cuối dòng; không bao giờ lưu lại. */
const ZWSP = '\u200b';
type ChipNode = Exclude<RichNode, { t: 'text' }>;
const chipData = new WeakMap<Element, ChipNode>();
const isChip = (n: Node | null | undefined): n is HTMLElement => !!n && n.nodeType === 1 && chipData.has(n as Element);
const isTail = (n: Node) => n.nodeType === 1 && (n as HTMLElement).dataset.tail !== undefined;

// ---------- node <-> DOM ----------

function chipHtml(n: ChipNode, figures: FigureMap): string {
  if (n.t === 'math') return katex.renderToString(n.tex, { displayMode: n.display, throwOnError: false, trust: false, strict: 'ignore' });
  return renderContent(n.t === 'tikz' ? n.code : n.src, figures);
}

function makeChip(n: ChipNode, figures: FigureMap): HTMLElement {
  const el = document.createElement('span');
  el.contentEditable = 'false';
  const block = n.t === 'tikz' || (n.t === 'math' && n.display) || (n.t === 'raw' && n.src.startsWith('\\begin'));
  el.className = cx('rich-chip', block && 'rich-chip-block', n.t !== 'math' && 'math-content');
  el.setAttribute('role', 'button');
  el.tabIndex = -1;
  el.title = n.t === 'math' ? t('Bấm để sửa công thức') : n.t === 'tikz' ? t('Bấm để sửa mã hình') : t('Bấm để sửa phần này');
  el.innerHTML = chipHtml(n, figures); // KaTeX (trust: false) hoặc renderContent đã escape/làm sạch
  chipData.set(el, n);
  return el;
}

function toDom(nodes: RichNode[], figures: FigureMap): DocumentFragment {
  const frag = document.createDocumentFragment();
  for (const n of nodes) {
    if (n.t !== 'text') {
      frag.append(makeChip(n, figures));
      continue;
    }
    let node: Node = document.createTextNode(n.text);
    for (const [on, tag] of [[n.u, 'u'], [n.i, 'i'], [n.b, 'b']] as const)
      if (on) {
        const w = document.createElement(tag);
        w.append(node);
        node = w;
      }
    frag.append(node);
  }
  return frag;
}

function fromDom(root: Node, marks: Marks = {}, out: RichNode[] = []): RichNode[] {
  root.childNodes.forEach((n) => {
    if (isTail(n)) return;
    if (isChip(n)) out.push(chipData.get(n)!);
    else if (n.nodeType === 3) {
      const text = (n.nodeValue ?? '').replaceAll(ZWSP, '');
      if (text) out.push({ t: 'text', text, ...marks });
    } else if (n.nodeType === 1) {
      const tag = n.nodeName;
      if (tag === 'BR') out.push({ t: 'text', text: '\n' });
      else {
        if ((tag === 'DIV' || tag === 'P') && out.length) out.push({ t: 'text', text: '\n' });
        fromDom(n, { b: marks.b || tag === 'B' || tag === 'STRONG', i: marks.i || tag === 'I' || tag === 'EM', u: marks.u || tag === 'U' }, out);
      }
    }
  });
  return out;
}

/** Bảo đảm: <br> cuối để dòng trống cuối có chiều cao, và ZWSP ở chỗ con trỏ không đứng được (đầu, cuối, giữa hai chip). */
function ensureCaretSpots(root: HTMLElement) {
  let tail = root.lastChild;
  if (!tail || !isTail(tail)) {
    root.querySelectorAll('[data-tail]').forEach((e) => e.remove());
    tail = document.createElement('br');
    (tail as HTMLElement).dataset.tail = '';
    root.append(tail);
  }
  root.querySelectorAll('.rich-chip').forEach((chip) => {
    if (!isChip(chip)) return;
    if (!chip.previousSibling || isChip(chip.previousSibling)) chip.before(ZWSP);
    if (!chip.nextSibling || isTail(chip.nextSibling)) chip.after(ZWSP);
  });
}

// ---------- Vị trí con trỏ: đếm phẳng, mỗi ký tự 1, mỗi chip 1 ----------

function offsetOf(root: HTMLElement, node: Node, off: number): number {
  let count = 0;
  let found = false;
  const walk = (n: Node) => {
    if (found) return;
    if (n === node && n.nodeType === 3) {
      count += (n.nodeValue ?? '').slice(0, off).replaceAll(ZWSP, '').length;
      found = true;
    } else if (n.nodeType === 3) count += (n.nodeValue ?? '').replaceAll(ZWSP, '').length;
    else if (isChip(n)) {
      if (n.contains(node)) found = true;
      else count += 1;
    } else {
      const kids = [...n.childNodes];
      for (let k = 0; k <= kids.length; k++) {
        if (found) return;
        if (n === node && k === off) {
          found = true;
          return;
        }
        if (k < kids.length) walk(kids[k]!);
      }
    }
  };
  walk(root);
  return count;
}

function placeCaret(root: HTMLElement, target: number) {
  let left = target;
  let done = false;
  const r = document.createRange();
  const walk = (n: Node) => {
    if (done) return;
    if (n.nodeType === 3) {
      const v = n.nodeValue ?? '';
      const len = v.replaceAll(ZWSP, '').length;
      if (left <= len) {
        let k = 0;
        for (let seen = 0; seen < left || v[k] === ZWSP; k++) if (v[k] !== ZWSP) seen++;
        r.setStart(n, k);
        done = true;
      } else left -= len;
    } else if (isChip(n)) left -= 1;
    else if (!isTail(n)) n.childNodes.forEach(walk);
  };
  root.childNodes.forEach(walk);
  if (!done) r.setStart(root, Math.max(0, root.childNodes.length - 1));
  r.collapse(true);
  const sel = getSelection();
  sel?.removeAllRanges();
  sel?.addRange(r);
}

// ---------- Component ----------

interface Props {
  value: string;
  onChange: (latex: string) => void;
  label: string;
  figures: FigureMap;
  placeholder?: string;
  /** Một dòng, thanh công cụ gọn (dùng cho phương án) */
  compact?: boolean;
  describedBy?: string;
}
interface Snapshot {
  tex: string;
  /** Giữ cả dấu cách cuối dòng mà LaTeX đã lược bớt */
  nodes: RichNode[];
  caret: number;
}

export function RichEditor({ value, onChange, label, figures, placeholder, compact, describedBy }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const emitted = useRef<string | null>(null);
  const figs = useRef(figures);
  figs.current = figures;
  const change = useRef(onChange);
  change.current = onChange;
  const undo = useRef<Snapshot[]>([]);
  const redo = useRef<Snapshot[]>([]);
  const lastPush = useRef(0);
  const composing = useRef(false);
  const lastCaret = useRef<number | null>(null);
  const [empty, setEmpty] = useState(!value.trim());
  const [formula, setFormula] = useState<{ value: FormulaValue; chip: HTMLElement | null } | null>(null);
  const [source, setSource] = useState<{ node: Extract<ChipNode, { t: 'tikz' | 'raw' }>; chip: HTMLElement | null; text: string } | null>(null);

  const draw = (nodes: RichNode[]) => {
    const el = root.current!;
    el.replaceChildren(toDom(nodes, figs.current));
    ensureCaretSpots(el);
    setEmpty(nodes.length === 0);
  };

  // Khi hộp thoại modal còn mở, trình duyệt từ chối focus vào ô soạn. Việc cần làm sau khi đóng được
  // giữ lại đây và chạy ngay sau khi hộp thoại đã biến mất, để thầy/cô gõ tiếp không mất ký tự nào.
  const afterClose = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (formula || source) return;
    const run = afterClose.current;
    afterClose.current = null;
    run?.();
  }, [formula, source]);
  const closeThen = (run: () => void) => {
    afterClose.current = run;
    setFormula(null);
    setSource(null);
  };

  // Dựng DOM khi giá trị đổi từ ngoài (mở câu khác, đổi chế độ), không phải do chính ô này vừa phát ra
  useEffect(() => {
    if (value === emitted.current) return;
    emitted.current = value;
    const nodes = parseRich(value);
    undo.current = [{ tex: value, nodes, caret: 0 }];
    redo.current = [];
    draw(nodes);
  }, [value]);

  // Hình vừa render xong: vẽ lại các chip hình tại chỗ
  useEffect(() => {
    root.current?.querySelectorAll('.rich-chip').forEach((c) => {
      const n = chipData.get(c);
      if (n && n.t !== 'math') c.innerHTML = chipHtml(n, figures);
    });
  }, [figures]);

  const caret = (): number | null => {
    const s = getSelection();
    const el = root.current;
    if (!el || !s?.rangeCount || !el.contains(s.anchorNode)) return null;
    const r = s.getRangeAt(0);
    return offsetOf(el, r.startContainer, r.startOffset);
  };

  /** Đọc DOM, báo ra ngoài và ghi lịch sử hoàn tác. `step`: thao tác riêng lẻ, không gộp với chữ vừa gõ. */
  const emit = (step = false) => {
    const el = root.current!;
    ensureCaretSpots(el);
    const nodes = fromDom(el);
    const tex = serializeRich(nodes);
    setEmpty(nodes.length === 0);
    const now = Date.now();
    const snap = { tex, nodes, caret: caret() ?? 0 };
    if (step || now - lastPush.current > 800 || undo.current.length < 2) undo.current.push(snap);
    else undo.current[undo.current.length - 1] = snap;
    if (undo.current.length > 200) undo.current.shift();
    lastPush.current = step ? 0 : now;
    redo.current = [];
    if (tex !== emitted.current) {
      emitted.current = tex;
      change.current(tex);
    }
  };

  const travel = (from: Snapshot[], to: Snapshot[], keep: number) => {
    if (from.length <= keep) return;
    to.push(from.pop()!);
    const snap = keep ? from[from.length - 1]! : to.pop()!;
    if (!keep) undo.current.push(snap);
    draw(snap.nodes);
    placeCaret(root.current!, snap.caret);
    emitted.current = snap.tex;
    lastPush.current = 0;
    change.current(snap.tex);
  };

  const focusBack = () => {
    root.current?.focus();
    if (lastCaret.current !== null) placeCaret(root.current!, lastCaret.current);
  };

  const insertNodes = (nodes: RichNode[]) => {
    const el = root.current!;
    if (caret() === null) {
      el.focus();
      placeCaret(el, lastCaret.current ?? Number.MAX_SAFE_INTEGER);
    }
    const r = getSelection()!.getRangeAt(0);
    r.deleteContents();
    const frag = toDom(nodes, figs.current);
    const last = frag.lastChild;
    if (!last) return;
    r.insertNode(frag);
    ensureCaretSpots(el);
    r.setStartAfter(last);
    // Đứng sau ZWSP kế bên chip để ký tự gõ tiếp nằm ngoài công thức
    const next = last.nextSibling;
    if (isChip(last) && next?.nodeType === 3 && next.nodeValue?.startsWith(ZWSP)) r.setStart(next, 1);
    r.collapse(true);
    const sel = getSelection()!;
    sel.removeAllRanges();
    sel.addRange(r);
    emit(true);
  };

  /** Chip ngay trước (dir -1) hoặc ngay sau (dir 1) con trỏ, bỏ qua ZWSP. */
  const chipBeside = (dir: -1 | 1): HTMLElement | null => {
    const s = getSelection();
    if (!s?.isCollapsed || !s.anchorNode) return null;
    let n: Node | null = s.anchorNode;
    if (n.nodeType === 3) {
      const v = n.nodeValue ?? '';
      if ((dir < 0 ? v.slice(0, s.anchorOffset) : v.slice(s.anchorOffset)).replaceAll(ZWSP, '')) return null;
      while (n && n !== root.current && !(dir < 0 ? n.previousSibling : n.nextSibling)) n = n.parentNode;
      if (!n || n === root.current) return null;
      n = dir < 0 ? n.previousSibling : n.nextSibling;
    } else n = n.childNodes[dir < 0 ? s.anchorOffset - 1 : s.anchorOffset] ?? null;
    while (n && n.nodeType === 3 && !(n.nodeValue ?? '').replaceAll(ZWSP, '')) n = dir < 0 ? n.previousSibling : n.nextSibling;
    return isChip(n) ? n : null;
  };

  const removeChip = (chip: HTMLElement) => {
    const at = offsetOf(root.current!, chip.parentNode!, [...chip.parentNode!.childNodes].indexOf(chip));
    chip.remove();
    ensureCaretSpots(root.current!);
    root.current!.focus();
    placeCaret(root.current!, at);
    emit(true);
  };

  const openChip = (chip: HTMLElement) => {
    const n = chipData.get(chip)!;
    if (n.t === 'math') setFormula({ value: { tex: n.tex, display: n.display }, chip });
    else setSource({ node: n, chip, text: n.t === 'tikz' ? n.code : n.src });
  };
  const newFormula = () => {
    lastCaret.current = caret() ?? lastCaret.current;
    setFormula({ value: { tex: '', display: false }, chip: null });
  };
  const applyChip = (chip: HTMLElement | null, node: ChipNode) => {
    if (!chip?.isConnected) {
      focusBack();
      insertNodes([node]);
      return;
    }
    const next = makeChip(node, figs.current);
    chip.replaceWith(next);
    ensureCaretSpots(root.current!);
    root.current!.focus();
    const parent = next.parentNode!;
    placeCaret(root.current!, offsetOf(root.current!, parent, [...parent.childNodes].indexOf(next) + 1));
    emit(true);
  };

  /** Mã vừa sửa có thể đã thành nhiều phần (hình, chữ, công thức): đọc lại rồi thay vào chỗ cũ. */
  const applySource = (chip: HTMLElement | null, text: string) => {
    if (!text) {
      if (chip) removeChip(chip);
      else focusBack();
      return;
    }
    const nodes = parseRich(text);
    if (nodes.length === 1 && nodes[0]!.t !== 'text') return applyChip(chip, nodes[0] as ChipNode);
    focusBack();
    if (chip?.isConnected) {
      const r = document.createRange();
      r.selectNode(chip);
      getSelection()!.removeAllRanges();
      getSelection()!.addRange(r);
    }
    insertNodes(nodes);
  };

  const mark = (cmd: 'bold' | 'italic' | 'underline') => {
    if (caret() === null) focusBack();
    document.execCommand('styleWithCSS', false, 'false');
    document.execCommand(cmd);
    emit(true);
  };

  /** Người quen LaTeX gõ $x^2$: vừa gõ dấu $ đóng thì biến thành công thức. */
  const autoFormula = (): boolean => {
    const s = getSelection();
    const n = s?.anchorNode;
    if (!s?.isCollapsed || n?.nodeType !== 3) return false;
    const before = (n.nodeValue ?? '').slice(0, s.anchorOffset);
    const m = /\$([^$\n]*[^$\s\\])\$$/.exec(before);
    if (!m) return false;
    const r = document.createRange();
    r.setStart(n, m.index);
    r.setEnd(n, s.anchorOffset);
    s.removeAllRanges();
    s.addRange(r);
    insertNodes([{ t: 'math', tex: m[1]!.replaceAll(ZWSP, '').trim(), display: false }]);
    return true;
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (composing.current || e.nativeEvent.isComposing) return;
    const mod = e.ctrlKey || e.metaKey;
    const k = e.key.toLowerCase();
    if (mod && !e.altKey && k === 'z') {
      e.preventDefault();
      if (e.shiftKey) travel(redo.current, redo.current, 0);
      else travel(undo.current, redo.current, 1);
    } else if (mod && k === 'y') {
      e.preventDefault();
      travel(redo.current, redo.current, 0);
    } else if (mod && k === 'm') {
      e.preventDefault();
      newFormula();
    } else if (mod && (k === 'b' || k === 'i' || k === 'u')) {
      e.preventDefault();
      if (!compact) mark(k === 'b' ? 'bold' : k === 'i' ? 'italic' : 'underline');
    } else if (e.key === 'Enter' && !mod) {
      e.preventDefault();
      if (!compact) insertNodes([{ t: 'text', text: '\n' }]);
    } else if (e.key === 'Backspace' || e.key === 'Delete') {
      const chip = chipBeside(e.key === 'Backspace' ? -1 : 1);
      if (chip) {
        e.preventDefault();
        removeChip(chip);
      }
    }
  };

  const copy = (e: ClipboardEvent, cut: boolean) => {
    const s = getSelection();
    if (!s?.rangeCount || s.isCollapsed) return;
    e.preventDefault();
    const r = s.getRangeAt(0);
    // cloneContents mất WeakMap: gắn lại dữ liệu theo thứ tự chip
    const chips = [...root.current!.querySelectorAll('.rich-chip')].filter((c) => r.intersectsNode(c));
    const box = document.createElement('div');
    box.append(r.cloneContents());
    box.querySelectorAll('.rich-chip').forEach((c, k) => chips[k] && chipData.set(c, chipData.get(chips[k])!));
    e.clipboardData.setData('text/plain', serializeRich(fromDom(box)));
    if (cut) {
      r.deleteContents();
      emit(true);
    }
  };
  const onPaste = (e: ClipboardEvent) => {
    e.preventDefault();
    const text = e.clipboardData.getData('text/plain').replace(/\r\n?/g, '\n').replaceAll(ZWSP, '');
    if (!text) return;
    const latex = /\$[^$]+\$|\\[a-zA-Z(\\[]/.test(text);
    let nodes: RichNode[] = latex ? parseRich(text) : [{ t: 'text', text }];
    if (compact) nodes = nodes.map((n) => (n.t === 'text' ? { ...n, text: n.text.replace(/\n+/g, ' ') } : n));
    insertNodes(nodes);
  };

  const tool = 'inline-flex min-h-10 min-w-10 items-center justify-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold transition hover:bg-primary-soft pointer-coarse:min-h-11 pointer-coarse:min-w-11';
  const formulaButton = (
    <button type="button" className={cx(tool, 'text-primary')} title={t('Chèn công thức (Ctrl+M)')} aria-label={t('Chèn công thức vào {0}', label.toLowerCase())} onMouseDown={(e) => e.preventDefault()} onClick={newFormula}>
      <FunctionIcon size={20} weight="bold" aria-hidden /> {!compact && t('Công thức')}
    </button>
  );

  return (
    <div className="min-w-0 flex-1">
      <div className={cx('rounded-xl border border-control bg-surface transition focus-within:border-primary focus-within:ring-1 focus-within:ring-primary', compact && 'flex items-center pr-1')}>
        {!compact && (
          <div role="toolbar" aria-label={t('Định dạng {0}', label.toLowerCase())} className="flex flex-wrap items-center gap-0.5 border-b border-line p-1">
            {formulaButton}
            {([['bold', t('Chữ đậm'), TextB], ['italic', t('Chữ nghiêng'), TextItalic], ['underline', t('Gạch chân'), TextUnderline]] as const).map(([cmd, name, Icon]) => (
              <button key={cmd} type="button" className={tool} aria-label={name} title={name} onMouseDown={(e) => e.preventDefault()} onClick={() => mark(cmd)}>
                <Icon size={18} weight="bold" aria-hidden />
              </button>
            ))}
            <button
              type="button"
              className={tool}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                lastCaret.current = caret() ?? lastCaret.current;
                setSource({ node: { t: 'tikz', code: '' }, chip: null, text: TIKZ_SAMPLE });
              }}
            >
              <ImageSquare size={18} weight="bold" aria-hidden />{t(' Hình')}
            </button>
          </div>
        )}
        <div
          ref={root}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline={!compact}
          aria-label={label}
          aria-describedby={describedBy}
          data-placeholder={empty ? placeholder : undefined}
          spellCheck={false}
          className={cx('rich-editor min-w-0 px-3.5 py-2.5 text-[17px] leading-8 break-words whitespace-pre-wrap outline-none', compact ? 'min-h-11 flex-1 !py-1.5' : 'min-h-32 fit:min-h-24')}
          onInput={() => {
            if (!composing.current && !autoFormula()) emit();
          }}
          onCompositionStart={() => (composing.current = true)}
          onCompositionEnd={() => {
            composing.current = false;
            emit();
          }}
          onBeforeInput={(e) => {
            // Hoàn tác của trình duyệt không hiểu chip; dùng lịch sử riêng (Ctrl+Z, menu chuột phải, lắc máy)
            const type = (e.nativeEvent as InputEvent).inputType;
            if (type === 'historyUndo' || type === 'historyRedo') e.preventDefault();
          }}
          onKeyDown={onKeyDown}
          onBlur={() => (lastCaret.current = caret() ?? lastCaret.current)}
          onPaste={onPaste}
          onCopy={(e) => copy(e, false)}
          onCut={(e) => copy(e, true)}
          onDrop={(e) => e.preventDefault()}
          onClick={(e) => {
            const chip = (e.target as Element).closest('.rich-chip');
            if (isChip(chip)) openChip(chip);
          }}
        />
        {compact && formulaButton}
      </div>
      <FormulaDialog
        value={formula?.value ?? null}
        isNew={!formula?.chip}
        onClose={() => closeThen(focusBack)}
        onSave={(v) => {
          const chip = formula?.chip ?? null;
          closeThen(() => applyChip(chip, { t: 'math', ...v }));
        }}
        onDelete={() => {
          const chip = formula?.chip;
          closeThen(() => chip && removeChip(chip));
        }}
      />
      <SourceDialog
        state={source}
        onText={(text) => setSource((s) => s && { ...s, text })}
        onClose={() => closeThen(focusBack)}
        onSave={() => {
          const { chip, text } = source!;
          closeThen(() => applySource(chip, text.trim()));
        }}
      />
    </div>
  );
}

function SourceDialog({ state, onText, onClose, onSave }: { state: { node: ChipNode; text: string; chip: HTMLElement | null } | null; onText: (t: string) => void; onClose: () => void; onSave: () => void }) {
  if (!state) return null;
  const tikz = state.node.t === 'tikz';
  return (
    <Dialog
      open
      wide
      onClose={onClose}
      title={tikz ? (state.chip ? t('Sửa hình') : t('Chèn hình')) : t('Sửa đoạn đặc biệt')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('Huỷ')}
          </Button>
          <Button onClick={onSave}>{state.chip ? t('Xong') : t('Chèn')}</Button>
        </>
      }
    >
      <p className="text-muted">
        {tikz
          ? t('Hình được vẽ bằng mã TikZ. Sửa xong, bấm "Render hình" ở mục Hình để học sinh nhìn thấy.')
          : t('Đoạn này dùng lệnh LaTeX mà trình soạn trực quan chưa hỗ trợ, nên sửa bằng mã. Xoá hết mã để bỏ đoạn này.')}
      </p>
      <TextArea aria-label={tikz ? t('Mã TikZ') : t('Mã LaTeX')} rows={12} value={state.text} onChange={(e) => onText(e.target.value)} className="font-mono !text-sm" spellCheck={false} />
      {tikz && state.node.t === 'tikz' && state.chip && tikzHash(state.text) !== tikzHash(state.node.code) && <p className="text-sm text-warn">{t('Mã hình đã đổi nên cần render lại.')}</p>}
    </Dialog>
  );
}
