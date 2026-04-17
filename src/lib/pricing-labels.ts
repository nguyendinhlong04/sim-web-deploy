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
  buybackPerk: string;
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
  conditionLabel: string;
  variantLabel: string;
  originalPriceLabel: string;
  brandLabel: string;
  buyNow: string;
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
    buybackPerk: "Hỗ trợ thu hồi: Hoàn lại tối đa {amount}/Sản phẩm sau khi quý khách ngừng sử dụng và trả lại sản phẩm",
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
    buybackPerk: "Buyback support: Get up to {amount}/product refunded when you stop using and return the product",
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
    buybackPerk: "買取サポート: ご利用停止・返却時に最大{amount}/台を返金いたします",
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
    buybackPerk: "รับซื้อคืน: รับเงินคืนสูงสุด {amount}/ผลิตภัณฑ์ เมื่อหยุดใช้งานและส่งคืนผลิตภัณฑ์",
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
    buybackPerk: "Suportang buyback: Makakuha ng refund na hanggang {amount}/produkto kapag huminto ka sa paggamit at ibalik ang produkto",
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
    buybackPerk: "बायबैक सहायता: उपयोग बंद करने और उत्पाद वापस करने पर अधिकतम {amount}/उत्पाद तक रिफंड प्राप्त करें",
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
    buybackPerk: "ပြန်ဝယ်ယူမှုပံ့ပိုးမှု: အသုံးပြုမှုရပ်တန့်ပြီး ပစ္စည်းပြန်ပို့သောအခါ အများဆုံး {amount}/ပစ္စည်း ပြန်အမ်းငွေရယူပါ",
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
    buybackPerk: "Dukungan buyback: Dapatkan pengembalian dana hingga {amount}/produk saat Anda berhenti menggunakan dan mengembalikan produk",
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
    conditionLabel: "Tình trạng máy",
    variantLabel: "Phiên bản / Màu sắc",
    originalPriceLabel: "Giá gốc (JPY)",
    brandLabel: "Thương hiệu",
    buyNow: "MUA NGAY",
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
    conditionLabel: "Condition",
    variantLabel: "Version / Color",
    originalPriceLabel: "Original price (JPY)",
    brandLabel: "Brand",
    buyNow: "BUY NOW",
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
    conditionLabel: "状態",
    variantLabel: "バージョン / カラー",
    originalPriceLabel: "定価（税込）",
    brandLabel: "ブランド",
    buyNow: "購入する",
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
    conditionLabel: "สภาพเครื่อง",
    variantLabel: "เวอร์ชัน / สี",
    originalPriceLabel: "ราคาเดิม (JPY)",
    brandLabel: "แบรนด์",
    buyNow: "ซื้อเลย",
  },
  fil: {
    addToCart: "Idagdag sa cart",
    viewCart: "Tingnan ang cart",
    checkout: "Mag-checkout",
    emptyCart: "Walang laman ang cart",
    emptyCartDesc: "Wala kang produkto sa cart",
    continueShopping: "Magpatuloy sa pamimili",
    quantity: "Dami",
    total: "Kabuuan",
    placeOrder: "Mag-order",
    orderSuccess: "Matagumpay ang order!",
    orderSuccessDesc: "Naipadala na ang iyong order. Makikipag-ugnayan kami sa lalong madaling panahon.",
    orderNumber: "Order number",
    customerName: "Buong pangalan",
    customerPhone: "Numero ng telepono",
    customerEmail: "Email",
    postalCode: "Postal code",
    address1: "Address",
    address2: "Karagdagang address (gusali, kwarto...)",
    deliveryDate: "Petsa ng paghahatid",
    deliveryTime: "Oras ng paghahatid",
    notes: "Mga tala",
    searchingAddress: "Naghahanap ng address...",
    addressNotFound: "Hindi nakita ang address, mangyaring i-type nang manu-mano",
    required: "Kinakailangan",
    shoppingCart: "Shopping Cart",
    orderSummary: "Buod ng Order",
    customerInfo: "Impormasyon ng Customer",
    shippingInfo: "Impormasyon ng Pagpapadala",
    addedToCart: "Naidagdag sa cart",
    monthlyRateLabel: "Buwanang bayad",
    nextBillLabel: "Susunod na singil",
    remove: "Alisin",
    items: "produkto",
    conditionLabel: "Kondisyon",
    variantLabel: "Bersyon / Kulay",
    originalPriceLabel: "Orihinal na presyo (JPY)",
    brandLabel: "Brand",
    buyNow: "BILHIN NA",
  },
  hi: {
    addToCart: "कार्ट में डालें",
    viewCart: "कार्ट देखें",
    checkout: "चेकआउट",
    emptyCart: "कार्ट खाली है",
    emptyCartDesc: "आपके कार्ट में कोई उत्पाद नहीं है",
    continueShopping: "खरीदारी जारी रखें",
    quantity: "मात्रा",
    total: "कुल",
    placeOrder: "ऑर्डर दें",
    orderSuccess: "ऑर्डर सफल!",
    orderSuccessDesc: "आपका ऑर्डर भेज दिया गया है। हम जल्द ही संपर्क करेंगे।",
    orderNumber: "ऑर्डर नंबर",
    customerName: "पूरा नाम",
    customerPhone: "फ़ोन नंबर",
    customerEmail: "ईमेल",
    postalCode: "पिन कोड",
    address1: "पता",
    address2: "विस्तृत पता (बिल्डिंग, कमरा...)",
    deliveryDate: "डिलीवरी तिथि",
    deliveryTime: "डिलीवरी समय",
    notes: "नोट्स",
    searchingAddress: "पता खोज रहे हैं...",
    addressNotFound: "पता नहीं मिला, कृपया मैन्युअल रूप से दर्ज करें",
    required: "आवश्यक",
    shoppingCart: "शॉपिंग कार्ट",
    orderSummary: "ऑर्डर सारांश",
    customerInfo: "ग्राहक जानकारी",
    shippingInfo: "शिपिंग जानकारी",
    addedToCart: "कार्ट में जोड़ा गया",
    monthlyRateLabel: "मासिक शुल्क",
    nextBillLabel: "अगला बिल",
    remove: "हटाएं",
    items: "उत्पाद",
    conditionLabel: "स्थिति",
    variantLabel: "वर्शन / रंग",
    originalPriceLabel: "मूल कीमत (JPY)",
    brandLabel: "ब्रांड",
    buyNow: "अभी खरीदें",
  },
  my: {
    addToCart: "ဈေးခြင်းထဲထည့်ရန်",
    viewCart: "ဈေးခြင်း ကြည့်ရန်",
    checkout: "ငွေရှင်းရန်",
    emptyCart: "ဈေးခြင်း ဗလာဖြစ်နေသည်",
    emptyCartDesc: "သင့်ဈေးခြင်းထဲတွင် ပစ္စည်းမရှိပါ",
    continueShopping: "ဆက်လက်ဝယ်ယူရန်",
    quantity: "အရေအတွက်",
    total: "စုစုပေါင်း",
    placeOrder: "မှာယူရန်",
    orderSuccess: "မှာယူမှု အောင်မြင်ပါသည်!",
    orderSuccessDesc: "သင့်မှာယူမှုကို ပေးပို့ပြီးပါပြီ။ အတည်ပြုရန် ဆက်သွယ်ပါမည်။",
    orderNumber: "မှာယူမှု နံပါတ်",
    customerName: "အမည်အပြည့်အစုံ",
    customerPhone: "ဖုန်းနံပါတ်",
    customerEmail: "အီးမေးလ်",
    postalCode: "စာပို့ကုဒ်",
    address1: "လိပ်စာ",
    address2: "အသေးစိတ်လိပ်စာ (အဆောက်အဦ၊ အခန်း...)",
    deliveryDate: "ပို့ဆောင်ရက်",
    deliveryTime: "ပို့ဆောင်ချိန်",
    notes: "မှတ်ချက်",
    searchingAddress: "လိပ်စာ ရှာဖွေနေသည်...",
    addressNotFound: "လိပ်စာ မတွေ့ပါ၊ ကျေးဇူးပြု၍ ကိုယ်တိုင်ရိုက်ထည့်ပါ",
    required: "လိုအပ်သည်",
    shoppingCart: "ဈေးခြင်းတောင်း",
    orderSummary: "မှာယူမှု အကျဉ်းချုပ်",
    customerInfo: "ဝယ်သူ အချက်အလက်",
    shippingInfo: "ပို့ဆောင်မှု အချက်အလက်",
    addedToCart: "ဈေးခြင်းထဲ ထည့်ပြီးပါပြီ",
    monthlyRateLabel: "လစဉ် အခကြေးငွေ",
    nextBillLabel: "နောက်ငွေတောင်းခံမှု",
    remove: "ဖယ်ရှားရန်",
    items: "ပစ္စည်း",
    conditionLabel: "အခြေအနေ",
    variantLabel: "ဗားရှင်း / အရောင်",
    originalPriceLabel: "မူလဈေးနှုန်း (JPY)",
    brandLabel: "ဘရန်း",
    buyNow: "ယခုဝယ်ရန်",
  },
  id: {
    addToCart: "Tambah ke keranjang",
    viewCart: "Lihat keranjang",
    checkout: "Checkout",
    emptyCart: "Keranjang kosong",
    emptyCartDesc: "Anda belum memiliki produk di keranjang",
    continueShopping: "Lanjut belanja",
    quantity: "Jumlah",
    total: "Total",
    placeOrder: "Pesan sekarang",
    orderSuccess: "Pesanan berhasil!",
    orderSuccessDesc: "Pesanan Anda telah dikirim. Kami akan menghubungi Anda segera.",
    orderNumber: "Nomor pesanan",
    customerName: "Nama lengkap",
    customerPhone: "Nomor telepon",
    customerEmail: "Email",
    postalCode: "Kode pos",
    address1: "Alamat",
    address2: "Alamat detail (gedung, kamar...)",
    deliveryDate: "Tanggal pengiriman",
    deliveryTime: "Waktu pengiriman",
    notes: "Catatan",
    searchingAddress: "Mencari alamat...",
    addressNotFound: "Alamat tidak ditemukan, silakan masukkan manual",
    required: "Wajib",
    shoppingCart: "Keranjang Belanja",
    orderSummary: "Ringkasan Pesanan",
    customerInfo: "Informasi Pelanggan",
    shippingInfo: "Informasi Pengiriman",
    addedToCart: "Ditambahkan ke keranjang",
    monthlyRateLabel: "Biaya bulanan",
    nextBillLabel: "Tagihan berikutnya",
    remove: "Hapus",
    items: "produk",
    conditionLabel: "Kondisi",
    variantLabel: "Versi / Warna",
    originalPriceLabel: "Harga asli (JPY)",
    brandLabel: "Merek",
    buyNow: "BELI SEKARANG",
  },
};

