import type { ProductDetailData } from '@/lib/simcard';
import type { Device } from './script';

/** Tên máy in trên nút "Khám phá …" (tên riêng, không dịch). */
export const DEVICE_NAME: Record<Device, string> = { l13: 'L13', dock: 'DOCK' };

const WIFI = ['pocket_wifi', 'home_wifi'];

/**
 * Sản phẩm có trang Khám phá 3D: nhận theo mã máy trong tên, cùng luật với app (`explore/device.ts` của repo app). Chỉ nhóm WiFi: SIM bán kèm cho
 * L13 / DOCK cũng nhắc tên máy. Máy chỉ cho thuê thì không có, vì trang 3D chỉ bán.
 */
export function deviceOf(product: Pick<ProductDetailData, 'name' | 'categoryKey' | 'planOptions'>): Device | null {
  if (!WIFI.includes(product.categoryKey)) return null;
  if (product.planOptions.length && product.planOptions.every((p) => p.rental)) return null;
  if (/\bL13\b/i.test(product.name)) return 'l13';
  if (/\bDOCK\s*5G\b/i.test(product.name)) return 'dock';
  return null;
}
