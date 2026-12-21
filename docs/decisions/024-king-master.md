# ADR-024 · Master Rig Vua

Chủ dự án duyệt [4A lượt 6](023-king-form.md) và yêu cầu thực hiện tiếp theo *tài liệu 2.md* §IV, VI. Áp dụng *tài liệu.md* §5–7, 9–11 và *tài liệu thêm.md* §10–12, 17. Chỉ mở 4B. Đứng ngồi, đi, xoay, nắm chuôi kiếm và các bài chuyển động thuộc 4C.

## Quyết định

- Giữ dáng đứng M3B đã chốt. Đọc `model.blend` của Vua và xác nhận mã hình học trước và sau khi gắn xương. Dùng vị trí khuỷu, cổ tay và các đốt ngón R4, gối và cổ chân R2 từ nguồn đã kiểm mã. Đo vai, thân và hông trên lưới thật. Không suy tỷ lệ từ Hậu.
- Chuyển phần mở rộng IK, gót, mũi chân và các kênh tay của Hậu vào `pipeline/rigging/master.py`. Hai quân cung cấp kích thước, thứ tự ngón và vị trí cực riêng. Giữ giao diện gọi của Hậu. Dùng lại `Layout`, `skin` và phép thử đích IK. Giữ các khóa của [ADR-013](013-queen-master.md) và [ADR-022](022-queen-sync.md).
- Với Vua, giữ tóc râu và vương miện theo đầu. Hai vạt choàng đi theo cánh tay đã giải IK hoặc FK. Phía lưng và hai vai có điều khiển vải riêng. Thêm hai xương đỡ mặt trước tà theo độ dịch gối để xử lý lỗi xuyên khi nhấc chân. Giữ tối đa bốn trọng số mỗi đỉnh. Các điểm gắn trên tay và hông chỉ xác định hệ tọa độ ghép với đạo cụ 4A.
- BLEND chứa điều khiển chỉnh sửa. GLB kiểm tra chỉ mang lưới và xương biến dạng. Trình xem áp các ma trận đo từ năm trạng thái tĩnh trong Blender lên cùng GLB. Không lưu action hay tạo biến dạng riêng cho từng tư thế. Kiểm tra tọa độ GLB trực tiếp với 4A và kiểm tra riêng sai số sau khi Blender phục dựng skin theo dung sai rig 0,001 mm.

Xem [biên bản và giới hạn](../validation/king-master.md). Chủ dự án đã duyệt 4B và mở 4C.
