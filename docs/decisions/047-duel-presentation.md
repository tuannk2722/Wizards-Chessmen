# ADR-047 · Tiếng va, hướng đón và khung chiến đấu

Ngày 28/12/2026, chủ dự án duyệt bốn phương án trong `Downloads/plan.md` sau [điều tra r5](../validation/m32-r5-audit.md). Áp dụng cho M3.2, Hậu ăn Mã trên bàn 70 mm. Điều chỉnh [ADR-045](045-game-combat.md) và [ADR-046](046-near-and-check.md) về góc Mã, mốc va và đồng bộ âm, [ADR-044](044-board-motion.md) về hướng nhường đường và [ADR-038](038-combat-camera.md) về thời gian và góc máy. Giữ nguyên các cảnh riêng, nguồn nhân vật, luật, đánh sát ô và xoay chiếu. Cùng ngày, chủ dự án duyệt toàn bộ kết quả, gồm hình ảnh, chuyển động và âm thanh. Áp dụng [khóa r6](../../assets/m32.json) cho ván thường và thế b8xe5. Giữ các giới hạn trong [biên bản](../validation/m32-r6.md#chot).

## Tiếng va và khung vỡ đầu

- Giữ hai WAV và bản phối PCM gốc của M3.2. Căn mốc từng đòn trong khoảng lặng. Khi hình hoặc âm đã vào tiếng va, giữ nguồn đang phát, kể cả khi đổi tốc độ. Sau tạm dừng, tiếp tục từ mẫu đang nghe. Tắt âm chủ động bỏ qua phần đã đi qua. Phân biệt tạm dừng với hủy giao dịch để lần sau có thể đánh lại.
- Nếu thiết bị dừng gần va, kể cả khi báo đang chạy nhưng con trỏ đứng yên, cho phép đồng hồ trình diễn chờ tổng cộng tối đa một giây trong nước đó. Hết giới hạn bỏ tiếng va cũ, tiếp tục ván. Không giữ hình khi thiếu âm, tắt âm hoặc âm lượng bằng 0. Khi luồng chính bị chặn, âm vẫn có thể đi trước hình.
- Biên dịch nhóm mảnh trong cảnh với đèn thật trước lần vẽ thử. Giữ mô phỏng Rapier 360 Hz sau va. Hoãn phương án tính trước các bước mô phỏng khi Hậu lấy đà vì có thể gây khựng sớm hơn.

## Đặt hướng và tiếp xúc

- Lấy góc nghỉ của Mã trừ góc trục đánh. Chọn góc gần nhất theo cung ngắn trong bảy tiếp xúc của từng tầm, gồm góc cũ 100°. Dùng đồng thời góc, khung, điểm và hướng vận tốc của cùng lần đo trên bề mặt ngựa. Mảnh và mô hình nguyên dùng chung phép đặt. Tính đường chuyển động vật cản của Hậu từ cùng clip ở 360 Hz, nội suy theo phần lẻ của khung va.
- Hậu vẫn xoay theo trục để đánh. Mã kề có 25 khung để chuyển từ thế nghỉ sang thế đón. Quân phụ nhường chéo giữ hướng nếu hình chiếu ở góc hiện tại đủ chỗ. Tính khoảng trống theo hai cạnh ô và pháp tuyến đường đi, kể cả ở hàng cuối. Khi không đủ chỗ thì dùng hướng phe như cũ.

## Chọn máy một lần trong từng đòn

- Đo trước trên hai GLB đã kiểm mã băm. Mỗi tổ hợp tầm và hướng có 14 góc mỗi phía, phương ngang 35–65°, độ cao 28–60°. Đo tầm nhìn Hậu, Mã, ngai lúc lấy đà và sau va. Ở 1, 0,35 và 0,01 khung trước va, bắn 49 tia trên mỗi đĩa bán kính 4 mm tại cạnh ngai đang di chuyển và vị trí chạm trên ngựa. Chấm theo phía thấy ít hơn, tăng trọng số khi gần va và phạt mất hẳn một bề mặt.
- Khi biết thế cờ, giữ phía máy, ưu tiên thấy cả hai quân, đường vung, vùng chạm và quãng quay ngắn. Dò qua nhóm và lớp của từng quân phụ ở từng thời điểm, tính đúng khoảng ẩn khi nhường đường ngai. Xét góc cao cả khi hai nhân vật tự che nhau. Giữ cơ chế làm mờ chọn lọc, ẩn khi giao, trả vật liệu và bóng, về góc chơi nếu không an toàn.
- Cú máy vào và ra kéo dài theo quãng đổi hướng, dừng trước va ít nhất 0,55 giây ở nhịp 1×. Không trì hoãn Hậu đứng dậy. Máy vẫn nhường thao tác tay. Xem [kiểm chứng](../validation/m32-r6.md).
