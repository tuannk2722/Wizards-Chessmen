# ADR-045 · Hậu ăn Mã trong ván M3.2

Ngày 27/12/2026, chủ dự án mở M3.2 theo mục cùng tên trong `Downloads/plan.md`. Chủ dự án duyệt [r6](../validation/m32-r6.md#chot) ngày 28/12/2026 với điều chỉnh về đánh kề, xoay chiếu theo [ADR-046](046-near-and-check.md) và hướng, âm, vỡ, máy theo [ADR-047](047-duel-presentation.md). Giữ [luật](043-game.md), [bàn 70 mm](044-board-motion.md), [cảnh M2 r3](042-m2.md) và các khóa. Trong ván, riêng Hậu ăn Mã thay cách ẩn nạn nhân ngay từ đầu nước của r6b.

## Đặt đòn trong thế cờ

- Chỉ vào cảnh từ giao dịch đã ghi bởi Match. Dùng loại quân trước khi đi, gồm cả quân từng phong cấp. Giữ hai hướng nghỉ theo thế. Hậu quay theo trục đánh khi trượt, Mã đón đòn. Sau khi ngồi, Hậu quay về hướng quy định ở ô đến. Quân kề vẫn nhường khi đi chéo. Không đổi nước, SAN, FEN hay cách phân xử vì va chạm.
- Mã K01 F0 trên bàn có tỷ lệ 0,87. Bộ 16 mảnh cắt theo tư thế gắn xương. Trộn từ K01 về tư thế đó khi Hậu đến, căn lại tâm và áp cùng tỷ lệ cho cả hai mặt mỗi mảnh, tâm và bao lồi. Dùng [mốc đo riêng](../../assets/animations/m32.json) trong hệ mm, gốc tại vị trí đánh, +Z theo nước đi. Cảnh trong game xoay và dịch cả hệ sang mét. Không kéo dài tay, phóng to nhân vật hoặc dùng tọa độ d6 cũ.
- Tầm 74,853 mm ở M2 vượt một ô thẳng. Khi chuyển về tâm Mã mới, góc 135° khiến ngai chạm giáo trước. Tầm 67 mm và góc 100° còn vướng khiên lúc đứng. Chọn **69 mm, 100°**, va ngựa F93,8322 trên clip. Giữ trượt theo hai mốc âm M2, cộng 21 khung vào marker và chừa 0,21 giây đầu để nhường. Đây là [phương án r4](../validation/m32.md). Ở r6, 69 mm chỉ áp dụng cho đòn xa, 100° là một trong bảy hướng của mỗi tầm.
- Dùng GLB trả ngai M2 sau khi so 195 kênh đầu đến F114 với đòn gốc, trừ Probe55. Giữ tiếp tuyến đã duyệt của Hậu và vật liệu của từng phe trên bàn. Giữ hai WAV chủ dự án cung cấp, phối lại để đỉnh va khớp marker.

## Dựng hình, vỡ và phục hồi

- Áp dụng [ADR-038](038-combat-camera.md) trong R3F. Tách kiểm quét bằng hộp theo thân, ghế, tựa khỏi kiểm tầm nhìn bằng tia xuyên nhóm. Chỉ ẩn quân phụ trong khoảng nguy cơ, kể cả khi tắt điện ảnh. Khi cần mờ, sao vật liệu riêng từng lớp rồi trả bản gốc và bóng. Chọn góc cùng phía, ưu tiên khoảng 35–36° quanh trục vì mặt ngai chắn điểm chạm từ 45° ở góc thử. Khi bị vây, nâng góc hoặc giữ góc chơi. Máy tạm nhường thao tác tay.
- Dùng lại ShatterSystem ở 360 Hz. Khi tải, thử vẽ trên cùng bộ dựng và giữ một vật liệu trong suốt đến khi đóng bàn để tránh biên dịch lại lúc quân mờ đi. Tạo trạng thái Rapier ban đầu ngoài cảnh cho từng giao dịch, đặt sàn 560 mm và hộp cố định theo đúng vị trí, hướng quân gần kể cả sau khi nhường. Chỉ đưa mảnh vào cảnh và tiến mô phỏng từ Impact. Dọn sau 1,4 giây, khi ngủ hoặc khi hủy.
- Bỏ qua và lỗi khi đang diễn trả về trạng thái đã ghi. Tải riêng dữ liệu chiến đấu để ván 3D vẫn chạy nếu thiếu. Thiếu đòn hoặc mảnh thì dùng đường nhanh r6b. Thiếu âm thì tiếp tục diễn. Bật Đi tức thì để bỏ toàn bộ trình diễn. Giữ mốc sau, các đòn khác và chuẩn phát hành ngoài phạm vi.
