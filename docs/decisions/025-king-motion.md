# ADR-025 · Vua 4C, kiểm chứng chuyển động

Cập nhật ngày 22/12/2026 theo [ADR-026](026-king-seat.md) cho ngai, các điểm tì khi ngồi và cách điều khiển nếp choàng. Giữ nguyên quyết định về rig, kiếm và phạm vi 4C.

Chủ dự án duyệt [4B](024-king-master.md) và yêu cầu triển khai 4C theo *tài liệu 2.md* §IV, VI, VII. Áp dụng *tài liệu.md* §3–6, 9–11, *tài liệu thêm.md* §10–12, 17, [3A](015-queen-motion.md), [3B](017-queen-posture.md), [3C](019-queen-grip.md), [3D](020-queen-gait.md) và [3F](022-queen-sync.md). Mốc này chưa mở 4D.

## Quyết định

1. Dùng bản sao trong bộ nhớ của Master Rig Vua đã duyệt. Xác minh SHA-256 của BLEND 4B và ba BLEND đạo cụ 4A, kiểm tra khóa hình học trước khi ghép đạo cụ. Chín lớp, 63 xương biến dạng và trọng số giữ nguyên. Không đổi bản đứng, rig đã duyệt, tài sản nguồn hay dữ liệu khóa Hậu.
2. Tách phần thực sự có hai nơi gọi. [phases.py](../../blender/pipeline/animation/phases.py) phục vụ nội suy điều khiển, nhịp rời ghế, bước ra, lùi vào và cách phối các đốt ngón. [stride.py](../../blender/pipeline/animation/stride.py) giải bước, chia trọng lượng và hướng xoay, giải FK hai đoạn từ đích cổ chân. Giữ kích thước và lựa chọn tư thế theo từng nhân vật. Không đọc animation từ QA.
3. [motion.py](../../blender/characters/king/motion.py) dùng dáng M3B, chuyển trọng tâm qua hông và giữ chiều dài chân. Dùng tọa độ đế thực để đặt điểm tì khi lăn giày. Như 3D, ghi đường đi và hướng lên `CTRL_Root`, đi dọc −Y một ô 60 mm và kiểm chứng hai hướng xoay ±90° tại chỗ. Đây là thời lượng bài thử. Không phát xuyên điểm cắt.
4. [drape.py](../../blender/characters/king/drape.py) tạo các kênh nếp vải trong không gian nghỉ. `Fold` theo độ hạ hông, `Gather` thu vạt dài giữa hai tay vịn, `Flex` bù phần gối tiến khi gập sâu hoặc đổi hướng so với trục Y thế giới của phụ trợ 4B. Dùng trường liên tục theo vị trí, cùng skin xuyên suốt, không vá đỉnh. Lưu kênh trọng số theo tư thế như bản bake 3B. Các kênh chỉnh được trong Shape Keys. Đây là biến dạng có điều khiển, chưa mô phỏng vải động.
5. Ngai đứng yên khi Vua đứng lên và ngồi xuống. Khi ngồi, cho phép tay áo ép lên tay vịn, đầu ngón chạm đùi qua lớp vải, tà và đuôi áo dồn ở mép ghế. Bài cầm chuôi độc lập dùng `Socket_Palm_R`. Giữ nguyên phép lắp kiếm trong bao theo M3B. Bắt đầu khi đã đỡ chuôi, siết, nâng nhẹ rồi nới tay. Không thả rơi, rút kiếm hoặc chiến đấu.
6. Như 3D, dùng một action có mốc thời gian và xuất GLB theo SCENE, 30 khung/giây. Bản BLEND giữ điều khiển, bản GLB giữ xương biến dạng, kênh nếp vải và các đạo cụ rắn. Trình xem chọn khoảng, lọc đạo cụ và dừng ở ranh giới. Mỗi đầu ra chỉ phục vụ kiểm chứng cục bộ.

Xem [biên bản 4C](../validation/king-motion.md) và [cách chạy](../../README.md). Chủ dự án đã duyệt 4C sau khi sửa theo ADR-026 và mở 4D ngày 22/12/2026.
