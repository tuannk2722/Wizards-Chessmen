# ADR-011 · Nền sản xuất nhân vật

Ngày 19/12/2026, chủ dự án yêu cầu khởi tạo Git riêng ở Wizard's Chessmen. Lịch sử, SPEC, ADR-001…010 và toàn bộ nguồn cũ giữ tại Wizard's Chess, commit `ab5e07a708d1846001c4b5a1366190a1779a32f6`. Không nối remote hoặc sửa kho cũ.

Phạm vi đã chốt theo §13–15 của *tài liệu thêm.md* và §9–11 của *tài liệu.md* gồm bảo toàn, kiểm toán sáu quân, chuẩn hóa đầu vào, dựng model Hậu, kiểm tra GLB và trình xem chung. Master Rig thuộc lượt sau. Đây là công việc chuẩn bị asset M3, chưa nghiệm thu M2 hoặc M3.

## Tiêu chí

- Kiểm tra toàn bộ bảng kê M3B, Hậu 04 và mốc Rig 05. Chỉ nhập nguồn đứng, đích trên bàn, đạo cụ, mẫu Hậu đã xử lý cùng mốc so sánh. Không nhập mã clip.
- Giữ tỷ lệ, ô 60 mm, tác phẩm chạm cổ, UV và normal map. Mốc thử cận cảnh theo SPEC §10 là 20–50 nghìn tam giác và ảnh 1–2K. Không ép giảm lưới biến dạng.
- Tách cấu hình quân và thao tác dùng chung. Chỉ đọc nguồn cố định khi dựng. Đầu ra kiểm thử có thể xóa. Duyệt kỹ thuật và mỹ thuật độc lập. Chưa đưa vào game-ready.
- Kiểm tra trên Blender và Chrome, so nhiều góc, thử lỗi tải, thử dựng lại khi thiếu toàn bộ kết quả kiểm tra trước.
