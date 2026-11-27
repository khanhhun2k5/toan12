// Trợ lý sinh câu hỏi Toán 12 bằng Google Gemini (REST generateContent, đầu ra JSON theo schema).
// Khoá API chỉ nằm ở Worker (secret GEMINI_API_KEY), không bao giờ trả về trình duyệt, không ghi log.
import { validateQuestion, type Level, type QuestionInput } from '@toan12/shared';
import { HttpError } from '../lib/http';

export const DEFAULT_MODEL = 'gemini-3.8-flash';
export const MAX_PER_CALL = 20;
const API = 'https://generativelanguage.googleapis.com/v1beta/models';

export interface GenerateRequest {
  topic: string;
  subtopic: string;
  counts: { mcq: number; tf: number; short: number };
  level: Level;
  notes: string;
}

/** Một câu theo schema trả về của model (đáp án tách theo dạng cho schema đơn giản). */
interface RawQuestion {
  type?: unknown;
  content?: unknown;
  options?: unknown;
  answer_mcq?: unknown;
  answer_tf?: unknown;
  answer_short?: unknown;
  solution?: unknown;
  level?: unknown;
}

const SYSTEM = `Bạn là giáo viên Toán THPT giàu kinh nghiệm, chuyên soạn đề Toán 12 theo cấu trúc thi tốt nghiệp THPT từ 2025 của Bộ GD&ĐT.
Ba dạng câu:
- "mcq": trắc nghiệm 4 phương án, đúng MỘT phương án. options có đúng 4 chuỗi, KHÔNG ghi "A." "B." ở đầu. answer_mcq là "A", "B", "C" hoặc "D".
- "tf": câu đúng/sai gồm phần dẫn và đúng 4 mệnh đề a), b), c), d) (options có 4 chuỗi, không ghi "a)" ở đầu). answer_tf là mảng 4 giá trị true/false. Nên có cả mệnh đề đúng và sai.
- "short": trả lời ngắn, options là mảng rỗng. answer_short là số điền được vào 4 ô: tối đa 4 ký tự gồm chữ số, dấu "-" và dấu phẩy thập phân "," (ví dụ "12", "-3", "2,5", "0,75"). Nếu kết quả lẻ, ghi rõ trong đề "làm tròn đến hàng phần mười/phần trăm".
Quy tắc trình bày:
- Viết tiếng Việt chuẩn, rõ ràng, đúng thuật ngữ SGK.
- Mọi công thức đặt trong $...$ (hoặc $$...$$ cho công thức riêng dòng), cú pháp LaTeX tương thích KaTeX. Dùng dấu phẩy thập phân kiểu Việt Nam, ví dụ $2{,}5$.
- KHÔNG dùng hình vẽ, TikZ, ảnh, bảng phức tạp; đề phải tự đủ dữ kiện bằng lời và công thức.
- solution: lời giải đầy đủ từng bước, ngắn gọn, kết luận rõ đáp án.
- level: 1 nhận biết, 2 thông hiểu, 3 vận dụng, 4 vận dụng cao.
Trước khi ghi đáp án, hãy tự giải lại để chắc chắn đáp án đúng và duy nhất. Các câu không trùng nhau, số liệu đa dạng.`;

const SCHEMA = {
  type: 'object',
  properties: {
    questions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          type: { type: 'string', enum: ['mcq', 'tf', 'short'] },
          content: { type: 'string', description: 'Đề bài (LaTeX trong $...$)' },
          options: { type: 'array', items: { type: 'string' }, description: '4 phương án (mcq) / 4 mệnh đề (tf) / rỗng (short)' },
          answer_mcq: { type: ['string', 'null'], enum: ['A', 'B', 'C', 'D', null] },
          answer_tf: { type: ['array', 'null'], items: { type: 'boolean' } },
          answer_short: { type: ['string', 'null'] },
          solution: { type: 'string' },
          level: { type: 'integer', minimum: 1, maximum: 4 },
        },
        required: ['type', 'content', 'options', 'answer_mcq', 'answer_tf', 'answer_short', 'solution', 'level'],
      },
    },
  },
  required: ['questions'],
};

export function buildPrompt(r: GenerateRequest): string {
  const parts = [
    r.counts.mcq ? `${r.counts.mcq} câu trắc nghiệm (mcq)` : '',
    r.counts.tf ? `${r.counts.tf} câu đúng/sai (tf)` : '',
    r.counts.short ? `${r.counts.short} câu trả lời ngắn (short)` : '',
  ].filter(Boolean);
  return [
    `Soạn ${parts.join(', ')} cho học sinh lớp 12.`,
    `Chủ đề: ${r.topic}.`,
    r.subtopic ? `Dạng bài: ${r.subtopic}.` : '',
    `Mức độ chủ yếu: ${r.level} (có thể lệch ±1 cho đa dạng).`,
    r.notes ? `Yêu cầu thêm của giáo viên: ${r.notes}` : '',
    'Trả về JSON đúng schema, giữ thứ tự: mcq trước, rồi tf, rồi short.',
  ]
    .filter(Boolean)
    .join('\n');
}

