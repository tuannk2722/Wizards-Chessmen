# ADR-049 · Tốt ăn Tốt và tiếng trượt dùng chung

Ngày 28/12/2026, chủ dự án mở M3.3B theo `Downloads/plan.md` và chọn tiếng di chuyển của Hậu cho toàn bộ các quân. Giữ [ván r6](047-duel-presentation.md), [Tốt r2](048-pawn.md), luật, ô 70 mm và các bản mẫu đã khóa. Giới hạn hai WAV của [ADR-042](042-m2.md) vẫn áp dụng cho cảnh Hậu ăn Mã. Đòn của Tốt có nguồn riêng theo chỉ định. Cùng ngày, chủ dự án duyệt toàn bộ hình, chuyển động, âm thanh và cảnh tích hợp. Chốt [r2](../../assets/m33b.json) làm chuẩn nội bộ.

## Di chuyển

- Dùng bản gốc `Queen_Move.wav` của chủ dự án. Giữ chất ma sát và tiếng khựng, điều chỉnh theo thời gian thực sự trượt của [đường đi](../../web-preview/game/motion.ts). Đoạn xoay trong ô và lúc chờ quân nhường không phát tiếng kéo. Nhập thành có một nhịp chung. Mã trượt chữ L hãm nhẹ ở chỗ đổi hướng. Mã nhảy chỉ có nhịp bật và chạm bàn. Đòn Hậu ăn Mã tiếp tục dùng bản phối r6, kể cả khoảng lặng khi đánh sát ô.
- Ở 1×, cắt và trộn chéo các vùng của nguồn 48 kHz để giữ cao độ. Lấy mẫu 46.787 và 62.813 cho đỉnh ma sát và lúc dừng. Đặt đỉnh thứ nhất ở 56% thời gian trượt thông thường, ngay sau vận tốc cực đại của đường nội suy. Đặt đỉnh thứ hai ở tâm đích. Giữ thêm tối đa 118 ms tiếng lắng, có thể cắt khi có nước mới. Tốc độ trình diễn tác động cả hình và âm như r6.
- Ghép trước đòn Tốt theo [marker](../../web-preview/pawn/attack.ts) và phát bằng một nguồn stereo cho mỗi lần diễn liên tục. F23 bật, F38 đổi chiều, F44 chạm, vỡ ba tầng cách nhau 25 ms, F49 dừng cứng. Chỉ phát sau thao tác người chơi. Giữ vị trí mẫu khi tạm dừng, bỏ qua đoạn tắt âm, ngừng khi hủy. Dùng thời gian Web Audio khi chạy, giới hạn bước đuổi hình 120 ms. Nếu thiết bị ngừng tiến, chờ tổng cộng tối đa một giây trước khi tiếp tục không tiếng.

## Tiếp xúc và phục hồi

- Lấy quân bị ăn theo định danh biến mất giữa hai thế. Chỉ thay cách trình diễn khi cả hai đều là Tốt. Dùng lưới và 12 mảnh theo khóa r2, giữ đường lăn mép, độ nghiêng và đường cao. Khi bắt qua đường, đổi tầm ngang sang 70 mm, đánh vào ô có nạn nhân, trượt từ F84 đến F96 sang ô đích hợp lệ và kết thúc ở F105. Khi cần, chỉ xoay chiếu sau khi vào tâm đích.
- Đỉnh Tốt lệch tâm. Với hướng ngang có thể còn khe 0,208 mm khi bắt qua đường. Nạn nhân bắt qua đường hoặc đang chiếu quay về phía đòn trong F4–20. Dùng đúng hướng đón cho mặt ngoài và tâm mảnh. Các trường hợp còn lại giữ hướng nghỉ. [Biên bản](../validation/m33b.md) ghi phép đo trên lưới thật.
- Mô phỏng theo bước 1/720 giây từ va, hộp quân lân cận cố định, giới hạn nền theo bàn 560 mm. Bật va chạm giữa mảnh ở F49. Thu nhỏ mảnh trong 12 mm cuối khi tâm tiến ra mép. Thu những mảnh còn lại F71–79. Máy tính cả đỉnh đường bay khi chọn góc, nhường điều khiển tay, trả góc chơi và vật liệu. Khi thiếu mảnh, hiển thị cảnh báo và dùng nước đi nhanh. Khi thiếu âm, giữ phần hình. Luật vẫn ghi đúng một lần.

Chưa áp dụng đòn Tốt hoặc mẫu vỡ cho cặp khác. M3.3C và D chờ giao riêng.
