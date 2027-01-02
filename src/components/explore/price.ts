// Đoạn giá của trang Khám phá: mọi số tiền lấy từ sản phẩm của API SimCard, chữ và cách tính phần trăm giảm như ở trang sản phẩm
// (`shop/ProductDetail`, `shop/PriceCard`). Lời kịch bản không viết sẵn số tiền nào.
import { yen } from '@/lib/format';
import type { PlanOption, ProductDetailData } from '@/lib/simcard';
import type { ExploreCopy } from './copy';
import { fill } from './text';

/** Một hình thức mua ở cuối trang. */
export type PriceRow = {
  id: number;
  label: string;
  sub: string;
  price: string;
  /** "/tháng" hoặc rỗng. */
  unit: string;
  /** Giá thường (gạch đi) khi đang giảm. */
  old: string | null;
  /** "−¥7,820": rẻ hơn trả hàng tháng. */
  save: string | null;
};

export type PriceBoard = {
  /** Số tiền trả lúc nhận máy của sản phẩm đang xem. */
  title: string;
  old: string | null;
  off: string | null;
  plans: PriceRow[];
  /** Sản phẩm đang xem — thanh dưới màn. */
  lead: PriceRow;
};

type Plan = Pick<
  PlanOption,
  | 'productId'
  | 'label'
  | 'price'
  | 'originalPrice'
  | 'priceUnit'
  | 'months'
  | 'firstMonthFee'
  | 'firstMonthFeeOriginal'
  | 'saving'
  | 'inStock'
>;
type Translate = (key: string, values?: Record<string, string | number>) => string;

const discount = (price: number, usual: number | null) =>
  usual !== null && usual > price
    ? { old: yen(usual), off: `-${Math.round((1 - price / usual) * 100)}%` }
    : { old: null, off: null };

/** `t`: chữ nhóm "Shop". */
export function priceBoard(product: ProductDetailData, words: ExploreCopy['price'], t: Translate): PriceBoard {
  // API đặt sản phẩm đang xem lên đầu. Trang 3D chỉ bán, không cho thuê (như app).
  const buys = product.planOptions.filter((plan) => !plan.rental);
  const plans: Plan[] = buys.length
    ? buys
    : [{ ...product, productId: product.id, label: null, months: null, saving: null }];
  const row = (plan: Plan): PriceRow => ({
    id: plan.productId,
    label: plan.label ?? product.name,
    sub: [
      plan.inStock === false && t('soldOut'),
      plan.priceUnit === 'once' && t('oneTimePrice'),
      plan.months !== null && t('months', { months: plan.months }),
      plan.firstMonthFee !== null && `${t('firstPayment')}: ${yen(plan.firstMonthFee)}`,
    ]
      .filter(Boolean)
      .join(' · '),
    price: yen(plan.price),
    unit: plan.priceUnit === 'month' ? t('perMonth') : '',
    old: discount(plan.price, plan.originalPrice).old,
    save: plan.saving !== null ? `−${yen(plan.saving)}` : null,
  });

  const [lead] = plans;
  const first = lead.priceUnit === 'month' ? lead.firstMonthFee : lead.price;
  const usual = lead.priceUnit === 'month' ? (lead.firstMonthFeeOriginal ?? lead.price) : lead.originalPrice;
  return {
    title:
      first === null
        ? words.plain
        : lead.priceUnit === 'once' && lead.months !== null
          ? fill(words.whole, { n: lead.months, price: yen(first) })
          : fill(words.withFirst, { first: yen(first) }),
    ...(first === null ? { old: null, off: null } : discount(first, usual)),
    plans: plans.map(row),
    lead: row(lead),
  };
}
