# ADR-046 · Đánh sát ô và xoay chiếu

Ngày 28/12/2026, chủ dự án yêu cầu sửa trực tiếp M3.2. Điều chỉnh [ADR-044](044-board-motion.md) về hướng khi chiếu và [ADR-045](045-game-combat.md) về tầm đánh, âm thanh và xoay vào ô đích. Giữ M2 r3, M3.1 r6b, nguồn nhân vật và luật. Chủ dự án duyệt các thay đổi từ [r5](../validation/m32.md#r5) trong [r6](../validation/m32-r6.md#chot) cùng [ADR-047](047-duel-presentation.md).

## Hậu ăn Mã

- Xét số hàng và cột chênh nhau. Nếu mức chênh lớn nhất là một thì hai quân kề nhau. Trường hợp thẳng cách 70 mm, chéo cách 70√2 mm. Gốc đòn giữ ở tâm ô xuất phát. Cả hai trường hợp dùng [tiếp xúc riêng](../../assets/animations/m32-near.json). Nước xa vẫn tiếp cận đến tầm 69 mm theo [tiếp xúc r4](../../assets/animations/m32.json).
- [Bộ phát](../../web-preview/game/combat.ts) lấy tư thế bằng [AnimationMixer.setTime](https://threejs.org/docs/pages/AnimationMixer.html). Khi kề nhau, bắt đầu ngay từ F14 của clip Hậu. Xoay tại tâm ô theo trục đánh trong bảy khung đầu, vào F19 rồi đứng và vung ngai theo clip. Khử tịnh tiến của ngai trong hệ cục bộ trước khi xoay. Dùng cùng độ lệch căn tâm cho nhân vật, quét đường ngai, đường va chạm và mốc vỡ. Giữ tỷ lệ, tư thế nắm và 16 mảnh.
- Giữ hai WAV. [Web Audio](https://developer.mozilla.org/en-US/docs/Web/API/AudioBufferSourceNode/start) nhận độ lệch theo giây của bộ đệm gốc. Khi kề nhau, chỉ mở đoạn phát từ khoảng lặng 9 khung trước va, bù chênh lệch marker. Sau khi ngồi lại, Hậu trượt vào ô đích cùng tiếng trượt thứ hai. Khi dừng, tiếp tục, đổi tốc độ hoặc bỏ qua vẫn theo đồng hồ hình.

## Xoay chiếu

- [Match](../../web-preview/game/match.ts) đã lưu các ô chiếu bằng [chess.js attackers](https://jhlywa.github.io/chess.js/). Dùng danh sách của thế sau để xác định hướng. Không ghi thêm nước hoặc thay đổi vị trí quân theo camera.
- Giữ hướng ban đầu của quân đang đi cho đến khi đến tâm, kể cả khi đi chéo rời hàng cuối. Tách hướng nhìn Vua khỏi hướng đánh. Động tác nhường chỗ của quân phụ và xoay theo trục đòn để đánh Mã vẫn diễn ra khi cần. Với nước thường tạo chiếu, giữ tâm 65 ms rồi xoay trong 260 ms theo cung ngắn. Khi Hậu ăn Mã, chờ hai khung sau khi dừng hẳn mới xoay tại tâm đích. Khi chuyển lượt, tư thế tĩnh lấy cùng hướng.
- Quân đang chiếu đều nhìn Vua. Vua bị chiếu ưu tiên nhìn quân vừa đến nếu quân đó đang chiếu, nếu không thì nhìn quân chiếu gần nhất. Đây là lựa chọn trình diễn cho chiếu đôi. Khi chiếu mở, Vua nhìn quân được thông đường. Khi giải chiếu, cả hai bên lại áp dụng hướng theo thế cờ. Quân ở hàng cuối giữ ngoại lệ của ADR-044, trừ khi là chính Vua bị chiếu.
