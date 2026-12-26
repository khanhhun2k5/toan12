// Chỉnh MathML do Temml dựng cho giống cách LaTeX dàn chữ, vì trình duyệt còn thiếu vài luật khoảng cách.

/** Nội dung cao hơn một dòng: chỉ khi đó cặp \left \right mới cần ngoặc lớn */
const TALL = 'mfrac, msqrt, mroot, mtable, munder, mover, munderover, menclose';
const SCRIPTS = new Set(['msub', 'msup', 'msubsup', 'munder', 'mover', 'munderover', 'mmultiscripts']);

/** `script`: đang ở cỡ chữ chỉ số; `display`: công thức cỡ lớn */
function walk(el: Element, display: boolean, script: boolean) {
  const tag = el.localName;
  if (tag === 'mo' && script) {
    // LaTeX bỏ khoảng cách quanh dấu =, +, → trong chỉ số
    el.setAttribute('lspace', '0em');
    el.setAttribute('rspace', '0em');
  }
  if (tag === 'mstyle') {
    if (el.hasAttribute('displaystyle')) display = el.getAttribute('displaystyle') === 'true';
    if (el.hasAttribute('scriptlevel')) script = Number(el.getAttribute('scriptlevel')) > 0;
  }
  const kids = [...el.children];
  kids.forEach((k, i) => {
    if (SCRIPTS.has(tag) && i > 0) walk(k, false, true);
    else if (tag === 'mfrac') walk(k, false, script || !display);
    else if (tag === 'mtable') walk(k, false, script);
    else walk(k, display, script);
  });
}

export function polishMathml(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  for (const math of doc.querySelectorAll('math')) walk(math, math.getAttribute('display') === 'block' || math.classList.contains('tml-display'), false);

  // Gạch ngang trên: Temml vừa kẻ viền vừa đặt dấu ‾ nên thành hai gạch
  for (const over of doc.querySelectorAll('mover.tml-overline')) {
    const row = doc.createElementNS(over.namespaceURI, 'mrow');
    row.setAttribute('class', 'print-overline');
    if (over.firstElementChild) row.append(over.firstElementChild);
    over.replaceWith(row);
  }

  // LaTeX đặt số mũ theo chữ liền trước; trình duyệt lại đo cả chiều cao ngoặc nên (x-1)², f', C³ bị đẩy lên quá cao
  for (const el of doc.querySelectorAll('msup, msubsup')) {
    const base = el.firstElementChild;
    if (!base || base.localName === 'mo' || base.matches(TALL) || base.querySelector(TALL)) continue;
    const pad = doc.createElementNS(el.namespaceURI, 'mpadded');
    pad.setAttribute('height', '0.55em');
    base.replaceWith(pad);
    pad.append(base);
  }

  // \varnothing của Temml là dấu đường kính, nhiều font toán không có
  for (const mi of doc.querySelectorAll('mi, mo, mtext')) if (mi.textContent === '⌀') mi.textContent = '∅';

  // Chữ f, j nghiêng thò sang trái, dính vào chữ đứng trước công thức
  for (const math of doc.querySelectorAll('math')) if (/^[fj]/.test(math.textContent ?? '')) math.classList.add('print-overhang');

  // Gạch phân số đúng 1px: bề dày lẻ của font bị làm tròn lúc 1px lúc 2px nên trong một đề có gạch đậm gạch nhạt
  for (const frac of doc.querySelectorAll('mfrac:not([linethickness])')) frac.setAttribute('linethickness', '1px');

  for (const mo of doc.querySelectorAll('mo')) {
    // Ngoặc phải vô hình của hệ phương trình vẫn chiếm chỗ
    if (!mo.textContent && mo.getAttribute('fence') === 'true') {
      mo.setAttribute('lspace', '0em');
      mo.setAttribute('rspace', '0em');
    }
    // Mũi tên vectơ dài hai chữ trở lên: có font không kéo dài được, dùng chung mũi tên của Termes
    if (/^[→←↔]$/.test(mo.textContent ?? '') && mo.getAttribute('stretchy') === 'true') mo.classList.add('print-arrow');
    // Vạch trị tuyệt đối ôm vừa nội dung, không kéo dài xuống dưới cho đối xứng
    if (mo.textContent === '|' && mo.getAttribute('stretchy') === 'true') mo.setAttribute('symmetric', 'false');
    // Dấu hiệu tập hợp: mỗi font vẽ ∖ một cỡ, có font không có; dấu \ thì font nào cũng cân đối
    if (mo.textContent === '∖') {
      mo.textContent = '\\';
      if (!mo.hasAttribute('lspace')) {
        mo.setAttribute('lspace', '0.2222em');
        mo.setAttribute('rspace', '0.2222em');
      }
    }
    if (mo.getAttribute('form') === 'prefix' && mo.getAttribute('stretchy') === 'true' && mo.parentElement) {
      const row = mo.parentElement;
      if (!row.querySelector(TALL)) for (const k of row.children) if (k.localName === 'mo' && k.getAttribute('fence') === 'true') k.setAttribute('stretchy', 'false');
    }
  }
  return doc.body.innerHTML;
}
