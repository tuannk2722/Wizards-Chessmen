# ADR-012 · Thử tư thế gắn xương Hậu trước Master Rig

Ngày 19/12/2026. Sau [ADR-011](011-foundation.md), chủ dự án cho phép làm tiếp Master Rig nếu có bản vượt qua kiểm tra biến dạng. Phạm vi hiện tại là so sánh T và A. Áp dụng *tài liệu.md* §5, §9–11 và *tài liệu thêm.md* §4.1, §10, §14–16.

- Giữ T làm nguồn dựng hình. Trong trình xem tĩnh, đổi tên hiển thị của `rest` thành T-Pose. `defaultPose: seat` chỉ chọn mẫu xem đầu tiên.
- Dựng riêng hai bộ xương thử từ cùng model, mốc, phân bố trọng số và đích vận động. Chỉ thay tư thế lúc gắn. Mẫu ngồi và gập chỉ dùng đối chiếu. Dữ liệu thử chỉ đi vào `validation/latest/queen-bind` và được phép đọc lại trong quá trình kiểm tra.
- Kế thừa kiểm tra giao mặt của bản tĩnh. Nếu phát hiện tự cắt hoặc xuyên lớp, giữ lại ca lỗi và chưa mở Master Rig. Đếm số cặp mặt để định vị lỗi. Chưa đặt ngưỡng phần trăm co giãn để duyệt mỹ thuật.
- Sau khi đủ điều kiện, dựng một Master Rig từ nguồn đã chốt. Tư thế nghỉ trên bàn, tư thế đứng và tư thế hành động là các đích độc lập của rig đó. Không đổi tư thế gắn xương sang dáng ngồi. Không nâng cấp trực tiếp xương thử thành rig sản xuất.

[Kết quả ban đầu](../validation/queen-bind.md) cho thấy cả hai bản vẫn có giao mặt. [ADR-013](013-queen-master.md) ghi lựa chọn của chủ dự án sau khi sửa đường ráp và kiểm tra lại.
