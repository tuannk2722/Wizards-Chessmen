# ADR-040 · Hậu M2 dùng bề mặt r2 đã duyệt

Ngày 27/12/2026, chủ dự án duyệt Hậu trong [lượt r2](../validation/royal-m2.md) và yêu cầu áp dụng trực tiếp. Quyết định này thay phần chọn bản hiển thị Hậu cho M2 của [ADR-018](018-queen-runtime.md). Giữ quy trình Master, các khóa chuyển động, các biên bản cũ và mọi quyết định về Vua.

## Quyết định

- Dùng đúng [bản Hậu 47.522 tam giác](../../assets/characters/queen/runtime.json), tám lớp và 62 xương. Dùng cách chiếu pháp tuyến 2K, kiểm SAT, vân khoáng, mòn gờ và đọng màu trong hõm theo [Mã](039-knight-runtime.md). Chọn Ivory mặc định hoặc Crimson bằng `KHR_materials_variants`. Giữ bản đồ độ nhám. Trình xem không tô đè vật liệu Hậu.
- GLB r2 đã duyệt chứa các điểm gắn ngai. Tách lưới ngai 6.900 tam giác để giữ nguyên từng byte của GLB, gắn vào `ThroneRoot` một lần và phát 16 clip 6C đã có. Đòn 6E dùng cùng bề mặt, lấy cơ sở tiếp tuyến từ GLB đã duyệt sau khi xác minh thứ tự đỉnh và UV.
- Làm diễn xuất trên Front và Master Rig. Giữ 20k cho đối chiếu 3B.5–3F, 4D và các bài lịch sử. [Khóa đối chứng](../../assets/characters/queen/runtime-3b5.json) giữ nguyên nội dung. Bộ đọc M2 phải dừng nếu dữ liệu thiếu hoặc khác khóa.
- [Biên bản áp dụng](../validation/queen-m2.md) ghi phép đo với Mã 48k. Các kết quả 6E vẫn là đòn thử. Quyết định này chưa nghiệm thu cảnh d6e5, phát hành hay Vua M2.