export function getCartLabels(locale: string): CartLabels {
  return CART_LABELS[locale] ?? CART_LABELS.en;
}

export type AddressLookupLabels = {
  title: string;
  searching: string;
  close: string;
  cannotResolve: string;
  selectNext: string;
  goBack: string;
  useThisAddress: string;
  filterPlaceholder: string;
  noMatch: string;
  processing: string;
  errorSession: string;
  errorSearch: string;
  errorResolve: string;
  searchAddress: string;
};

const ADDRESS_LOOKUP_LABELS: Record<string, AddressLookupLabels> = {
  vi: {
    title: "Tìm kiếm địa chỉ",
    searching: "Đang tìm kiếm địa chỉ...",
    close: "Đóng",
    cannotResolve: "Không thể xác định địa chỉ. Vui lòng nhập thủ công.",
    selectNext: "Chọn tiếp địa chỉ",
    goBack: "Quay lại",
    useThisAddress: "Sử dụng địa chỉ này",
    filterPlaceholder: "Nhập từ khóa để lọc...",
    noMatch: "Không tìm thấy kết quả phù hợp",
    processing: "Đang xử lý...",
    errorSession: "Không thể tạo phiên. Vui lòng thử lại.",
    errorSearch: "Tìm kiếm địa chỉ thất bại.",
    errorResolve: "Không thể xử lý địa chỉ.",
    searchAddress: "Tìm địa chỉ",
  },
  en: {
    title: "Search Address",
    searching: "Searching address...",
    close: "Close",
    cannotResolve: "Could not determine address. Please enter manually.",
    selectNext: "Select address continuation",
    goBack: "Go back",
    useThisAddress: "Use this address",
    filterPlaceholder: "Filter by keyword...",
    noMatch: "No matching candidates",
    processing: "Processing...",
    errorSession: "Failed to create session.",
    errorSearch: "Address search failed.",
    errorResolve: "Failed to resolve address.",
    searchAddress: "Search",
  },
  ja: {
    title: "住所を検索",
    searching: "住所を検索中...",
    close: "閉じる",
    cannotResolve: "住所を特定できませんでした。手動で入力してください。",
    selectNext: "住所の続きを選択してください",
    goBack: "前へ戻る",
    useThisAddress: "この住所を使用する",
    filterPlaceholder: "任意のワードで絞り込みできます。",
    noMatch: "一致する候補がありません",
    processing: "処理中...",
    errorSession: "セッションの作成に失敗しました。",
    errorSearch: "住所検索に失敗しました。",
    errorResolve: "住所の解決に失敗しました。",
    searchAddress: "住所検索",
  },
  th: {
    title: "ค้นหาที่อยู่",
    searching: "กำลังค้นหาที่อยู่...",
    close: "ปิด",
    cannotResolve: "ไม่สามารถระบุที่อยู่ได้ กรุณากรอกด้วยตนเอง",
    selectNext: "เลือกที่อยู่ต่อ",
    goBack: "ย้อนกลับ",
    useThisAddress: "ใช้ที่อยู่นี้",
    filterPlaceholder: "พิมพ์คำค้นเพื่อกรอง...",
    noMatch: "ไม่พบรายการที่ตรงกัน",
    processing: "กำลังดำเนินการ...",
    errorSession: "ไม่สามารถสร้างเซสชันได้",
    errorSearch: "ค้นหาที่อยู่ล้มเหลว",
    errorResolve: "ไม่สามารถดำเนินการที่อยู่ได้",
    searchAddress: "ค้นหา",
  },
  fil: {
    title: "Maghanap ng Address",
    searching: "Naghahanap ng address...",
    close: "Isara",
    cannotResolve: "Hindi matukoy ang address. Mangyaring mag-type nang manu-mano.",
    selectNext: "Piliin ang susunod na address",
    goBack: "Bumalik",
    useThisAddress: "Gamitin ang address na ito",
    filterPlaceholder: "I-type ang keyword para i-filter...",
    noMatch: "Walang katugmang resulta",
    processing: "Pinoproseso...",
    errorSession: "Hindi makalikha ng session.",
    errorSearch: "Nabigo ang paghahanap ng address.",
    errorResolve: "Hindi malutas ang address.",
    searchAddress: "Hanapin",
  },
  hi: {
    title: "पता खोजें",
    searching: "पता खोज रहे हैं...",
    close: "बंद करें",
    cannotResolve: "पता निर्धारित नहीं हो सका। कृपया मैन्युअल रूप से दर्ज करें।",
    selectNext: "अगला पता चुनें",
    goBack: "वापस जाएं",
    useThisAddress: "इस पते का उपयोग करें",
    filterPlaceholder: "फ़िल्टर करने के लिए कीवर्ड टाइप करें...",
    noMatch: "कोई मिलान नहीं मिला",
    processing: "प्रोसेसिंग...",
    errorSession: "सेशन बनाने में विफल।",
    errorSearch: "पता खोज विफल।",
    errorResolve: "पता हल करने में विफल।",
    searchAddress: "खोजें",
  },
  my: {
    title: "လိပ်စာရှာဖွေ",
    searching: "လိပ်စာရှာဖွေနေသည်...",
    close: "ပိတ်မည်",
    cannotResolve: "လိပ်စာကိုဆုံးဖြတ်၍မရပါ။ ကိုယ်တိုင်ရိုက်ထည့်ပါ။",
    selectNext: "နောက်ထပ်လိပ်စာကိုရွေးပါ",
    goBack: "နောက်သို့",
    useThisAddress: "ဤလိပ်စာကိုသုံးမည်",
    filterPlaceholder: "စစ်ထုတ်ရန် keyword ရိုက်ပါ...",
    noMatch: "ကိုက်ညီသောရလဒ်မရှိပါ",
    processing: "လုပ်ဆောင်နေသည်...",
    errorSession: "Session ဖန်တီး၍မရပါ။",
    errorSearch: "လိပ်စာရှာဖွေ၍မရပါ။",
    errorResolve: "လိပ်စာဖြေရှင်း၍မရပါ။",
    searchAddress: "ရှာဖွေ",
  },
  id: {
    title: "Cari Alamat",
    searching: "Mencari alamat...",
    close: "Tutup",
    cannotResolve: "Tidak dapat menentukan alamat. Silakan masukkan secara manual.",
    selectNext: "Pilih lanjutan alamat",
    goBack: "Kembali",
    useThisAddress: "Gunakan alamat ini",
    filterPlaceholder: "Ketik kata kunci untuk filter...",
    noMatch: "Tidak ada hasil yang cocok",
    processing: "Memproses...",
    errorSession: "Gagal membuat sesi.",
    errorSearch: "Pencarian alamat gagal.",
    errorResolve: "Gagal menyelesaikan alamat.",
    searchAddress: "Cari",
  },
};

export function getAddressLookupLabels(locale: string): AddressLookupLabels {
  return ADDRESS_LOOKUP_LABELS[locale] ?? ADDRESS_LOOKUP_LABELS.en;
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
