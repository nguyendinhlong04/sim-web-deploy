// Trang cuộn tự do như trang thường, mỗi đoạn một hình đứng yên: cho khách bật "Giảm chuyển động" hoặc trình đọc màn hình (thao tác cuộn của trình đọc
// màn hình cần một trang cuộn thật, vuốt từng đoạn ở `deck.ts` thì không có).
import { restOf, sample, type Film, type Pose, type Timeline } from '../script';
import type { Guide } from './guide';

/** Cửa sổ trừ thanh giá ở đáy (chỗ `main` chừa ra). */
const pageHeight = (root: HTMLElement) =>
  window.innerHeight - parseFloat(getComputedStyle(root.closest('main')!).paddingBottom);

export function createScroll(
  root: HTMLElement,
  articles: readonly HTMLElement[],
  film: Film,
  line: Timeline,
  onMove: () => void,
  signal: AbortSignal,
): Guide {
  const last = articles.length - 1;
  const texts = articles.map((a) => a.firstElementChild as HTMLElement);
  const scratch: Pose = { ...film.start };
  /** Mỗi đoạn: chữ vào chỗ khi trang cuộn tới đâu (px), 1 vh của kịch bản dài bao nhiêu px. */
  let tops: [start: number, px: number][] = [];
  window.addEventListener('scroll', onMove, { signal, passive: true });

  const show = (i: number, s: number) =>
    window.scrollTo({ top: tops[i][0] + (s - line.starts[i]) * tops[i][1], behavior: 'instant' });

  return {
    measure(h) {
      // Đoạn chữ cao hơn chỗ trống thì ghim muộn hơn một chút, để dòng cuối luôn hiện. Đoạn cuối (hình thức mua): cả sân khấu nhường chỗ — cuộn hết
      // trang thì đẩy lên vừa đủ (`--tail`), tiêu đề không bị che.
      texts.forEach((el, i) => {
        if (i === last) root.style.setProperty('--tail', `${el.offsetHeight}px`);
        else {
          const over = el.offsetHeight - (pageHeight(root) - h);
          el.style.top = over > 0 ? `${h - over}px` : '';
        }
      });
      const y = window.scrollY;
      const end = document.documentElement.scrollHeight - window.innerHeight;
      tops = articles.map((a, i) => {
        const start = a.getBoundingClientRect().top + y - h;
        return [start, Math.max((i === last ? end - start : a.offsetHeight) / film.scenes[i][1], 0.1)];
      });
    },
    goal() {
      const y = window.scrollY;
      let i = last;
      while (i > 0 && y < tops[i][0]) i--;
      if (i !== film.close) return restOf(film, line, i);
      const s = line.starts[i] + (y - tops[i][0]) / tops[i][1];
      return line.starts[i] + film.stops[sample(line, s, scratch).part];
    },
    show,
    focus: (part) => show(film.close, line.starts[film.close] + film.stops[part]),
  };
}
