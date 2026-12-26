# ADR-038 · Camera chiến đấu trên bàn cờ

Ngày 26/12/2026, chủ dự án mở bước 2 của 6E theo `plan.md` cục bộ sau khi duyệt r12. Bổ sung quy tắc camera của GAME, giữ các mốc CAM-01–05. Giữ thế cờ dễ đọc và tương tác trong không gian thật. Không dọn sạch các quân xung quanh để dựng cảnh riêng.

## Ba mức trình diễn

1. Đi thường, tắt điện ảnh hoặc bật giảm chuyển động thì giữ góc chơi (CAM-05, UX-03).
2. Ăn thường mặc định dùng một cú máy liên tục (One-Shot Dynamic Framing). Trượt 0,35–0,5 giây từ góc chơi vào góc chéo cao 28–38°, ôm hai quân và điểm chạm. Bám nhẹ qua Impact, vỡ và lắng, rồi trả mượt về đúng góc ban đầu. Thiết kế dùng chung cho 1–7 ô, tránh cắt máy lặp lại suốt ván 30–50 nước.
3. Đòn đặc trưng, kết thúc, chiếu hết hoặc xem lại (ví dụ M2 d6e5) có thể nhấn một hoặc hai nhịp liền mạch. Tiến nhẹ khi lấy đà, mở rộng hoặc xoay nhẹ theo cung quất và giữ rõ điểm chạm. Rung rất nhẹ 2–3 khung tại Impact là tùy chọn, luôn tắt khi giảm chuyển động.

## Ba tầng xử lý che khuất

1. Từ trung điểm hai quân xét 4–6 góc quanh trục đánh, trái/phải ±35–65°, cao 28–42°. Ưu tiên phía góc chơi và độ cao mặc định. Dò nhiều tia từ máy tới Impact và vùng đỉnh, thân, đáy ở cả hai mép và giữa mục tiêu. Kiểm cả bóng quân chắn. Có góc thoáng hợp lệ thì giữ nguyên độ đục mọi quân.
2. Khi góc tốt nhất còn bị 1–2 quân cao chắn (Tượng 97 mm, Vua 95 mm), chỉ giảm độ đục hoặc dùng dither cho đúng quân chắn tia xuống 0,18–0,25. Chuyển mượt trong 0,15 giây khi diễn và phục hồi sau đó. Giữ hình dáng để người chơi nhận ra quân.
3. Bị vây kín bốn phía thì nâng lên góc chéo 50–60°. Nếu vẫn che hoặc cắt gần, trở về góc chơi an toàn (CAM-04). Thu mảnh khi sang ô khác hoặc hết hạn, dọn hết khi hủy (PHYS-05).

## Ràng buộc và cách kiểm

- Giữ luật 180°, cùng phía đường kẻ đánh → mục tiêu cả lúc vào và ra. Không nhảy trục như đoạn cắt #67–68. FOV 32–42°, ưu tiên 35–38° để giữ tỷ lệ tượng trên ô 60 mm, tránh méo ở 60° trở lên.
- ANIM-07, UX-05, T-05 dùng một đồng hồ cho diễn xuất, camera, hiệu ứng và âm thanh. Tạm dừng đóng băng, kéo xoay nhường điều khiển tại góc hiện thời. Bỏ qua và đặt lại ngắt máy tự động, phục hồi góc chơi và dọn trạng thái. Kiểm trước, đúng và sau Impact, cả khi vượt marker trong một khung.
- RISK-06, ANIM-11 kiểm thể tích quét độc lập với tầm nhìn và độ đục. Trống hai ô kề thì dùng cung rộng. Theo điều chỉnh của chủ dự án sau bản thử bước 2, xét mọi quân phụ ở cả hai phe chắn đường tiếp cận hoặc động tác của người và đạo cụ. Cho riêng các quân đó mờ hoặc ẩn trước khi giao, giữ đòn đầy đủ, phục hồi sau khi đi hoặc đánh xong. Áp dụng cả khi tắt điện ảnh. Giữ ô, trạng thái luật và va chạm với mục tiêu. Không gây sát thương quân kề. Khi đồng thời che tầm nhìn, ưu tiên ẩn trong lúc giao. Đồng bộ bóng, độ đục, ghi chiều sâu và hiển thị khi kết thúc, hủy, bỏ qua hoặc đặt lại. Tạm dừng giữ nguyên trạng thái. Thay quy tắc rút gọn vì vướng quân ở bản thử đầu.
- 6E dùng `DynamicFramingCamera(attacker, target, impactTime, side)` với tham số cảnh, One-Shot 36°, 2–3 quân giả kề, Hậu Front r12 và Probe55. Kiểm góc thoáng, né, mờ chọn lọc, góc cao, ẩn và trả quân vướng khi quét, Impact đúng một lần, bụi nhẹ, mảnh thử, âm và hủy sạch trên Chrome. Chưa làm nhiều máy, DOF, motion blur nặng hay bảng chỉnh từng ô.
- M2 d6e5 đến M3 toàn bàn 32 quân tái dùng bộ này, tinh chỉnh khoảng cách và độ cao theo boundingBox từng cặp (CAM-03), kiểm sáu loại, hai phe, mọi hướng. Khi đó mới cân nhắc chế độ đặc biệt. Chủ dự án duyệt riêng. Bản thử không thay DEMO-04–08.
