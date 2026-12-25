# Hướng dẫn dự án web skymobile.jp

## Thiết kế giao diện: theo Gemini DemoLab

Chủ dự án chốt 25/12/2026: mọi thiết kế giao diện của web tuân theo quy tắc trong https://github.com/google-gemini/demolab.

- Nguồn chân lý là `.claude/skills/gemini-frontend-design/SKILL.md`. **Đọc hết tệp này trước khi thiết kế hoặc sửa giao diện**, và rà
  từng mục của phần 5 (Pre-Delivery Checklist) trước khi báo xong, kèm ảnh chụp máy tính và điện thoại 390x844.
- Bốn skill chép nguyên bản từ commit `19edd061dae1c4d792928177b7b8a16f0de8e7b6` (bản 1.3.0, Apache 2.0, giấy phép ở
  `.claude/skills/LICENSE-demolab`). Không sửa tay các tệp này; quy tắc riêng của web ghi ở dưới. Cập nhật: chép lại `skills/` từ
  bản mới, đổi mã commit ở đây.

| Skill | Dùng khi |
|---|---|
| `gemini-frontend-design` | Mọi việc giao diện |
| `nano-banana-parallax` | Chỉ trang kể chuyện riêng, khi chủ dự án yêu cầu. Nhiều lớp ảnh 4K nên không dùng cho trang bán hàng |
| `research-visuals`, `deep-research` | Báo cáo, nghiên cứu. Không áp cho giao diện web |

Tạo ảnh bằng Nano Banana cần biến môi trường `GEMINI_API_KEY` (không ghi khoá vào repo). Chưa có khoá thì vẽ SVG hoặc dùng ảnh thật của
sản phẩm.

### Đồng bộ với app khách SKY MOBILE

Chủ dự án chốt 25/12/2026: phong cách web đồng bộ với app khách hàng.

- Màu, gradient, họ chữ, bo góc, icon `lucide` lấy theo app: repo SimCard, `docs/mobile-app/KE-HOACH-APP-KHACH-HANG.md` mục 3.4. Họ chữ
  chính là Be Vietnam Pro, tiếng Nhật dùng phông hệ thống.
- Bố cục, nhịp trang, màn mở đầu, câu chữ, hiệu ứng theo DemoLab. App là màn hình điện thoại nên không chép nguyên bố cục hay thang cỡ
  chữ của app: web vẫn tối đa 3 cỡ ở thân trang, và 13px trở lên ở màn đầu.
- Web không nhận đơn: khách đặt hàng qua app hoặc chat, nên nút chính dẫn tới một trong hai nơi đó.

### Áp vào web này

Phần này là cách hiểu quy tắc cho web bán hàng 9 ngôn ngữ. Mâu thuẫn với skill thì chủ dự án quyết.

- **Màn mở đầu**: trang chủ và trang giới thiệu dịch vụ có hero (tiêu đề chiếm cả chiều ngang, không chia đôi 50/50, tối đa 25 từ phụ,
  một nút chính). Danh sách sản phẩm, chi tiết, tra cứu, tin tức vào thẳng nội dung.
- **Chữ**: một họ chữ chính (Be Vietnam Pro), phông cho tiếng Nhật, Thái, Myanmar, Hindi chỉ là phông dự phòng của họ đó. Giá, mã đơn dùng
  `tabular-nums`, không dùng phông mono. Thân trang tối đa 3 cỡ chữ, màn đầu không có chữ dưới 13px.
- **Dấu tiếng Việt**: skill gợi ý tiêu đề lớn giãn dòng 0.9-1.0. Kiểm bằng ảnh chụp với `vi`, `th`, `my`, `hi`; dấu chạm dòng trên thì
  nới ra.
- **Bỏ**: chữ nhỏ in hoa phía trên tiêu đề, nhãn trang trí, số thứ tự trang trí, thẻ lồng trong thẻ, `transition-all`.
- **Hiệu ứng**: 140-240ms, chỉ `transform` / `opacity` / `clip-path`, luôn tôn trọng `prefers-reduced-motion`.
- **Câu chữ**: nói thẳng lợi ích, không dùng gạch ngang dài, áp cho cả 9 tệp `src/messages/*.json`.
