# Hậu · Kiểm tra đường ráp áo và nền Master Rig

Chủ dự án đã duyệt Master Rig trên nền T đã sửa, khớp cổ, dáng ngồi cùng ngai và phần tay áo ở dáng này. Dùng kết quả đã duyệt làm mốc đối chiếu khi kiểm tra chuyển động. Phạm vi duyệt chưa bao gồm chuyển động liên tục hoặc phát hành trong game.

Codex thực hiện và tự rà soát theo [ADR-013](../decisions/013-queen-master.md) và [ADR-014](../decisions/014-queen-support.md). Chưa có đánh giá kỹ thuật độc lập cho lần này. Dùng công cụ cục bộ, không dùng credit dịch vụ.

## Xem sản phẩm

- Mở `assets/characters/queen/seated.blend` để thử tư thế có ngai theo [ADR-014](../decisions/014-queen-support.md). Bản này dùng cùng rig với `rig.blend`. Dùng nút Show Overlays ở góc phải của khung nhìn để ẩn hoặc hiện các vòng điều khiển.
- Mở `validation/latest/queen-rig/seated.html` trong Chrome, chọn **Trên đùi** hoặc **Tay vịn**, cuộn để phóng to và kéo xoay. Bỏ chọn **Tay áo** để nhìn cổ tay. Bản tĩnh được xuất từ cảnh ngồi đã mở lại. Xem ảnh Blender `throne-0.png`, `contact-0.png`, `contact-75.png`, `contact--75.png` và `contact-135.png` trong cùng thư mục.
- Mở `validation/latest/queen-bind/index.html` trong Chrome. Chọn **Đứng hạ tay**, bấm **Cận vai** rồi kéo từ dang ngang xuống. Ở góc chéo quan sát chỗ gặp nhau giữa viền vai và đường ráp ống tay. Chọn **Ngồi thử** để xem lại dưới góc khuỷu khác. A chỉ là mẫu so sánh.
- Xem ảnh Cycles kết xuất trực tiếp từ Master Rig trong `validation/latest/queen-rig`. Ảnh `stand-0.png`, `stand-40.png` và `stand-180.png` cho thấy đường ráp từ trước, góc chéo và sau. Ảnh `seat-0.png` và các góc bên cho thấy nếp váy. Xem thêm `reach-25.png`, `grip-25.png` và `closed-110.png`.
- [Hướng dẫn dựng lại](../../README.md) ghi đầy đủ các lệnh. Việc chạy lại thay thế đầu ra tại chỗ. Các GLB trên trang so sánh mô phỏng hai cách gắn với bộ xương thử. Trang này chưa điều khiển trực tiếp Master Rig.

## Nhận xét khi xem gần

Ở bản trước, thân áo bị kéo lên ở hai bên ngay trên váy, để lộ khoảng trống hình tam giác. Mặt trong tay áo nổi thành mũi nhọn. Khi nhìn chéo, đường ráp vòng quanh bắp tay tách thành hai mép. Sau khi sửa, đường ngang trước ngực giữ được vị trí khi tay hạ, nách chuyển thành đường cong và hai mép bắp tay theo nhau. Nhìn gần vẫn thấy đường ráp mảnh theo thiết kế tách lớp.

Khi đứng, miệng tay áo xòe ra ngoài. Bài thử `seat` trước đây vẫn kiểm tra gập khớp khi không có ngai. Trong cảnh `seated`, tay phải của Hậu đặt lên váy, ngón cái tách nhẹ, các đầu ngón còn lại xuôi theo đùi. Tay trái tựa ở gốc bàn tay, các ngón cong và buông qua mép trước tay vịn. Viền dưới ống tay bị ép ở mặt đỡ, viền trên hạ sát cổ tay. Hai bên miệng áo còn khoảng trống do vải thừa rủ ra ngoài. Giữ nếp chạm của mẫu gốc.

Trong ảnh nghiêng ban đầu, đầu ngón chạm nhưng lòng bàn tay phải còn cao. Đã hạ cổ tay, chỉnh độ cong từng ngón và làm phẳng phần áo tì trên tay vịn. Mép váy nhô ở một bên eo được chỉnh theo độ dịch chuyển của phía đối diện. Đối chiếu trước, hai bên và sau trên bản đã mở lại. Không phát hiện giao mặt giữa cơ thể, trang phục và ngai trong dáng đã lưu.

Khi thử lại lỗi kéo cằm, mặt và vương miện nay nghiêng cùng nhau, khăn trùm chuyển tiếp xuống ngực. Kiểm tra `CTRL_Neck` và `CTRL_Head` riêng trên nền T bằng ảnh `neck-0.png`, `head-0.png` và trong cảnh ngồi qua `tilt-0.png`, `turn--25.png`. Kiểm tra tọa độ cằm và miệng theo phép biến đổi của Head để phát hiện hồi quy, kể cả khi không có giao mặt.

