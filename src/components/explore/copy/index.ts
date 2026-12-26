import { en } from './en';
import { fil } from './fil';
import { id } from './id';
import { ja } from './ja';
import { my } from './my';
import { pt } from './pt';
import { th } from './th';
import type { ExploreCopy } from './types';
import { vi } from './vi';

// Lời gốc là tiếng Việt (chủ dự án duyệt 23/12/2026). Sửa một ý ở `vi.ts` thì sửa cả bảy bản kia: bài kiểm `copy.test.ts` so số liệu từng câu.
// Ngôn ngữ chưa có lời → chi tiết sản phẩm không có lối vào Khám phá (không cho khách thấy trang nửa Việt nửa ngoại ngữ).
const COPY: Partial<Record<string, ExploreCopy>> = { vi, ja, en, pt, id, th, my, fil };

export const copyFor = (lang: string): ExploreCopy | null => COPY[lang] ?? null;
export type { ExploreCopy, SceneCopy } from './types';
