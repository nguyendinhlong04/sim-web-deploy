// Lời của trang Khám phá theo ngôn ngữ khách. Chỉ chuỗi và mảng (gửi được từ app sang trang 3D). `{…}` = chỗ app điền số.
// (23/12/2026, chủ dự án) Đây là trang giới thiệu: chỉ nói điều tốt của máy. Điều kiện, giới hạn, phí nằm ở điều khoản, không viết ở đây.
// Không viết sẵn số tiền nào: mọi số tiền lấy từ sản phẩm (`price.ts`).
import type { PhoneText } from '../page/scene/props';
import type { SceneId } from '../script';

export type SceneCopy = {
  title: string;
  body?: string;
  /** Ba ngày dùng thử: tên ngày + việc khách thử trong ngày. */
  days?: readonly { name: string; text: string }[];
};

export type ExploreCopy = {
  scenes: Record<SceneId, SceneCopy>;
  /** "Cận cảnh": cùng thứ tự `Film.parts` của kịch bản. */
  parts: Record<'l13' | 'dock', readonly { name: string; text: string }[]>;
  partsLabel: string;
  turnHint: string;
  stageLabel: string;
  scrollHint: string;
  noStage: string;
  /** Nhãn đi theo máy. */
  tags: {
    tall: string;
    wide: string;
    deep: string;
    /** `{n}`: ngày / tháng / phần trăm / số giờ, `{h}`: giờ trong ngày. */
    day: string;
    dayHour: string;
    month: string;
    hours: string;
    charge: string;
    connected: string;
    connecting: string;
    signalGood: string;
    signalSearch: string;
    dockGood: string;
    dockSearch: string;
  };
  phone: PhoneText;
  price: {
    /** Tiêu đề theo hình thức đang chọn: biết số tiền trả lúc nhận máy (`{first}`) · trả trước (`{n}` tháng, `{price}`) · không biết số. */
    withFirst: string;
    whole: string;
    plain: string;
    keep: readonly string[];
  };
};
