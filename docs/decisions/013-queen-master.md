# ADR-013 · Nền T đã sửa cho Master Rig của Hậu

## Quyết định thay thế ngày 20/12/2026

Chủ dự án chốt hình thể Front và cho phép thay trực tiếp model, Master Rig, cảnh ngồi cùng các bản xem. Quyết định này thay lựa chọn nền T trong phần lịch sử bên dưới và cách dựng cảnh ngồi cũ tại ADR-014. Áp dụng cùng ADR-015 và ADR-017. Không thay nguồn 04, mốc 05 hay hình học ngai đã duyệt. T/A chỉ còn là bài đối chiếu riêng dựng từ nguồn đã kiểm tra.

- Dựng tám lưới từ nguồn bằng `standing.build()`. Dùng chung bộ xương biến dạng, tư thế nghỉ và trọng số của 3A. Master thêm điều khiển IK và điều khiển tổng hợp cho bàn tay, mặc định bằng 0. Các bài chuyển động giữ FK và các hiệu chỉnh cần cho bài tương ứng.
- Dùng cùng hàm tạo tư thế với 3B để đặt tay, gối, hông, nếp váy và áp lực hai ống tay. Lưu Master đứng và cảnh ngồi không kèm bài diễn. So tọa độ sau khi mở lại. Cảnh ngồi độc lập và bản xem tĩnh dùng đúng dáng đầu và cuối 3B.
- Chặn sai hình học, sai xương biến dạng và sai trọng số. Lệnh `--check-sync` chỉ đọc để đối chiếu sau khi dựng. Khi thay chủ đích phải duyệt lại và cập nhật dấu tương ứng. Dấu xương dùng ma trận gốc làm tròn đến 6 chữ số thập phân. Dấu trọng số dùng tên nhóm theo thứ tự và cặp chỉ số nhóm, trọng số float32 theo đỉnh.
- Tám lưới dùng vật liệu ngà của 3A. Giữ normal map và UV gốc trong kho 04. UV của mẫu cũ không tương thích với lưới mới. Ngai vẫn kiểm tra texture nhúng. Chưa mở tối ưu hay game-ready.

## Lịch sử nền T


Chủ dự án chọn T-Pose đã sửa để gắn xương, giữ A-Pose để so sánh và cho phép cập nhật trực tiếp đầu ra thử nghiệm. Quyết định này tiếp nối [ADR-012](012-queen-bind-study.md) và mở phần dựng Master Rig theo *tài liệu.md* §5, §6, §10 và *tài liệu thêm.md* §4.1, §10, §16.

## Quyết định

- Giữ nguyên nguồn 04 và model tĩnh. Khi dựng rig hoặc bản thử, áp dụng cùng bước sửa lưới cục bộ lên bản trong bộ nhớ. Chỉ dùng mốc và hình học nguồn đã kiểm tra. Mọi mẫu so sánh và ảnh đều có thể xóa rồi tạo lại.
- Dùng bộ điều khiển Blender tùy chỉnh cho Hậu. Cơ sở lựa chọn là nhu cầu điều khiển lớp áo chạm cứng theo góc, giữ đường ráp khi hạ vai và tái hiện được các bài đã xem. Chưa so trực tiếp với Rigify.
- Dựng `assets/characters/queen/rig.blend` từ `model.blend` với một gốc `QueenRoot`. Tách bộ điều khiển, cơ cấu phụ và xương biến dạng. Tất cả tư thế dùng chung một lần gắn. Tệp lưu ở T-Pose và không chứa clip.
- Phân bố lại trọng số theo vùng, làm tròn nách và thu khoảng hở ở mép áo trên cả hai bên. Giữ đường phân lớp mảnh để bảo toàn nét chạm và khả năng điều khiển riêng của áo, váy và tay áo. Tránh sửa theo số thứ tự đỉnh hoặc theo từng bài thử.

## Điều kiện tiếp theo

Đánh giá trước hết bằng hình ảnh khi mặc áo và ẩn áo. Đối chiếu kết quả khi hạ tay từng đoạn, nhìn chéo từ hai phía, kiểm tra mặt sau và nếp vải khi ngồi. Kiểm tra giao mặt hỗ trợ phát hiện lỗi bị che. Chưa phê duyệt mỹ thuật, clip chiến đấu hay xuất bản game. Xem [báo cáo mới](../validation/queen-master.md).
