/** Điền `{tên}` trong lời kịch bản. Dùng ở cả app lẫn trang 3D (trang không có i18next). */
export const fill = (text: string, values: Record<string, string | number>): string =>
  text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''));

/**
 * Chỗ không được xuống dòng trong mọi chuỗi của `value`: tên không bị tách ("SKY MOBILE", "WiFi 6"), số không rời đơn vị / từ đi sau
 * ("4,2 Gbps", "10 × 10 cm", "1 đổi 1"; số trong tên máy "L13" thì không), số cuối câu không nằm trơ một dòng ("ngày 5"), dấu "·" không
 * đứng đầu dòng, từ có gạch nối đi liền ("3‑day").
 */
export function bind<T>(value: T): T {
  if (typeof value === 'string')
    return value
      .replace(/(SKY|ZTELink|WiFi|5G) (?=MOBILE|JP|L13|\d)/g, '$1\u00a0')
      .replace(/\b1 (\S+) 1\b/g, '1\u00a0$1\u00a01')
      .replace(/(?<![A-Za-z\d.,])([\d.,]*[\d×]) (?=\S)/g, '$1\u00a0')
      .replace(/ (?=\d+$|· )/g, '\u00a0')
      .replace(/([\p{L}\d])-(?=[\p{L}\d])/gu, '$1\u2011') as T;
  if (Array.isArray(value)) return value.map((v) => bind(v)) as T;
  if (value && typeof value === 'object')
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, bind(v)])) as T;
  return value;
}

const PAUSE = /[,:.!?၊။]$/;
const THAI = /^[\u0e00-\u0e7f]/;
const MYANMAR = /[\u1000-\u109f]$/;

/**
 * Tiêu đề chia thành từng vế, mỗi vế thành từng cụm: trang giữ một vế trên một dòng khi còn chỗ, nên xuống dòng sau dấu câu chứ không giữa vế
 * ("Đặt đúng chỗ, | sóng mạnh nhất"). Tiếng Thái dùng dấu cách thay dấu câu; tiếng Myanmar cách giữa các cụm, không cách từng từ → không để
 * trình duyệt tự cắt giữa cụm.
 */
export function clauses(title: string): string[][] {
  const out: string[][] = [];
  let last = '';
  for (const word of title.replace(/([、。])(?=.)/g, '$1 ').split(' ')) {
    const clause = out[out.length - 1];
    if (!clause || PAUSE.test(last) || /[、。]$/.test(last) || (THAI.test(last.slice(-1)) && THAI.test(word)))
      out.push([word]);
    else if (MYANMAR.test(last)) clause.push(word);
    else clause[clause.length - 1] += ` ${word}`;
    last = word;
  }
  return out;
}

/**
 * Tách `text` thành chữ thường (vị trí chẵn) và từ phải giữ nguyên (vị trí lẻ). Tiếng Thái, Myanmar viết liền không dấu cách: máy đoán chỗ ngắt
 * bằng từ điển và hay cắt đôi từ ghép, từ mượn ("วิ|ดี|โอ|คอล", "ဂိ|မ်း"). `whole`: các từ đó, cách nhau bằng dấu cách.
 */
export function pieces(text: string, whole: string | undefined): string[] {
  if (!whole) return [text];
  const list = whole.split(' ').sort((a, b) => b.length - a.length);
  return text.split(new RegExp(`(${list.join('|')})`));
}

const KANA = /[ぁ-ゖ]/;
const HEAD = /[一-鿿々\d]/;
const PARTICLE = /[のにをがはでとへもや]/;
const CLOSE = /[、。！？」）・]/;
/** Từ viết toàn hiragana trong lời: máy không thấy chỗ bắt đầu, phải kể ra. */
const WORD =
  /^(?:つな[がぐげ]|ひとつ|すっ[きと]|しっか|たっぷ|いちば|わかり|いりま|なじみ|かざせ|どうぞ|つけた|ありま)/;

/**
 * Tiếng Nhật chia thành cụm, trang chỉ xuống dòng giữa hai cụm ("ケーブルで | 直接つなげます", không phải "直 | 接"): Safari chưa có
 * `word-break: auto-phrase`. Cụm hết ở dấu câu hoặc ở đuôi hiragana (trợ từ, đuôi động từ) khi gặp chữ khác loại. Không ngắt: động từ ghép ("引き継ぎ",
 * "取り出しピン"), "1か月", và "お / ご" đi với chữ đứng sau ("そのまま | お使いください"). Dấu cách đứng riêng một mảnh.
 */
export function phrases(text: string): string[] {
  const out: string[] = [];
  const all = [...text];
  all.forEach((c, i) => {
    const last = out.length - 1;
    const now = out[last] ?? '';
    const before = all[i - 1] ?? ' ';
    if (c === ' ' || before === ' ' || (CLOSE.test(before) && !CLOSE.test(c))) out.push(c);
    else if (/[はがをにでも]/.test(before) && WORD.test(text.slice(i))) out.push(c);
    else if (!KANA.test(before) || KANA.test(c) || CLOSE.test(c) || c === 'ー') out[last] += c;
    else if (/^(お|ご|この|もう|気に)$/.test(now)) out[last] += c;
    else if (/[おご]$/.test(now)) out.splice(last, 1, now.slice(0, -1), before + c);
    else if (HEAD.test(all[i - 2] ?? '') && !PARTICLE.test(before)) out[last] += c;
    else out.push(c);
  });
  return out;
}
