# ADR-017 · Kiểm tra Hậu đứng lên và ngồi xuống

Chủ dự án duyệt 3A và mở 3B. Áp dụng *tài liệu.md* §3, §5, §10–11 và *tài liệu thêm.md* §10–12, §16. Dùng ngai độc lập theo [ADR-016](016-throne.md). Chưa mở mốc nắm hoặc di chuyển ngai.

- Bắt đầu từ dáng ngồi đã duyệt. Lấy dáng đứng thả lỏng từ điều khiển 3A trên Master Rig. Giữ T làm tư thế gắn xương. Đứng chếch về phía trước theo hướng nhìn ban đầu, đủ chỗ cho gấu váy. Giữ ngai cố định suốt lượt đi và về.
- Tính góc khớp từ vị trí cổ chân trên mặt phẳng dọc. Ghi vào điều khiển FK để các driver váy nhận đúng góc đùi. Chân trái bước trước, chân phải theo sau. Lùi theo thứ tự ngược lại. Thân nghiêng về phía chân trụ. Hạ người chậm hơn lúc đứng dậy.
- Dùng lại nếp ngồi và độ ép tay áo của [ADR-014](014-queen-support.md). Điều chỉnh diễn xuất bằng keyframe trên các bộ điều khiển của rig. Không sửa lưới theo từng khung.
- Bản GLB thử gộp dữ liệu xương và trọng số hình dạng vào cùng một đoạn. Chỉ thay driver bằng mẫu khi xuất trên bản trong bộ nhớ. Giữ các điều khiển và driver trong BLEND. Kiểm tra nhập lại và chạy trong Chrome trước khi duyệt hình ảnh.
- Kết quả ở khu vực kiểm tra, tách khỏi thư viện chuyển động. Xem [phạm vi đã kiểm chứng](../validation/queen-posture.md).

## Chuyển 3B sang hình thể đã chốt ngày 20/12/2026

Quyết định này thay phần chọn rig, dáng gắn và hiệu chỉnh của mẫu cũ ở trên. Chủ dự án đã chốt [hình thể 3A](015-queen-motion.md) và yêu cầu hoàn thiện 3B trên mẫu này. Giữ nguồn 04. Sau đợt đồng bộ, Master và cảnh ngồi riêng dùng Front theo ADR-013 cập nhật. Dựng lại bằng `standing.build()` và `standing.bind_arms()` từ nguồn, bỏ bài tay ngắn khỏi cảnh 3B, giữ trọng số và driver. Ngai theo ADR-016 đứng yên. Không lấy lưới từ thư mục kiểm tra.

Đặt khớp tay theo điểm tì. Điều khiển trên `CTRL_Pelvis` cho phép chỉnh độ ép từng ống tay, nếp hông và gối, vải ngồi và độ thu gấu. Các hình hiệu chỉnh dùng vùng giải phẫu và vị trí theo tiết diện vải, dùng chung cho hai chiều. Bàn chân đặt theo nghiệm hai đoạn. Kiểm tra dáng đứng trùng tám lưới đã chốt sau tịnh tiến và dáng ngồi cuối trở về đúng điểm tựa ban đầu. Giữ các tiếp xúc chịu lực trong phạm vi đã chỉ định. Bản xuất thử gộp chuyển động xương với sáu kênh trọng số hình dạng.
