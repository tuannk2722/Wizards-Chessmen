# ADR-043 · Luật, góc nhìn và bản chuẩn M3.1

Cập nhật sau r5. [ADR-044](044-board-motion.md) chốt r6b cho ván hiện hành. Phần bên dưới ghi quyết định luật, điều khiển và bản đối chiếu 60 mm.

Ngày 27/12/2026, chủ dự án mở M3.1 và chọn **chess.js** bọc trong mô-đun độc lập theo đề xuất của SPEC cũ. Quyết định bổ sung phần chọn thư viện luật còn mở của ADR-001. Giữ Vite, TypeScript, React, Three.js và React Three Fiber cho game, giữ nguyên các trang lab.

Tự viết lại luật sẽ phải duy trì riêng các ngoại lệ của nhập thành, bắt qua đường và ký hiệu SAN. Dùng chess.js cho những phép tính này. Theo ADR-006, tự kết thúc ở ba lần lặp hoặc 100 nửa nước không đi Tốt và không ăn quân, ưu tiên chiếu hết. Đếm lặp theo bốn trường đầu của FEN mặc định do chess.js trả về để bỏ quyền bắt qua đường khi Tốt bị ghim và không được phép bắt. Xem [ca hồi quy](../validation/m31.md).

[Luật](../../web-preview/game/match.ts) kiểm lệnh theo ảnh chụp trạng thái của phiên, gán định danh quân và công bố kết quả trước khi trình diễn. Giao diện chọn phong cấp trước khi ghi. Bỏ qua hoặc phục hồi cảnh chỉ lấy trạng thái đã ghi. Chưa lập API công khai, bản lưu hay giao thức mạng. Kiểm [T-07–11](../../web-preview/tests/m31.test.mjs) bằng Node và kiểm tích hợp trong Chrome.

## Chốt r5 ngày 27/12/2026

Chủ dự án tạm duyệt kết quả đến [r5](../validation/m31.md#r5) và yêu cầu chốt đồng bộ. Áp dụng bản này cho ván hai người trên cùng thiết bị. CAM-01 đổi góc mặc định từ chéo sang chính diện. Giữ hai góc cận phối cảnh và góc từ trên. Mỗi phe có góc riêng, chuyển phía khi xong nước. Vùng biểu tượng giữ nguyên chiều cao khi chọn và bỏ chọn. Các ảnh và kết quả r3, r4 chỉ dùng đối chiếu lịch sử.

[Khóa M3.1](../../assets/m31.json) ghi SHA-256 của 11 đầu vào, 6 tệp gói và chứng cứ riêng của lượt duyệt. [Kiểm khóa](../../README.md#m31) chỉ đọc. Dựng và thử trên lượt mới. Giữ các tệp lớn ngoài Git, giữ nguyên các khóa nhân vật và M2. Phạm vi duyệt nội bộ dùng mô hình tĩnh, chưa mở các phần còn lại của M3 hoặc phát hành.
