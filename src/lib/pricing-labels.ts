type PricingLabels = {
  monthlyFee: string;
  firstMonthFee: string;
  nextBillingDate: string;
  promoUntil: string;
  monthlyShort: string;
  nextBillShort: string;
  lifetimePromo: string;
  billingForMonth: string;
  freeShippingPerk: string;
};

export type CartLabels = {
  addToCart: string;
  viewCart: string;
  checkout: string;
  emptyCart: string;
  emptyCartDesc: string;
  continueShopping: string;
  quantity: string;
  total: string;
  placeOrder: string;
  orderSuccess: string;
  orderSuccessDesc: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  postalCode: string;
  address1: string;
  address2: string;
  deliveryDate: string;
  deliveryTime: string;
  notes: string;
  searchingAddress: string;
  addressNotFound: string;
  required: string;
  shoppingCart: string;
  orderSummary: string;
  customerInfo: string;
  shippingInfo: string;
  addedToCart: string;
  monthlyRateLabel: string;
  nextBillLabel: string;
  remove: string;
  items: string;
};

const PRICING_LABELS: Record<string, PricingLabels> = {
  vi: {
    monthlyFee: "Phí hàng tháng",
    firstMonthFee: "Phí tháng đầu",
    nextBillingDate: "Ngày đóng cước tiếp theo",
    promoUntil: "KM đến",
    monthlyShort: "Hàng tháng:",
    nextBillShort: "Đóng cước:",
    lifetimePromo: "Sở hữu mức giá ưu đãi trọn đời, áp dụng đến hết ngày {date}",
    billingForMonth: "Đóng cước cho tháng {month} sử dụng",
    freeShippingPerk: "Đặc quyền miễn phí vận chuyển và phí khởi tạo khi đăng ký gói 6 tháng hoặc 1 năm",
  },
  en: {
    monthlyFee: "Monthly fee",
    firstMonthFee: "First month fee",
    nextBillingDate: "Next billing date",
    promoUntil: "Promo until",
    monthlyShort: "Monthly:",
    nextBillShort: "Next bill:",
    lifetimePromo: "Enjoy a lifetime discounted rate, valid until {date}",
    billingForMonth: "Billing for month {month} usage",
    freeShippingPerk: "Free shipping and activation fee when you sign up for a 6-month or 1-year plan",
  },
  ja: {
    monthlyFee: "月額料金",
    firstMonthFee: "初月料金",
    nextBillingDate: "次回請求日",
    promoUntil: "キャンペーン期間",
    monthlyShort: "月額:",
    nextBillShort: "次回請求:",
    lifetimePromo: "お得な料金をずっとご利用いただけます。{date}まで適用",
    billingForMonth: "{month}月分のご利用料金",
    freeShippingPerk: "6ヶ月または1年プランのご契約で送料・初期費用が無料",
  },
  th: {
    monthlyFee: "ค่าบริการรายเดือน",
    firstMonthFee: "ค่าบริการเดือนแรก",
    nextBillingDate: "วันเรียกเก็บเงินถัดไป",
    promoUntil: "โปรโมชันถึง",
    monthlyShort: "รายเดือน:",
    nextBillShort: "เรียกเก็บ:",
    lifetimePromo: "รับราคาส่วนลดตลอดอายุการใช้งาน ใช้ได้ถึงวันที่ {date}",
    billingForMonth: "ชำระค่าบริการเดือน {month} ที่ใช้งาน",
    freeShippingPerk: "ฟรีค่าจัดส่งและค่าเปิดใช้งานเมื่อสมัครแพ็กเกจ 6 เดือนหรือ 1 ปี",
  },
  fil: {
    monthlyFee: "Buwanang bayad",
    firstMonthFee: "Bayad sa unang buwan",
    nextBillingDate: "Susunod na araw ng singil",
    promoUntil: "Promo hanggang",
    monthlyShort: "Buwanan:",
    nextBillShort: "Susunod:",
    lifetimePromo: "Magtamasa ng habambuhay na discounted na presyo, hanggang {date}",
    billingForMonth: "Pagsingil para sa buwan {month} na paggamit",
    freeShippingPerk: "Libreng shipping at activation fee kapag nag-sign up sa 6-month o 1-year plan",
  },
  hi: {
    monthlyFee: "मासिक शुल्क",
    firstMonthFee: "पहले महीने का शुल्क",
    nextBillingDate: "अगली बिलिंग तिथि",
    promoUntil: "प्रोमो तक",
    monthlyShort: "मासिक:",
    nextBillShort: "अगला बिल:",
    lifetimePromo: "आजीवन रियायती दर का आनंद लें, {date} तक मान्य",
    billingForMonth: "महीना {month} के उपयोग का बिल",
    freeShippingPerk: "6 महीने या 1 साल के प्लान पर मुफ़्त शिपिंग और एक्टिवेशन शुल्क",
  },
  my: {
    monthlyFee: "လစဉ်အခကြေး",
    firstMonthFee: "ပထမလအခကြေး",
    nextBillingDate: "နောက်ငွေတောင်းခံရက်",
    promoUntil: "ပရိုမိုးရှင်း",
    monthlyShort: "လစဉ်:",
    nextBillShort: "နောက်ငွေ:",
    lifetimePromo: "တစ်သက်တာလျှော့စျေးနှုန်းကိုရယူပါ၊ {date} အထိ",
    billingForMonth: "လ {month} အသုံးပြုမှုအတွက် ငွေတောင်းခံခြင်း",
    freeShippingPerk: "လ 6 သို့မဟုတ် 1 နှစ်အစီအစဉ်အတွက် ပို့ဆောင်ခနှင့် အသက်သွင်းခ အခမဲ့",
  },
  id: {
    monthlyFee: "Biaya bulanan",
    firstMonthFee: "Biaya bulan pertama",
    nextBillingDate: "Tanggal tagihan berikutnya",
    promoUntil: "Promo sampai",
    monthlyShort: "Bulanan:",
    nextBillShort: "Tagihan:",
    lifetimePromo: "Nikmati harga diskon seumur hidup, berlaku hingga {date}",
    billingForMonth: "Tagihan untuk pemakaian bulan {month}",
    freeShippingPerk: "Gratis ongkir dan biaya aktivasi untuk paket 6 bulan atau 1 tahun",
  },
};

