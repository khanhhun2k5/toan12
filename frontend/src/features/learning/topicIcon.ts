import { searchNormalize } from '@toan12/shared';
import { Bars, Dice, FunctionIcon, Integral, Sphere, Tag, Vector, type Icon } from '../../components/icons';

const RULES: [RegExp, Icon][] = [
  [/mat cau|khoi|hinh non|hinh tru/, Sphere],
  [/tich phan|nguyen ham/, Integral],
  [/xac suat|to hop/, Dice],
  [/thong ke|so lieu/, Bars],
  [/vecto|toa do|duong thang|mat phang|khong gian/, Vector],
  [/ham so|dao ham|cuc tri|khao sat|logarit|ham mu|gioi han/, FunctionIcon],
];
/** Icon gợi hình theo tên chủ đề do gia sư đặt; không khớp thì dùng nhãn chung. */
export function topicIcon(topic: string): Icon {
  const t = searchNormalize(topic);
  return RULES.find(([re]) => re.test(t))?.[1] ?? Tag;
}
