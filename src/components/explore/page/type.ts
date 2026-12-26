// Bộ chữ của trang theo ngôn ngữ, như phần còn lại của app (`shared/theme/typography.ts`): Latin, tiếng Việt và số là Be Vietnam Pro; chữ Thái /
// Myanmar là Noto Sans; tiếng Nhật dùng phông của máy. Tệp phông ở `public/explore/fonts`, trang chỉ tải phông của ngôn ngữ đang hiện.
import fonts from './fonts.json';

const SYSTEM = '-apple-system,Roboto,sans-serif';

type Type = {
  family: string;
  /** Chữ mẫu để nạp phông trước khi vẽ lên màn điện thoại 3D. */
  sample?: string;
  /** Cỡ chữ lớn nhất trong khung chat trên điện thoại (hai dòng cách nhau 74): chữ có dấu chồng cao thì nhỏ hơn. */
  chat: number;
  /** Nâng hai dòng chữ đó lên trong bong bóng: chữ có dấu treo thấp dưới dòng. */
  lift?: number;
  /** Khoảng cách dòng, cỡ tiêu đề hợp với chữ viết đó. */
  css: string;
  /** Từ phải giữ nguyên khi xuống dòng (`pieces`) — chữ viết không có dấu cách giữa các từ. */
  whole?: string;
};

const LATIN: Type = { family: `"Be Vietnam Pro",${SYSTEM}`, chat: 60, css: '' };

const TYPES: Partial<Record<string, Type>> = {
  // Tiêu đề chỉ xuống dòng sau dấu câu, không cắt giữa cụm từ.
  ja: {
    family: `-apple-system,"Hiragino Sans","Noto Sans CJK JP","Noto Sans JP",Roboto,sans-serif`,
    chat: 56,
    css: `#explore{--k:.9;--lh:1.38;line-height:1.7;line-break:strict}h1,h2{letter-spacing:0;font-feature-settings:"palt";word-break:keep-all;overflow-wrap:anywhere}`,
  },
  th: {
    family: `"Be Vietnam Pro","Noto Sans Thai",${SYSTEM}`,
    sample: 'ที่นี่',
    chat: 52,
    lift: 6,
    css: `#explore{--k:.96;--lh:1.38;line-height:1.62}h1,h2{letter-spacing:0}`,
    whole:
      'วิดีโอคอล อัปโหลด เราเตอร์ หน้าจอ กลายเป็น มือถือ เครือข่าย ทีมงาน รายละเอียด เชื่อมต่อ ติดตั้ง พร้อมกัน ต่อเนื่อง ออกเดินทาง ' +
      'เดินทาง ระหว่างทาง ช่วยเหลือ คัดลอก ลื่นไหล แปลว่า วันที่ รูปแบบ เพื่อนร่วมงาน ด้านหน้า ด้านหลัง ด้านข้าง ด้านล่าง ' +
      'รับประกัน ครั้งเดียว ครั้งแรก เครื่องเดียว ใบเดียว คืนเงิน ได้เลย เรียบง่าย เครื่องเกม ชำระเงิน เข็มจิ้ม เมืองไทย สีเขียว ไม่ได้ ช่องที่สอง ทั้งสองช่อง เดินสาย ที่บ้าน ที่ให้มา',
  },
  my: {
    family: `"Be Vietnam Pro","Noto Sans Myanmar",${SYSTEM}`,
    sample: 'မြန်မာ',
    chat: 46,
    lift: 14,
    css: `#explore{--k:.84;--lh:1.66;font-size:15px;line-height:1.86}h1,h2{letter-spacing:0}`,
    whole:
      'အင်တာနက် ဒေါင်းလုဒ် အပ်လုဒ် အွန်လိုင်း အက်ပ် တီဗီ ဂိမ်းစက် ဂိမ်း လက်ပ်တော့ မက်ဆေ့ချ် မုဒ် ဒေတာ အမြန်နှုန်း မြန်နှုန်းမြင့်ဒေတာ မြန်နှုန်း ' +
      'အမြန်ဆုံး အကောင်းဆုံး မလိုပါ မကြိုက် မရှိ မည်သည့်အခန်းနှင့်မဆို မပြနိုင် ရပြီး ရပါသည် ရပြီ ဖြစ်ပါပြီ မီနူး မော်ဒယ် တစ်ခုတည်း ' +
      'တစ်လုံးတည်း တစ်အိမ်လုံး တစ်ဖွဲ့လုံး တစ်ကြိမ် တစ်ညလုံး အစိမ်းရောင် အဖြူရောင် လကုန်ရက် ပထမဆုံး စိတ်အေးလက်အေး ' +
      'အားသွင်းခုံ အားသွင်း အားဝင်ပြီ အချက်ပြမီးများ မကြိုက်ပါက မြန်မာပြည် အိမ်တွင်ရော',
  },
};

export const typeOf = (lang: string): Type => TYPES[lang] ?? LATIN;

/** `@font-face` của trang: phông chung + phông của ngôn ngữ này. */
export const facesOf = (lang: string): string =>
  fonts
    .filter((f) => !('lang' in f) || f.lang === lang)
    .map(
      (f) =>
        `@font-face{font-family:"${f.family}";font-weight:${f.weight};font-style:${f.style};src:url(/explore/fonts/${f.file}) format("woff2")}`,
    )
    .join('');

/** Phông phải có mặt trước khi vẽ chữ lên máy, lên màn điện thoại (canvas) và trước khi đo chiều cao chữ. */
export function loadFonts(lang: string): Promise<unknown> {
  const { family, sample } = typeOf(lang);
  return Promise.all([
    ...['italic 500', 'italic 600'].map((w) =>
      document.fonts.load(`${w} 20px "Asap Condensed"`, 'Speed Wi‑Fi 5G'),
    ),
    ...[400, 500, 600, 700].flatMap((w) => [
      document.fonts.load(`${w} 20px "Be Vietnam Pro"`, 'Speed Wi‑Fi 5G Đèn'),
      ...(sample ? [document.fonts.load(`${w} 20px ${family}`, sample)] : []),
    ]),
  ]);
}