export function getPricingLabels(locale: string): PricingLabels {
  return PRICING_LABELS[locale] ?? PRICING_LABELS.en;
}

const CART_LABELS: Record<string, CartLabels> = {
  vi: {
    addToCart: "Thêm vào giỏ",
    viewCart: "Xem giỏ hàng",
    checkout: "Thanh toán",
    emptyCart: "Giỏ hàng trống",
    emptyCartDesc: "Bạn chưa có sản phẩm nào trong giỏ hàng",
    continueShopping: "Tiếp tục mua sắm",
    quantity: "Số lượng",
    total: "Tổng cộng",
    placeOrder: "Đặt hàng",
    orderSuccess: "Đặt hàng thành công!",
    orderSuccessDesc: "Đơn hàng của bạn đã được gửi. Chúng tôi sẽ liên hệ xác nhận sớm nhất.",
    orderNumber: "Mã đơn hàng",
    customerName: "Họ và tên",
    customerPhone: "Số điện thoại",
    customerEmail: "Email",
    postalCode: "Mã bưu điện",
    address1: "Địa chỉ",
    address2: "Địa chỉ chi tiết (tòa nhà, số phòng...)",
    deliveryDate: "Ngày giao hàng",
    deliveryTime: "Khung giờ giao hàng",
    notes: "Ghi chú",
    searchingAddress: "Đang tìm địa chỉ...",
    addressNotFound: "Không tìm thấy địa chỉ, vui lòng nhập thủ công",
    required: "Bắt buộc",
    shoppingCart: "Giỏ hàng",
    orderSummary: "Tóm tắt đơn hàng",
    customerInfo: "Thông tin khách hàng",
    shippingInfo: "Thông tin giao hàng",
    addedToCart: "Đã thêm vào giỏ hàng",
    monthlyRateLabel: "Cước hàng tháng",
    nextBillLabel: "Đóng cước tiếp theo",
    remove: "Xóa",
    items: "sản phẩm",
  },
  en: {
    addToCart: "Add to cart",
    viewCart: "View cart",
    checkout: "Checkout",
    emptyCart: "Cart is empty",
    emptyCartDesc: "You have no items in your cart",
    continueShopping: "Continue shopping",
    quantity: "Quantity",
    total: "Total",
    placeOrder: "Place order",
    orderSuccess: "Order placed successfully!",
    orderSuccessDesc: "Your order has been submitted. We will contact you shortly to confirm.",
    orderNumber: "Order number",
    customerName: "Full name",
    customerPhone: "Phone number",
    customerEmail: "Email",
    postalCode: "Postal code",
    address1: "Address",
    address2: "Address line 2 (building, room...)",
    deliveryDate: "Delivery date",
    deliveryTime: "Delivery time",
    notes: "Notes",
    searchingAddress: "Searching address...",
    addressNotFound: "Address not found, please enter manually",
    required: "Required",
    shoppingCart: "Shopping Cart",
    orderSummary: "Order Summary",
    customerInfo: "Customer Information",
    shippingInfo: "Shipping Information",
    addedToCart: "Added to cart",
    monthlyRateLabel: "Monthly rate",
    nextBillLabel: "Next billing",
    remove: "Remove",
    items: "items",
  },
  ja: {
    addToCart: "カートに追加",
    viewCart: "カートを見る",
    checkout: "お会計",
    emptyCart: "カートは空です",
    emptyCartDesc: "カートに商品がありません",
    continueShopping: "買い物を続ける",
    quantity: "数量",
    total: "合計",
    placeOrder: "注文する",
    orderSuccess: "注文完了！",
    orderSuccessDesc: "ご注文を受け付けました。確認のためご連絡いたします。",
    orderNumber: "注文番号",
    customerName: "お名前",
    customerPhone: "電話番号",
    customerEmail: "メール",
    postalCode: "郵便番号",
    address1: "住所",
    address2: "建物名・部屋番号",
    deliveryDate: "配達日",
    deliveryTime: "配達時間帯",
    notes: "備考",
    searchingAddress: "住所を検索中...",
    addressNotFound: "住所が見つかりません。手動で入力してください",
    required: "必須",
    shoppingCart: "ショッピングカート",
    orderSummary: "注文内容",
    customerInfo: "お客様情報",
    shippingInfo: "配送情報",
    addedToCart: "カートに追加しました",
    monthlyRateLabel: "月額料金",
    nextBillLabel: "次回請求日",
    remove: "削除",
    items: "点",
  },
  th: {
    addToCart: "เพิ่มลงตะกร้า",
    viewCart: "ดูตะกร้า",
    checkout: "ชำระเงิน",
    emptyCart: "ตะกร้าว่างเปล่า",
    emptyCartDesc: "คุณยังไม่มีสินค้าในตะกร้า",
    continueShopping: "ช้อปปิ้งต่อ",
    quantity: "จำนวน",
    total: "รวมทั้งหมด",
    placeOrder: "สั่งซื้อ",
    orderSuccess: "สั่งซื้อสำเร็จ!",
    orderSuccessDesc: "คำสั่งซื้อของคุณถูกส่งแล้ว เราจะติดต่อกลับเร็วๆ นี้",
    orderNumber: "เลขที่คำสั่งซื้อ",
    customerName: "ชื่อ-นามสกุล",
    customerPhone: "เบอร์โทร",
    customerEmail: "อีเมล",
    postalCode: "รหัสไปรษณีย์",
    address1: "ที่อยู่",
    address2: "ที่อยู่เพิ่มเติม (อาคาร, ห้อง...)",
    deliveryDate: "วันจัดส่ง",
    deliveryTime: "ช่วงเวลาจัดส่ง",
    notes: "หมายเหตุ",
    searchingAddress: "กำลังค้นหาที่อยู่...",
    addressNotFound: "ไม่พบที่อยู่ กรุณากรอกด้วยตนเอง",
    required: "จำเป็น",
    shoppingCart: "ตะกร้าสินค้า",
    orderSummary: "สรุปคำสั่งซื้อ",
    customerInfo: "ข้อมูลลูกค้า",
    shippingInfo: "ข้อมูลการจัดส่ง",
    addedToCart: "เพิ่มลงตะกร้าแล้ว",
    monthlyRateLabel: "ค่าบริการรายเดือน",
    nextBillLabel: "เรียกเก็บถัดไป",
    remove: "ลบ",
    items: "ชิ้น",
  },
};

export function getCartLabels(locale: string): CartLabels {
  return CART_LABELS[locale] ?? CART_LABELS.en;
}

export const DELIVERY_TIME_OPTIONS = [
  { value: "anytime", label: "いつでも" },
  { value: "morning", label: "午前中" },
  { value: "12-14", label: "１２－１４時" },
  { value: "14-16", label: "１４－１６時" },
  { value: "16-18", label: "１６－１８時" },
  { value: "18-20", label: "１８－２０時" },
  { value: "19-21", label: "１９－２１時" },
];

const DATE_LOCALE_MAP: Record<string, string> = {
  vi: "vi-VN",
  en: "en-US",
  ja: "ja-JP",
  th: "th-TH-u-ca-gregory",
  fil: "fil-PH",
  hi: "hi-IN",
  my: "my-MM",
  id: "id-ID",
};

export function formatLocalDate(date: Date | string, locale: string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const intlLocale = DATE_LOCALE_MAP[locale] ?? "en-US";
  return d.toLocaleDateString(intlLocale, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

export function formatLifetimePromo(
  endDate: string,
  locale: string
): string {
  const labels = getPricingLabels(locale);
  const formatted = formatLocalDate(endDate, locale);
  return labels.lifetimePromo.replace("{date}", formatted);
}
