// Chỗ hình 3D gặp chữ (chủ dự án 23/12: "làm mờ để cảm giác mềm mại hơn, không thấy sự phân tách giữa hai vùng khi cuộn"). Hình không dừng ở
// một đường kẻ: nó tràn xuống dưới sân khấu `SPILL` px và tan dần vào nền trang trong `MELT` px cuối (`stage.ts`). Chữ cuộn lên thì chìm dần vào hình.
// Không phủ dải màu lên chỗ nối: lúc trời đang tối dần, màu phủ lệch màu nền → hiện thành vạch.

/** Hình tràn xuống vùng chữ bao nhiêu (px). Bằng lề trên của đoạn chữ, nên chữ đang ghim không bị che. */
export const SPILL = 22;
/** Đoạn tan dần, tính từ mép dưới của hình (px); sân khấu thấp thì ngắn lại. */
export const MELT = 66;
