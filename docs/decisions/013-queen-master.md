# ADR-013 · Nền T đã sửa cho Master Rig của Hậu

Chủ dự án chọn T-Pose đã sửa để gắn xương, giữ A-Pose để so sánh và cho phép cập nhật trực tiếp đầu ra thử nghiệm. Quyết định này tiếp nối [ADR-012](012-queen-bind-study.md) và mở phần dựng Master Rig theo *tài liệu.md* §5, §6, §10 và *tài liệu thêm.md* §4.1, §10, §16.

## Quyết định

- Giữ nguyên nguồn 04 và model tĩnh. Khi dựng rig hoặc bản thử, áp dụng cùng bước sửa lưới cục bộ lên bản trong bộ nhớ. Chỉ dùng mốc và hình học nguồn đã kiểm tra. Mọi mẫu so sánh và ảnh đều có thể xóa rồi tạo lại.
- Dùng bộ điều khiển Blender tùy chỉnh cho Hậu. Cơ sở lựa chọn là nhu cầu điều khiển lớp áo chạm cứng theo góc, giữ đường ráp khi hạ vai và tái hiện được các bài đã xem. Chưa so trực tiếp với Rigify.
- Dựng `assets/characters/queen/rig.blend` từ `model.blend` với một gốc `QueenRoot`. Tách bộ điều khiển, cơ cấu phụ và xương biến dạng. Tất cả tư thế dùng chung một lần gắn. Tệp lưu ở T-Pose và không chứa clip.
- Phân bố lại trọng số theo vùng, làm tròn nách và thu khoảng hở ở mép áo trên cả hai bên. Giữ đường phân lớp mảnh để bảo toàn nét chạm và khả năng điều khiển riêng của áo, váy và tay áo. Tránh sửa theo số thứ tự đỉnh hoặc theo từng bài thử.

## Điều kiện tiếp theo

Đánh giá trước hết bằng hình ảnh khi mặc áo và ẩn áo. Đối chiếu kết quả khi hạ tay từng đoạn, nhìn chéo từ hai phía, kiểm tra mặt sau và nếp vải khi ngồi. Kiểm tra giao mặt hỗ trợ phát hiện lỗi bị che. Chưa phê duyệt mỹ thuật, clip chiến đấu hay xuất bản game. Xem [báo cáo mới](../validation/queen-master.md).