## Dùng trong Blender

Mở `assets/characters/queen/rig.blend`. Chọn `ARM_Queen` và vào Pose Mode. Các vòng điều khiển có tiền tố `CTRL_`. Có thể bật từng nhóm trong **Armature Data → Bone Collections**.

| Nhóm | Thao tác |
|---|---|
| Body | Dịch Root và Pelvis, xoay Spine, Chest, Neck, Head và hai Shoulder. |
| FK | Xoay UpperArm theo Y cục bộ để hạ tay, trái dương và phải âm. Xoay Forearm theo Z cục bộ để gập khuỷu. Hand điều khiển cổ tay. ForearmTwist và ThighTwist cho phép chỉnh xoắn. |
| IK | Trên CTRL_IK_Hand_L hoặc CTRL_IK_Foot_L, chỉnh thuộc tính IK từ 0 sang 1, rồi di chuyển mục tiêu và Pole. Bên phải dùng hậu tố R. Heel và Ball là hai điểm xoay bàn chân trong IK. Toe điều khiển phần mũi. Khi đổi IK/FK giữa một dáng đang diễn, cần khớp vị trí trước khi chuyển. |
| Fingers | Mỗi ngón có điều khiển riêng cho từng đốt. Trong Bone Properties của CTRL_Hand_L và CTRL_Hand_R có Grip, Spread, Oppose và độ cong từng ngón. |
| Cloth | Chỉnh Mantle, Cuff, Flare, SkirtUpper, SkirtKnee, SkirtHem và SkirtBack sau các hiệu chỉnh tự động. Trên CTRL_Cuff_L và CTRL_Cuff_R, Pressure điều khiển độ ép độc lập từng ống tay. |
| Mechanism, Deform | Xem cơ cấu phụ và xương biến dạng. Hai nhóm này ẩn mặc định. |

Khi nhấc tay, giảm Pressure tương ứng trong Bone Properties → Custom Properties. Trên CTRL_Pelvis, SeatFoldBody và SeatFoldSkirt điều khiển hiệu chỉnh hông, chân và váy. Giữ cả hai ở mức đầy đủ cho dáng tựa và đưa về 0 khi trở về nền T. Xóa biến đổi xương bằng phím tắt không đặt lại các thuộc tính tùy chỉnh. Cần căn lại khi thay đổi vị trí nhân vật hoặc ngai. Chưa có mô phỏng vải tự động.

## Kiểm chứng và giới hạn

Blender 5.3.0, Chrome 159 và Three.js 0.187.0. Dựng lại từ nguồn, mở lại tệp với autoexec tắt, thử các điều khiển trực tiếp và kiểm tra ảnh. Đã chỉnh trục pole, điểm đích IK chân, độ chuyển trọng số ở kẽ ngón và độ nhạy của driver đối với dịch chuyển nhỏ. Các trường hợp đã sửa được kiểm tra lại trên tệp mở lại. Không phát hiện giao mặt trong các mẫu kiểm tra đã chạy. Các phép đo trong JSON dành cho chẩn đoán kỹ thuật.

- `validation/latest/queen-rig.json` ghi mã băm đầu vào, hai tệp Blender, ca thử FK, IK từng bên, đầu, cổ, xoay thân, khép tay và kiểm tra vùng tựa ở lòng bàn tay, ngón tay phải và ống tay.
- `validation/latest/queen-rig/seated.json` ghi mã băm GLB, kích thước và sai lệch sau khi nhập lại. `browser.json` cùng thư mục ghi kết quả Khronos và Chrome. Ảnh `chrome-*.png` phục vụ đối chiếu với Cycles. Bản xuất này phục vụ kiểm tra dáng tĩnh, chưa có xương và chuyển động.
- `validation/latest/queen-bind/measurements.json`, `validator.json`, `browser.json` ghi cấu hình, băm GLB, kết quả kiểm tra hình học và bản xuất. Ảnh Chrome có tên bắt đầu bằng `shoulder-`, `lower-` và `seat-`.
- Việc kiểm tra là lấy mẫu rời rạc. Chưa bảo đảm mọi góc và mọi tổ hợp IK/FK, không tự khớp tư thế khi chuyển chế độ. Kiểm tra nắm tay chưa có vật cầm. Chưa có diễn xuất liên tục, bài cầm và nâng ngai, kiểm tra dáng đi, retarget lên Vua, xuất GLB sản xuất từ rig hoặc đưa vào game-ready.
