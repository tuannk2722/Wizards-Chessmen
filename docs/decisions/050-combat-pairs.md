# ADR-050 · Ghép đòn và mục tiêu trong ván

Ngày 28/12/2026, chủ dự án giao các phần còn lại của `Downloads/plan.md`. M3.3C kiểm hai chiều Hậu và Tốt. M3.3D dùng kết quả để chuẩn hóa cách mở rộng. Chủ dự án duyệt [r1](../../assets/m33cd.json) làm chuẩn nội bộ ngày 28/12/2026. Mở rộng [ADR-047](047-duel-presentation.md) và [ADR-049](049-pawn-combat-sound.md). Giữ các bản chuẩn, clip, rig, WAV, ô 70 mm và luật.

## Chọn cảnh từ giao dịch

[Match](../../web-preview/game/match.ts) vẫn xác nhận đúng một nước. [Bảng cặp](../../web-preview/game/pairs.ts) dùng loại quân trước nước và loại bị ăn. Quân từng phong cấp đánh theo loại mới. Tốt ăn khi phong cấp đánh xong mới đổi hình. Dùng định danh biến mất để phân biệt đích và ô vỡ khi bắt qua đường. [Bộ nạp](../../web-preview/game/models.ts) chọn bộ phát và kiểm tài sản cho cả giao diện lẫn bàn. Thiếu bộ mảnh thì cảnh cần nó báo lỗi và đi nhanh. Cặp chưa đăng ký vẫn theo đường đi cơ sở.

| Đòn | Mục tiêu | Cách đặt và phản ứng |
|---|---|---|
| Ngai | Mã | Giữ các hướng M3.2, trộn về tư thế lúc cắt, 16 mảnh M2 theo tỷ lệ Mã |
| Ngai | Tốt | Xoay 180° so với trục đánh, đo [ba tầm](../../assets/animations/m33c.json) trên Tốt r2. Vỡ 12 mảnh theo hướng cạnh ngai |
| PAWN_ATK_01 | Tốt | Giữ đường đế, hướng đón, ba tầng và bắt qua đường của r2 |
| PAWN_ATK_01 | Hậu | Xoay Hậu và ngai cùng nhau 165° so với trục đánh. Đế chạm vương miện ở 81,709 mm. Vỡ 14 mảnh Hậu và 6 mảnh ngai theo ba tầng |

## Phân công trong mã

- Đòn Hậu dùng chung [clip, đường tiếp cận và trả ngai](../../web-preview/game/combat.ts). Đo vùng tiếp xúc, vận tốc, hướng, thời điểm và khả năng quan sát theo từng mục tiêu. Với Tốt, tâm máy cao 55 mm và khoảng cách tối thiểu 330 mm, 360 mm nếu kề chéo. Khung cũ theo chiều cao của nạn nhân cắt vương miện lúc đứng. Chỉ thay thông số đặt máy cho cặp mới.
- Đòn Tốt dùng chung [đường bay](../../web-preview/game/pawnPath.ts). Thay chiều cao và điểm đón từ lưới thật. Giữ F23, F38, F44 và F49, đồng hồ âm và hiệu ứng. Mảnh Hậu cắt từ đúng hình ngồi đã căn tâm trên bàn. Không cộng thêm độ lệch của nhân vật khi đặt lại.
- [Mảnh đá](../../web-preview/game/fracture.ts) thuộc từng loại mục tiêu. Dùng lại mặt ngoài và vật liệu đúng phe. Cùng một GLB Tốt cung cấp hai phản ứng. Với đòn ngang, chuyển bản sao sang mm, dùng [Rapier 360 Hz](../../web-preview/study/shatter.js) theo chuyển động ngai. Với đòn nghiền, dùng [720 Hz](../../web-preview/game/pawnBreak.ts) theo đế Tốt, nhả tầng cách 25 ms, bật va chạm giữa các mảnh khi tiếp đất. Tại mép bàn, thu mảnh của cặp mới trong 12 mm cuối theo tâm và ngừng mô phỏng mảnh đã ra ngoài.
- [Board](../../web-preview/game/Board.tsx) sở hữu vòng đời phát, bỏ qua và đồng bộ về thế đã ghi. Cả hai bộ phát dùng cùng [máy quay](../../web-preview/game/shot.ts). Đòn Hậu giữ đồng hồ và tiếng vung ngai M3.2, đòn Tốt giữ đồng hồ và âm M3.3B. Cặp mới dùng lại tiếng theo quân tấn công. Không gọi dịch vụ ngoài trong ván.

## Mở rộng

Ưu tiên thêm dữ liệu vào đòn và mục tiêu hiện có. Kiểm hướng nghỉ, hình thể cả đạo cụ, tầm, góc đón và điểm chạm trên lưới thật trước khi đăng ký cặp. Nếu không thể đến điểm chạm mà vẫn giữ điểm tì, tạo và duyệt biến thể riêng. Kiểm mô phỏng, ảnh ở tốc độ thường và chậm, hai phe, sát biên, đông quân, lỗi tải và phục hồi. Chạy lại ma trận thế hợp lệ và đo Chrome toàn bàn. [Biên bản](../validation/m33cd.md) phân biệt bốn cảnh và 26 cặp còn dùng nước nhanh. Không thay API công khai hoặc schema lưu trữ.
