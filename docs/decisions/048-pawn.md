# ADR-048 · Tốt hai phe và PAWN_ATK_01

Ngày 28/12/2026, chủ dự án duyệt kết quả sau chỉnh cú giáng và yêu cầu áp dụng đồng bộ. Chốt [M3.3A r2](../../assets/m33a.json) làm chuẩn nội bộ của Tốt theo [biên bản](../validation/m33a.md#chot). Áp dụng ADR-005, ADR-008 và [ADR-032](032-animation-workflow.md) trong phạm vi này. Giữ nguyên khóa M3.1, [ván M3.2 r6](../validation/m32-r6.md#chot) và các cảnh cũ.

## Quyết định

1. Dựng từ Tốt M3B đã căn tâm. Giữ khối cứng, không xương. Dùng chung lưới 6.000 tam giác và ba ảnh 1K cho Ivory và Crimson. Cùng lưới ở góc cận, góc chơi và hai hàng tám Tốt. So với mức 9.000, giảm 48.000 tam giác cho 16 quân, chênh p99 khoảng 0,008 mm. Chưa đặt ngưỡng LOD hay cam kết tốc độ toàn bàn.
2. Dùng một [quỹ đạo](../../web-preview/pawn/attack.ts) cho hai phe, quay cả cảnh 180° khi đổi phe. Nghiêng 25° theo mép sau. Đế lên cao hơn điểm chạm 46 mm. Ở 30 Hz, bật F23, đạt đỉnh F38, chạm F44, tì bàn F49, kết F84. Nhịp này thay F47 và F56 của bản trước để giữ gia tốc khi giáng và dừng dứt khoát. Sau va, đế đi xuống liên tục, không nảy. GLB mang dịch chuyển gốc và dùng mét. Cảnh Blender lấy 60 mẫu mỗi giây.
3. Tốt vỡ từ đỉnh xuống chân thành ba tầng, mỗi tầng bốn mảnh. Giữ UV ngoài, mặt gãy nhám 0,94 và màu lõi theo phe. Giữ bụi và hạt đá trong bản Chrome. Hai khối 40 và 90 mm chỉ kiểm chiều cao. Mẫu vỡ tính trước chưa kiểm va với quân kề.

## Hệ quả và kiểm lại

Chạy [kiểm khóa và dựng sạch](../../README.md#m33a) trong lượt mới. Giữ nguồn, bản duyệt và bằng chứng riêng. Dùng `before-strike` để đối chiếu nhịp cũ. Chưa ghép đòn hoặc thay Tốt trong ván. Khi mở tích hợp, kiểm lại điểm chạm, hướng, quân kề và phục hồi theo từng thế. Quyết định này không mở M3.3B–D hay phát hành.
