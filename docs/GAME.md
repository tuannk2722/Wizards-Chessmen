# Thiết kế game và hệ thống trình diễn

[Ván F đã chốt ở f-r4](validation/scale-runtime.md) sử dụng [bộ tỷ lệ E](../assets/scale.json) và [Vua r11](decisions/055-king-lap.md) ở cả hai phe. [Bộ nạp](../web-preview/game/scaledPieces.ts) đặt tâm từng cụm tại tâm ô và lấy đáy làm gốc cao độ. Đường nhường, nhập thành và khung nhảy dùng đường bao đo lại khi dựng. [ADR-056](decisions/056-scale-runtime.md) quy định khung máy chiến đấu, bóng tĩnh và cách thu mảnh ở mép. M3.3C–D r1 vẫn là ván đối chứng.

Hành vi đích theo [SPEC](SPEC.md) và [các yêu cầu GAME, UX, ANIM, PHYS, FX, CAM, NFR](REQUIREMENTS.md). [M3.2 r6](validation/m32-r6.md#chot) kế thừa [M3.1 r6b](validation/m31-70.md), dùng [chess.js qua mô-đun luật](decisions/043-game.md), giao diện React và bàn Three.js qua React Three Fiber. Quân trượt ở tư thế nghỉ, riêng Mã có động tác nhảy K03 khi bị chặn cả hai lối. Ván nằm trong bộ nhớ. Chưa chốt API công khai hay schema lưu trữ. [Bước 0](validation/step0.md) là đối chứng riêng cho clip.

[M3.3B](decisions/049-pawn-combat-sound.md) đã ghép Tốt ăn Tốt vào ván. Quân bị ăn được xác định theo định danh kể cả khi bắt qua đường. Tiếng trượt chung theo quãng thực đi của cả sáu loại, tiếng đánh của Tốt theo F23, F44 và F49. **Đi tức thì** bỏ cả cảnh lẫn âm. Xem [bản duyệt và giới hạn](validation/m33b.md).

[M3.3C–D](decisions/050-combat-pairs.md) thêm Hậu ăn Tốt và Tốt ăn Hậu cùng ngai. Kiểm cả hai bằng `1.e4 d5 2.exd5 Qxd5 3.c4 a6 4.cxd5`. [Bảng cặp](../web-preview/game/pairs.ts) chọn đòn theo thế trước, kể cả khi ăn và phong cấp. Cảnh thiếu tài sản dùng nước nhanh và báo lý do. Các cặp chưa có đòn riêng giữ trình diễn nước cơ sở.

## Điều khiển hai người M3.1

Sau khi trình diễn xong hoặc bỏ qua, máy quay hướng ngay về phe đến lượt. Trong lúc dừng, người vừa đi vẫn điều khiển máy quay của mình. Với **Đi tức thì**, bàn đổi hướng khi ghi nước. Khi bàn 3D gặp lỗi, thứ tự ô của bàn 2D cũng theo lượt. Hai [góc cá nhân](../web-preview/game/view.ts) tách khỏi luật và chỉ tồn tại trong ván. Không có thao tác lật bàn thủ công.

Theo yêu cầu mới cho CAM-01 ở M3.1, **Góc chơi** lấy lại khung toàn bàn theo vòng chính diện 63°, cận 48°, cận thấp 30° và từ trên 89,99°. Hai góc cận dùng phối cảnh. Bốn góc đều đặt phương ngang về 0° theo phe đang nhìn. Kéo thủ công vẫn giới hạn ±45°. Xem [căn cứ và phép thử](validation/m31.md#r5).

Vùng biểu tượng giữ chiều cao theo kích thước màn hình khi chọn, đổi quân và bỏ chọn. Khi không có quân được chọn, chỉ hiện họa tiết mờ, thông báo chiếu hoặc kết quả tùy trạng thái ván.

Biểu tượng quân đang chọn dùng ký tự cờ vua theo màu phe. Từng thẻ phe ghi các quân bắt được trong lịch sử, xuống dòng khi hết chỗ. Chỉ phe hơn quân hiện điểm chênh tính trên bàn hiện tại, kể cả sau phong cấp. Nhãn **Đến lượt** tách khỏi thông báo chiếu và kết quả. Mỗi hàng lịch sử gồm số nước, Ivory, Crimson. Giữ SAN gốc trong mô-đun luật và hiển thị hình quân thay chữ cái trên giao diện.

## Bàn 70 mm đã chốt ở r6b

Theo [ADR-044](decisions/044-board-motion.md), bàn mới có biên ±280 mm. Tâm a1 ở (−245, 0, 245) mm, h8 ở (245, 0, −245) mm. Vùng ưu tiên chọn tâm ô khi bị che có bán kính 14 mm. R5 và M2 vẫn có ô 60 mm.

- Ivory nhìn −Z, Crimson nhìn +Z. Quân đang chiếu và quân đang ở hàng 8 của Ivory hoặc hàng 1 của Crimson nhìn về Vua bên kia. Tính lại cả quân đứng yên. Khi hết ngoại lệ, quân trở về hướng phe.
- [Bộ lập đường đi](../web-preview/game/motion.ts) lấy một giao dịch hợp lệ. Quân trượt, dừng tại tâm. Trước khi đi chéo, mọi quân nằm sát góc sẽ dịch về góc đối diện trong ô của mình, chờ quân đi qua rồi về. Nhập thành dùng hai làn trượt và dành khoảng trống cho Xe.
- Mã thử lần lượt hai ô rồi một ô, một ô rồi hai ô. Nếu cả hai lối bị chặn, dùng một rig chung cho cú nhảy K03 kết hợp quỹ đạo bàn. Khi chưa phóng lớn thủ công, camera tự lấy thêm khoảng trống nếu cần rồi trả về mức đã chọn. [Kiểm kích thước và chuyển động](validation/m31-70.md).

## M3.2 · Hậu ăn Mã trong ván

[Tốt M3.3A r2](decisions/048-pawn.md) có [trang riêng](../README.md#m33a) cho hai phe, đòn đánh và mẫu vỡ. Bàn 32 quân ở đó là cảnh tĩnh. Ván r6 vẫn dùng Tốt theo khóa M3.1 và chỉ ghép đòn Hậu ăn Mã.

Theo [ADR-047](decisions/047-duel-presentation.md), Mã chọn hướng đã đo gần góc đứng nhất. Quân nhường chéo giữ nguyên hướng khi đủ chỗ. Camera xét hai nhân vật, đường ngai, điểm va, quân chắn và quãng xoay, giữ một cú máy. Game chuẩn bị trước chương trình vẽ mảnh. Nếu đồng hồ âm ngừng gần va, trình diễn có thể chờ tối đa một giây rồi tiếp tục. Tạm dừng, bỏ qua và tắt âm vẫn ưu tiên lệnh người chơi.

Theo [ADR-046](decisions/046-near-and-check.md), Hậu ở ô kề Mã theo hàng, cột hoặc đường chéo đứng dậy tại chỗ. Chỉ có tiếng trượt khi thực sự trượt. Sau khi đến tâm ô đích, các quân chiếu xoay tại chỗ về Vua, Vua bị chiếu xoay nhìn quân chiếu. Khi chiếu đôi, ưu tiên nhìn quân chiếu vừa đi. Khi chiếu mở, Vua nhìn quân vừa được thông đường. Hết chiếu, tính lại hướng theo thế cờ.

Trong [ván r6](../assets/m32.json), mọi nước Hậu ăn Mã hợp lệ kích hoạt [đòn trên bàn 70 mm](decisions/045-game-combat.md) khi bật chuyển động và có dữ liệu. Ghi nước một lần, hiển thị bàn trước nước, thay Mã bằng mảnh tại va chạm rồi trả quyền chọn khi kết thúc. Giữ góc cá nhân khi camera diễn. Nút **Trình diễn** chỉnh tốc độ, máy quay, tắt âm và âm lượng. **Đi tức thì** bỏ cảnh. Khi hệ điều hành yêu cầu giảm chuyển động, mặc định đi tức thì và tắt máy quay điện ảnh.

Trang `m32.html` dùng cùng game và thế `1q4k1/8/8/3pN3/3PP3/8/8/6K1 b - - 0 1`. Sau `b8e5` (Qxe5), Ivory có thể đáp `d4e5` (dxe5). **Chơi lại** trở về thế đầu của trang. Trang `index.html` vẫn khởi đầu với 32 quân.

## Cảnh mẫu M2

Hậu Crimson ăn Mã Ivory. Dùng thế cờ riêng có hai Vua trong logic. [Kiểm luật M3.1](../web-preview/tests/m31.test.mjs) xác nhận nước đi, SAN và FEN bên dưới. Giữ riêng trang đối chứng M2 r3.

| Dữ liệu | Giá trị |
|---|---|
| FEN đầu | `1q4k1/8/8/4N3/8/8/8/6K1 b - - 0 1` |
| Nước | `b8e5`, SAN dự kiến `Qxe5` |
| FEN sau | `6k1/8/8/4q3/8/8/8/6K1 w - - 0 2` |

[Cảnh chuẩn r3 đã duyệt](validation/m2.md) chạy ở 30 khung/giây. Hậu trượt b8 → c7 → d6, tiến thêm 10 mm rồi đánh Mã e5 ở F114,437. Ngai hất mảnh khi quét qua, hạ xuống ở F175. Hậu ngồi và trượt tới e5 ở F236, giữ tới F251. Giữ d6 làm gốc đo đòn. Cảnh gần d6e5 là đối chứng lịch sử.

Phân biệt các phiên bản theo [ADR-005 và 010](decisions/README.md).

- Proxy M1 0.2.1 có clip chiến đấu 4 giây ở 30 fps, Impact tại 70. Mốc này chỉ để so lịch sử.
- Đoạn lab M2 dài 3,2 giây. Trượt khi ngồi 0–0,8 giây, đứng và nắm 0,8–1,5, nhấc lấy đà 1,5–2,1, quét trong 7–9 khung rồi ghìm đến hết. Hai tay nắm mép trên tựa lưng, quét thuận chiều kim đồng hồ nhìn từ trên. Kết thúc đứng giữ ngai. Đặt Impact theo va chạm thực của bản mới.
- DEMO-05 mô tả toàn chuỗi đến đặt ngai, ngồi và ổn định tại e5. Tách đoạn hồi phục nếu dùng kết thúc lab. Nghiệm thu đoạn đứng giữ ngai không đủ xác nhận toàn chuỗi. Bản trình diễn có điều khiển phát, dừng, tiếp tục, bỏ qua, đặt lại, phát lại và tốc độ 0,5×, 1×, 2×.

## M3 · Một nước hợp lệ

1. Hiển thị bàn 8×8 chuẩn, a1 tối, h1 sáng, Hậu d1/d8, 32 quân, Ivory đi trước. Cho chọn quân đúng lượt, hiện đích hợp lệ, hủy chọn, hiện nước cuối, chiếu, lượt, lịch sử SAN và kết quả bằng cả dấu hiệu ngoài màu sắc.
2. Bộ máy luật độc lập với hiển thị. Kiểm phiên ván, phiên bản trạng thái, lượt và tính hợp lệ. Chọn phong cấp Q/R/B/N trước khi ghi. Nước sai hoặc hủy không thay đổi ván. Không ăn Vua.
3. Lưu trạng thái trước, ghi nước và lịch sử **đúng một lần**, giữ trạng thái sau và thông tin giao dịch bất biến. Khóa nhập nước mới. Cảnh bắt đầu từ trạng thái trước. Lập kế hoạch theo định danh quân, hướng, đường đi, quân bị ăn, đạo cụ, điểm chạm và camera.
4. Phát diện mạo đến đúng thời điểm, ẩn quân bị ăn tại Impact. Nhập thành di chuyển cả Vua và Xe. Bắt tốt qua đường loại quân ở ô bị bắt thực. Phong cấp đổi đúng mẫu và phe, kể cả khi ăn. Đối chiếu toàn cảnh với trạng thái sau trước khi mở khóa.
5. Xét chiếu hết, pat, thiếu vật chất, lặp thế ba lần và 50 nước mỗi bên liên tiếp không đi Tốt hay ăn quân. MVP tự kết thúc hòa theo ADR-006. Kiểm ưu tiên chiếu hết. Cho chơi lại có xác nhận khi đang chơi. Không có đồng hồ thi đấu trong MVP.

### Hủy và phục hồi

| Tình huống | Kết quả cần có |
|---|---|
| Bỏ qua, lỗi tài sản, hết thời gian | Vô hiệu lượt phát cũ, dừng action, âm thanh, camera và mô phỏng, dọn mảnh, đưa cảnh về trạng thái đã ghi gần nhất. Không hồi tác nước vì lỗi hình ảnh |
| Tạm dừng, ẩn tab, khung dài | Giữ đồng bộ thời gian. Tạm dừng ngoại tuyến hoặc tiến có kiểm soát. Không phát bù hàng loạt hiệu ứng khi bỏ qua |
| Khởi động lại, tải ván | Đổi định danh phiên trước khi thay dữ liệu. Loại callback, lệnh và kết quả cũ |
| Thiếu clip hoặc không đủ khoảng diễn | Dùng chuyển động rút gọn hay cách hiển thị nhanh xác định trước, ghi lý do. Không nhận đây là mẫu đạt mỹ thuật |
| Lỗi bộ máy luật | Không cho ghi nước chưa xác thực. Báo lỗi và cho phục hồi an toàn |

## Điều phối 3D

- **Không gian.** [Ô hiện hành](../web-preview/game/dimensions.ts) trong ván mới có `s = 0,07 m`. Blender Z lên, trước −Y. glTF Y lên, trước +Z. Không xoay bù hai lần. Ánh xạ chỉ số cột và hàng 0–7 sang tâm ô `((fileIndex−3,5)×s, 0, (3,5−rankIndex)×s)`. Kiểm a1, h8 và hai hướng phe. Quãng đi thẳng hoặc chéo là `s × √(Δfile² + Δrank²)`. Không nhân quãng đường hai lần.
- **Bố trí.** Mỗi quân giữ gốc, bộ xương nếu có, trạng thái phát và đạo cụ độc lập. Chia sẻ hình học, ảnh, clip khi an toàn. Kiểm 1–7 ô, biên, góc, ô chật, hai phe và mục tiêu lớn nhỏ. Mã vượt quân hợp lệ, kiểm cả thể tích quét của người, ngựa và vũ khí. Trước Impact, chọn điểm đứng theo tầm với và vùng va, tránh đặt chồng hai tâm. Không kéo giãn quân để đánh tới.
- **Nối.** Chọn pha và chân trụ tương thích. Căn Root và hướng, kiểm cả vận tốc hai phía. Giữ grip trong hệ của đạo cụ và điểm trụ trong thế giới. Chỉ trộn khi không phá tiếp xúc. Kiểm dừng, đổi lệnh và lặp. Trọng số trộn tự nó không khóa chân.
- **Đồng hồ.** Một thời gian trình diễn cho clip, camera, âm thanh và hiệu ứng. Mô phỏng bước cố định, giới hạn bước bù và đo tải. Dừng, đổi tốc độ và nhấn nhịp va chạm phải đồng bộ. Không dùng bộ hẹn giờ thực để kích Impact.
- **Sự kiện.** Phân biệt phiên, giao dịch, lần phát, clip, marker và vòng lặp nếu được phép. Khi phát thuận xử lý `t_trước < t_marker ≤ t_sau`, mốc 0 xử lý lúc vào. Sắp theo thời gian và ưu tiên, va chạm trước hoàn tất. Lấy biến đổi tại đúng thời điểm sự kiện kể cả khi rớt khung. Impact một lần. Kéo thanh thời gian chỉ lấy mẫu, không tạo vật lý hay âm thanh lặp. Phát lại dùng lần phát mới.
- **Vỡ và âm thanh.** [ADR-042](decisions/042-m2.md) chọn 16 mảnh Voronoi và Rapier cho M2. Kiểm ghép ngược đúng tư thế rồi chuyển sang mảnh tại Impact. Có vật liệu mặt gãy, xung theo hướng đòn, trọng lực và ma sát phù hợp tỉ lệ. Giới hạn số mảnh và thu hồi khi ngủ, hết hạn hoặc reset. Mảnh không làm đổi thế cờ. Đồng bộ bụi và mảnh với tiếng va. M2 chỉ dùng `Queen_Move.wav` và `Queen_Impact.wav`. Mở âm bằng thao tác người dùng, hỗ trợ tắt âm và lỗi âm thanh.
- **Camera.** Góc chơi, từ trên, xoay, thu phóng, đặt lại và bật tắt điện ảnh. Lấy khung theo cả hai quân. Nếu che điểm chạm hoặc cắt gần, đổi góc cao. Giữ quyền bỏ qua, giảm chuyển động, chỉnh camera và tạm dừng ngoại tuyến trong lúc khóa nước đi. Kết thúc trả đúng góc.

## Sau MVP

Khi được mở, đối thủ máy chạy trong Worker, kiểm lại nước đề xuất theo phiên và trạng thái mới nhất. Lưu ván theo phiên bản, FEN đầu, lịch sử nước và cài đặt để phục hồi lặp thế. Không lưu tư thế vật lý làm nguồn luật. Kiểm bản lưu hỏng, phiên bản lạ và phản hồi đến muộn. Chọn công nghệ, giấy phép và hợp đồng dữ liệu trước khi triển khai. Chơi mạng cần thiết kế riêng về máy chủ giữ luật, kết nối lại và đồng bộ đồng hồ.

## Camera chiến đấu từ 6E

Áp dụng [ADR-038 · Ba mức trình diễn và ba tầng xử lý che khuất](decisions/038-combat-camera.md). Kiểm đường tiếp cận và cung đánh riêng với tầm nhìn. Chỉ làm mờ hoặc ẩn quân phụ vướng động tác, giữ nước diễn và phục hồi cả bóng khi xong hoặc hủy. Quy tắc trình diễn này chỉ áp dụng sau khi xác nhận nước hợp lệ.
