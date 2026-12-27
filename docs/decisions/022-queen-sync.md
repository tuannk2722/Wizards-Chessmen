# ADR-022 · Đóng khung Hậu sau 3E

Chủ dự án mở 3F để đồng bộ, dọn mã và kiểm tra các kết quả Hậu đã duyệt theo *tài liệu.md* §6, §10–11 và *tài liệu thêm.md* §16. Không mở quân khác, đòn tấn công, thư viện clip hay phát hành.

## Quyết định

- Giữ Front, 62 xương biến dạng, trọng số, ngai và [khóa 3B.5](../../assets/characters/queen/runtime-3b5.json). Lấy sáu SHA-256 của [3C](../validation/queen-grip.md), [3D](../validation/queen-gait.md), [3E](../validation/queen-lift.md) tại `4f27afc` làm [đối chứng](../../assets/characters/queen/studies.json). Không suy ra chuẩn từ tệp vừa dựng.
- Dựng mỗi mức vào thư mục tạm, nhập lại GLB, đối chiếu mã băm và báo cáo trước khi thay kết quả cùng tên. Ảnh pháp tuyến 20k phải được đóng gói và dùng đường dẫn tương đối. Khi sai, kiểm tra nguồn, phiên bản công cụ, số luồng và khác biệt hình ảnh. Chỉ đổi chuẩn sau phê duyệt riêng.
- Dùng chung bước chuẩn bị trong `runtime_queen.py`. `queen_checks.py` giữ phép đo phụ thuộc lớp da, khớp, mốc chân và áo Hậu. `review_camera.py` chỉ thiết lập camera và Workbench. Giữ góc, khung, vùng được tì và kiểm tra riêng ở từng bài. Giữ nghiên cứu T/A và 10k, 40k làm đối chứng lịch sử, ngoài đường dựng Hậu 20k.
- Kiểm tra các cảnh BLEND theo hình học và trọng số, đối chiếu bản xuất ở cả Blender và Chrome. Không khóa byte BLEND vì đường dẫn và thông tin lưu có thể thay đổi. Giữ quyền duyệt mỹ thuật và mở mốc tiếp theo cho chủ dự án.

## Bổ sung ngày 21/12/2026

Kiểm tra khả năng dựng lại từ đúng hai nguồn 04 trong thư mục mới theo [quy trình 3F](../../README.md). Giữ nguyên khóa hình học của ngai. Khi byte BLEND khác, cần đóng cảnh vừa lưu, nạp các thành phần vào cảnh kiểm tra và cập nhật ma trận thế giới trước khi so vị trí điểm cầm. Đọc trực tiếp từ thư viện chưa liên kết có thể trả về vị trí gốc thay vì vị trí thực. Tách kiểm tra rig Hậu khỏi phần lưu cảnh dùng chung. Không tự đưa kết quả dựng lại vào bản đã duyệt.

Xem [biên bản kiểm tra](../validation/queen-sync.md).
