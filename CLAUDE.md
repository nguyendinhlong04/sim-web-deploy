# Hướng dẫn dự án web skymobile.jp

## Giao diện: giữ phong cách hiện có

Chủ dự án chốt 25/12/2026 (thay quyết định thiết kế lại và đồng bộ phong cách với app khách cùng ngày): **giữ nguyên giao diện cũ của
web**, chỉ đề xuất bổ sung sản phẩm và tính năng mới đang có trên app khách.

- Không đổi màu, phông, cỡ chữ, bo góc, bố cục của trang đang có. Phần bổ sung dùng lại token (`tailwind.config.ts`,
  `src/app/globals.css`) và thành phần sẵn có trong `src/components`, nhìn vào phải thấy cùng một web.
- **Ngoại lệ (Hoàng yêu cầu 26/12/2026)**: trang chủ theo màu sắc và bố cục trang chủ của app khách; trang chi tiết sản phẩm trên máy tính được
  bố trí lại; sản phẩm chia đúng 8 danh mục như app. Bảng màu của app (`tailwind.config.ts`) vì vậy dùng chung cho mọi trang.
- Phần bổ sung phải được chủ dự án duyệt trước khi làm.
- **Đặt hàng**: web không nhận đơn. Nút đặt hàng mở cửa hàng ứng dụng theo hệ điều hành của khách: iPhone, iPad mở App Store, Android mở
  Google Play. Link cửa hàng lấy từ SimCard (`storeUrls` trong bootstrap của app), không viết cứng. Link "Đã có app? Mở trong app" đứng
  riêng, không thay nút đặt hàng (iPhone chưa có app mà bấm sẽ báo lỗi).
  Bên cạnh luôn có nút chat với nhân viên (Hoàng chọn 25/12/2026).

## Gemini DemoLab: chỉ áp cho phần bổ sung

Chủ dự án yêu cầu 25/12/2026 dùng quy tắc trong https://github.com/google-gemini/demolab. Skill dùng cho giao diện là
`.claude/skills/gemini-frontend-design/SKILL.md`: đọc trước khi làm phần giao diện mới.

- **Mâu thuẫn với phong cách hiện có thì phong cách hiện có thắng.** Không dùng skill làm lý do sửa trang cũ (chữ nhỏ in hoa trên tiêu
  đề, phông mono, số cỡ chữ... giữ như đang có).
- Phần luôn áp được cho đồ mới: chữ đủ tương phản, hiệu ứng 140-240ms và tôn trọng `prefers-reduced-motion`, câu chữ nói thẳng lợi ích,
  không tràn ngang, kiểm bằng ảnh chụp máy tính và điện thoại 390x844.
- `nano-banana-parallax` chỉ dùng khi chủ dự án yêu cầu. `research-visuals`, `deep-research` dành cho báo cáo, không áp cho giao diện.
- Bốn skill chép nguyên bản từ commit `19edd061dae1c4d792928177b7b8a16f0de8e7b6` (bản 1.3.0, Apache 2.0, giấy phép ở
  `.claude/skills/LICENSE-demolab`). Không sửa tay; cập nhật bằng cách chép lại `skills/` từ bản mới và đổi mã commit ở đây.