/** Chuyển câu model trả về thành QuestionInput hợp lệ, hoặc null nếu hỏng. */
export function toQuestionInput(raw: RawQuestion, r: GenerateRequest): QuestionInput | null {
  const type = raw.type;
  let answer: unknown;
  if (type === 'mcq') answer = { type, value: typeof raw.answer_mcq === 'string' ? raw.answer_mcq.trim().toUpperCase() : null };
  else if (type === 'tf') answer = { type, value: raw.answer_tf };
  else if (type === 'short') answer = { type, value: typeof raw.answer_short === 'string' ? raw.answer_short.trim().replace('.', ',') : null };
  else return null;
  const strip = (o: unknown) => (typeof o === 'string' ? o.replace(/^\s*(?:[A-Da-d][.)]|\([a-d]\))\s+/, '') : o);
  const v = validateQuestion({
    type,
    content: raw.content,
    options: type === 'short' ? [] : Array.isArray(raw.options) ? raw.options.map(strip) : [],
    answer,
    solution: typeof raw.solution === 'string' ? raw.solution : '',
    topic: r.topic,
    subtopic: r.subtopic,
    level: Number.isInteger(raw.level) && Number(raw.level) >= 1 && Number(raw.level) <= 4 ? raw.level : r.level,
    tags: ['AI'],
    figures: {},
  });
  return v.ok ? v.value : null;
}

/** Lấy văn bản JSON từ phản hồi generateContent (bỏ hàng rào ``` nếu model lỡ thêm). */
export function extractText(data: unknown): string {
  const cands = (data as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] })?.candidates;
  const parts = cands?.[0]?.content?.parts ?? [];
  const text = parts.filter((p) => !p.thought && typeof p.text === 'string').map((p) => p.text).join('');
  return text.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
}

async function call(url: string, key: string, body: unknown): Promise<Response> {
  try {
    return await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify(body),
    });
  } catch {
    throw new HttpError(502, 'Không kết nối được tới Gemini, thầy/cô thử lại sau.', 'AI_UNAVAILABLE');
  }
}

export async function generateQuestions(
  key: string,
  model: string,
  r: GenerateRequest,
): Promise<{ questions: QuestionInput[]; dropped: number }> {
  const url = `${API}/${encodeURIComponent(model)}:generateContent`;
  const base = {
    systemInstruction: { parts: [{ text: SYSTEM }] },
    contents: [{ role: 'user', parts: [{ text: buildPrompt(r) }] }],
  };
  let res = await call(url, key, { ...base, generationConfig: { responseFormat: { text: { mimeType: 'APPLICATION_JSON', schema: SCHEMA } } } });
  // Model/phiên bản API cũ chưa có responseFormat: thử lại bằng trường cũ.
  if (res.status === 400) {
    const t = await res.clone().text();
    if (/responseFormat|Unknown name/i.test(t)) {
      res = await call(url, key, { ...base, generationConfig: { responseMimeType: 'application/json', responseJsonSchema: SCHEMA } });
    }
  }
  if (res.status === 429) throw new HttpError(429, 'Gemini báo đã hết lượt (gói miễn phí giới hạn theo phút/ngày). Thầy/cô thử lại sau ít phút hoặc ngày mai.', 'AI_QUOTA');
  if (res.status === 400 || res.status === 401 || res.status === 403) {
    const t = await res.text();
    if (/API key|API_KEY|permission|PERMISSION_DENIED|UNAUTHENTICATED/i.test(t))
      throw new HttpError(502, 'Khoá Gemini không hợp lệ hoặc chưa được cấp quyền. Kiểm tra lại GEMINI_API_KEY.', 'AI_KEY');
    throw new HttpError(502, 'Gemini từ chối yêu cầu (có thể tên model không đúng). Kiểm tra biến GEMINI_MODEL.', 'AI_BAD_REQUEST');
  }
  if (!res.ok) throw new HttpError(502, 'Gemini đang lỗi, thầy/cô thử lại sau.', 'AI_UNAVAILABLE');

  let parsed: { questions?: RawQuestion[] };
  try {
    parsed = JSON.parse(extractText(await res.json())) as { questions?: RawQuestion[] };
  } catch {
    throw new HttpError(502, 'Gemini trả về dữ liệu không đọc được, thầy/cô bấm sinh lại.', 'AI_BAD_OUTPUT');
  }
  const raws = Array.isArray(parsed.questions) ? parsed.questions.slice(0, MAX_PER_CALL) : [];
  const questions = raws.map((q) => toQuestionInput(q, r)).filter((q): q is QuestionInput => q !== null);
  return { questions, dropped: raws.length - questions.length };
}
