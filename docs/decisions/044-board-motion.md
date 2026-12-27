# ADR-044 · Ô 70 mm, hướng quân và đường đi

Ngày 27/12/2026. Sau [M3.1 r5](043-game.md), chủ dự án yêu cầu tăng bước ô lên 70 mm, hướng theo phe và Vua, trượt, nhường lối khi đi chéo, thử hai đường chữ L trước khi Mã nhảy. Chủ dự án đã duyệt [r6b](../validation/m31-70.md) và yêu cầu áp dụng đồng bộ. [Khóa r6b](../../assets/m31-70.json) là chuẩn hiện hành cho ván hai người. Thay phần kích thước ô của ADR-011, phần xoay theo hướng đi của ANIM-04 và cách trình diễn đi, nhấc quân của r5 trong phạm vi này. Giữ luật và giao diện theo ADR-043, khóa nhân vật, clip gốc, M2 và bản r5.

## Quy tắc

1. Mặt chơi 560 × 560 mm, phẳng tại Y = 0. Giữ tâm, hướng ô, vật liệu và viền ngoài. Nhân đồng đều mặt, viền và khung với 7/6 trong bản GLB dẫn xuất. Điều chỉnh vùng bấm, dấu trên ô, nhãn, giới hạn bóng và khung máy quay theo bàn mới.
2. Hướng dựa trên thế hiện tại. Mọi quân đang chiếu và mọi quân ở hàng phong cấp của phe mình đều hướng vào tâm ô Vua đối phương. Khi chiếu mở, tính cả quân đứng yên vừa được thông đường. Khi chiếu đôi, cả hai quân chiếu đều quay. Quân đứng yên ở hàng cuối cũng đổi hướng nếu Vua đi. Rời hàng cuối và hết chiếu thì trở lại hướng phe. Khi phong cấp dùng quân sau phong cấp ở đích.
3. Mỗi đỉnh đường chéo có hai ô kề. Xét từng ô một cho cả hai phe, ở đầu, giữa và cuối đường. Lấy biên hình chiếu XZ của cả cụm để tính độ dịch riêng. Mở đường trước, giữ khoảng hở suốt lúc trượt, đóng lại sau. Quân bị ăn ẩn theo cách rút gọn của r5. Nhập thành phải đổi thứ tự Vua và Xe nên dùng hai làn song song trên mặt bàn, nhường chỗ ở hàng kế nếu cần.
4. Mã ưu tiên cạnh dài trước, đổi sang cạnh ngắn trước nếu một trong hai ô trung gian có quân. Bỏ qua ô đích khi xét vật cản. Nhảy khi cả hai đường bị chặn. Hướng đi và vật cản chỉ ảnh hưởng cách diễn. [Match](../../web-preview/game/match.ts) vẫn quyết định nước hợp lệ và kết quả, ghi một lần trước khi trình diễn.

## Lựa chọn kỹ thuật đã duyệt

Mã đặt lệch 37° ở r5 sẽ không nhìn thẳng đối thủ. Đuôi và giáo dài hơn 70 mm khi đặt thẳng. Chọn tỷ lệ đồng đều 0,87 cho toàn cụm trong ván để bán kính khi xoay ở tư thế nghỉ nhỏ hơn 35 mm. Giữ kích thước năm loại còn lại. Chưa thay đổi dữ liệu tạo hình hoặc rig.

Mỗi lần chỉ một Mã nhảy. Dùng lại một rig cho hai màu và mọi quân phong cấp. Trộn K01 F0 với đoạn vượt rào của K03 trên bản sao clip, loại kênh tiến của KnightRoot. Lấy mẫu tư thế, dịch chuyển, hướng và khoảng lùi camera theo cùng đồng hồ. Nếu thiếu clip, đường nhảy vẫn dùng mô hình nghỉ. Không thêm thư viện hay mô phỏng vật lý trong ván.

Đối chiếu [Luật FIDE, Điều 3](https://handbook.fide.com/chapter/e012023) về nước đi và chiếu, [chess.js, attackers](https://jhlywa.github.io/chess.js/) về truy vấn bên tấn công, [Three.js Object3D](https://threejs.org/docs/pages/Object3D.html) về biến đổi và [AnimationAction](https://threejs.org/docs/pages/AnimationAction.html) về trộn clip. Tham khảo [nguyên tắc quét hình lồi](https://box2d.org/documentation/md_collision.html) khi xét kích thước quân dọc đường trượt. Hướng mặt, thứ tự hai đường và cách nhường lối thuộc thiết kế trình diễn riêng của dự án.
