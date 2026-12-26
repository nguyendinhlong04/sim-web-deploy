/** Khách đi trong trang bằng cách nào: vuốt từng đoạn (`deck.ts`), hoặc cuộn tự do (`scroll.ts`: giảm chuyển động, trình đọc màn hình). */
export type Guide = {
  /** Sân khấu cao `h` px: đo lại chỗ của từng đoạn chữ. */
  measure: (h: number) => void;
  /** Phim phải tới đâu trong kịch bản (vh). */
  goal: () => number;
  /** Đặt thẳng trang vào vị trí `s` của kịch bản, thuộc đoạn chữ `scene` (ảnh duyệt, E2E). */
  show: (scene: number, s: number) => void;
  /** Tới bộ phận này ở "Cận cảnh". */
  focus: (part: number) => void;
};
