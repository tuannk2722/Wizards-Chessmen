# ADR-032 · Sản xuất chuyển động kết hợp và trách nhiệm của agent

Ngày 22/12/2026. Chủ dự án duyệt phương pháp và lộ trình trong trao đổi sau [Bước 0](031-technical-qa.md), giao tổ chức lại hệ thống tài liệu trước. Quyết định áp dụng cho các việc mới. Giữ nguyên phạm vi nghiệm thu 3–5 và các khóa đối chứng.

## Lý do

[5C](../validation/queen-cheek.md) từng báo khoảng cách tay–mặt 0,00085 mm dù lòng tay quay sai. Cằm bị che dù kiểm tra giao mặt chưa chỉ ra vấn đề. [4F](../validation/king-closure.md) và [5E](../validation/motion-comparison.md) thiếu nhật ký giờ lao động đối chứng. Đổi vài góc rồi dựng lại toàn bộ khiến chủ dự án phải tìm và hướng dẫn sửa từng lỗi. Cần kiểm tra cả diễn xuất, chuyển tiếp, khả năng tái dùng và công sức duyệt.

## Quyết định

1. Giữ Blender, Master Rig đã duyệt, hình thể Front, Three.js và các khóa. Dùng tham chiếu, tư thế chính có thể sửa trực quan, tư thế trung gian, đường cong và hoàn thiện chi tiết theo [quy trình](../ANIMATION.md). Giữ Python cho dựng lại, công cụ tạo dáng, giải ràng buộc, xử lý dữ liệu, bake, xuất và kiểm tra. Các bài cũ tiếp tục là đối chứng.
2. Agent tự chuẩn bị, điều khiển, xem, tìm lỗi và sửa. Chủ dự án quyết định ý đồ, so phương án nghệ thuật và duyệt mốc. Có thể dùng Blender đang chạy qua MCP trên cảnh làm việc an toàn. Phải có đường tái dựng và kiểm tra bằng CLI. Không yêu cầu chủ dự án biết chỉnh xương.
3. Chọn phương pháp theo hành động qua [6A](../STAGE-6.md). So cả tạo trực quan, thư viện, mocap và hỗ trợ vật lý với quy trình hiện tại. Tạo từ văn bản chỉ dùng thăm dò. Chưa chọn nhà cung cấp, chưa xác nhận tiết kiệm, chưa mua gói hay thuê người.
4. Đo thời gian làm, công sức của chủ dự án, số lần sửa, lỗi lọt và chi phí riêng. Duyệt kỹ thuật, mỹ thuật và phát hành độc lập. Các ngưỡng đang thử không tự trở thành điều kiện sản xuất.
5. [SPEC](../SPEC.md) quản lý phạm vi và tình trạng. [AGENTS](../../AGENTS.md) quy định cách thực hiện. Quyết định mới phải ghi rõ mục được thay, lý do, phạm vi và hệ quả. Biên bản lưu kết quả theo thời điểm.

## Hệ quả

Ngày 23/12/2026, chủ dự án duyệt toàn bộ hệ thống tài liệu và yêu cầu chưa triển khai 6A. Phương hướng 6A–6E đã duyệt. Khi chủ dự án giao rõ một mốc hoặc phần việc, cập nhật trạng thái và thực hiện đúng phạm vi đó, không hỏi duyệt lại phương pháp. Không chuyển tệp thử thành nguồn hoặc thay dấu khóa để khớp kết quả.
