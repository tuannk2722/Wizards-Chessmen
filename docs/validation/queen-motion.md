# Hậu · Kiểm tra vận động 3A

Ngày 20/12/2026, chủ dự án yêu cầu thay toàn bộ bài vận động 3A bằng mẫu Hậu mới sau khi sửa ngón tay, tay áo và tà váy. Bản đã duyệt tại `413e515` thuộc mẫu cũ. Chủ dự án đã chốt hình thể hiện tại theo [ADR-015](../decisions/015-queen-motion.md) và mở [3B](queen-posture.md) trên cùng hình thể. Giữ nguyên rig T và nguồn 04. Chưa đưa vào game-ready.

## Xem lại

Mở `validation/latest/queen-motion/index.html` trong Chrome. Bảy bài dùng `motion.glb`. Bài ngắn dùng `standing.glb`. Hai tệp Blender tương ứng là `motion.blend` và `standing.blend`. [README](../../README.md) ghi lệnh dựng và kiểm tra.

| Địa chỉ thêm vào cuối index.html | Nội dung |
|---|---|
| `#motion` | Phát lần lượt cả bảy bài. Chọn một bài để lặp riêng. |
| `#hand`, `#grip` | Theo bàn tay trái từ tư thế nghỉ hoặc dừng tại khung 403. Kéo đến 431 để so với lúc mở ngón. |
| `#drape` | Hai mép tà, góc chếch từ dưới lên. |
| `#body`, `#bottom`, `#below`, `#cuff` | Cơ thể, đáy, dưới gấu váy và lòng tay áo. |
| `#standing`, `#arms`, `#bend` | Dáng nghỉ, phát bài ngắn hoặc dừng ở 107 tại góc 45°. |

## Đối chiếu hình dáng

Dùng bảy ảnh trong `Queen_8_views.zip`. Theo lựa chọn của chủ dự án, Front quyết định dáng buông và khe giữa vương miện. Left, Right, hai góc 45°, Back và Top cho biết độ sâu và chỗ các lớp che nhau. Top đặt răng giữa ở chỗ Front có khe, hai hình nghiêng cũng không trùng ở cằm và gấu. Không có một hình chiếu duy nhất thỏa cả bảy ảnh. Hai ảnh bàn tay người dùng gửi bổ sung thông tin về mu tay và lòng tay. Hướng cổ tay và độ buông ngón theo Front.

Đã so ảnh Cycles trước và sau ở cùng tư thế nghỉ, cùng góc trước, nghiêng bàn tay và cận váy. Ảnh trung gian đặt ngoài dự án. Có thể xem lại toàn thân qua `frame-0-0.png`, `frame-0-45.png` và `standing.png`.

- **Bàn tay** — Ở bản trước, các ngón như những đoạn thẳng mảnh khi nhìn nghiêng. Đã dựng liền từ cổ tay qua gò ngón cái và kẽ ngón, phân độ dài và độ cong theo từng ngón. Nhìn từ phía mu thấy khớp, móng và đầu ngón tròn hơn. Nhìn nghiêng thấy đệm đầu ngón và khoảng mở giữa cái với trỏ. Khi buông, các ngón khép dần về phía út. Khi co, mỗi ngón xoay qua ba khớp.
- **Tay áo** — Ở khung 0 nhìn trước, nếp ngang cũ ở khuỷu chuyển thành nếp xiên, nhánh ngắn phía trong và nếp dài mờ dần xuống cẳng tay. Từ bên hông thấy đường lượn về viền ống, cổ tay nằm trong lòng ống. Lớp lót cùng chuyển động với lớp ngoài. Khăn phủ lên đầu tay, ép ở nách khi hạ rồi nhả khi nâng. Đã sửa chỗ đầu tay lộ qua khăn khi nâng vai trong lượt thử.
- **Tà váy** — So cận trước và chéo, mép nhọn cũ đã có bề dày và mặt dưới cuộn ngược, tà ngắn nằm cao hơn về bên trái của Hậu. Lớp trở vào thân váy tạo bóng dưới viền. Khi nhấc gối, mặt váy và hai tà đi cùng nhau. Đã chỉnh khoảng đưa chân và độ nhường của vải sau khi thấy đầu gối xuyên qua váy ở lượt thử.
- **Giới hạn hình ảnh** — Ở góc trước, lòng nếp khuỷu mềm và nông hơn vùng tối trong Front. Nếp lật dưới tà ngắn chạy xiên hơn ảnh. Hình chạm ở má, đầu ngón và mép khăn còn giản lược. Chưa có cơ sở kết luận trùng 100% với ảnh. Các tư thế ngoài dáng nghỉ được dựng theo lịch 3A, không có ảnh động gốc để đối chiếu từng khung.

## Quan sát chuyển động

| Bài và khung bắt đầu | Góc và khung đã xem trong Blender | Nhận xét |
|---|---|---|
| Đầu và cổ · 0 | Trước 18, 106 | Mặt, cằm và vương miện cùng hướng khi quay và nghiêng. Khăn chuyển tiếp về vai. |
| Vai và cánh tay · 150 | Trước và sau 266 | Mép khăn nhấc theo vai, nách mở, tay áo không cắt qua mặt ngoài của khăn ở góc đã xem. |
| Khuỷu, cổ tay và ngón · 319 | Chéo 75° tại 403 và 431 | Ngón cái đối về phía trỏ, các ngón cuộn thành dáng cầm tròn rồi duỗi, cổ tay xoay trong ống. Đây là kiểu cầm hờ, không siết nắm đấm. |
| Cúi, nghiêng và xoay · 459 | Nghiêng 90° tại 483, trước 524 | Ngực và khăn đi theo thân, gấu giữ trên sàn. |
| Hạ trọng tâm · 619 | Nghiêng −90° tại 643 | Gối gập, vạt trước nhường ra ngoài. |
| Chân trái · 677 | Nghiêng 90° tại 711, chéo 45° tại 730 | Gót nâng trước khi rời sàn, váy đổi đường bao theo đầu gối. |
| Chân phải · 792 | Nghiêng −90° tại 845 | Đổi chân trụ, vạt trước che đầu gối khi nhấc chân bên kia. |

Trong `standing.blend`, xem cận trước và chéo 45° tại 0, trước và sau tại 34, chéo sau 135° tại 56, trước tại 72, −45° tại 94, 32° và 85° tại 107, −90° tại 125 và trước tại 150. Ống tay theo cẳng tay khi gập, giữ được độ sâu quanh cổ tay. Ở khung 72 và 150 tay lại buông, nách khép sát thân. Xem dưới đáy và chéo từ dưới lên thấy hai đế giày tách rời, bắp chân và mặt trong gấu. Tắt trang phục và xem trước, bên, chéo, sau thấy vai liền tới từng ngón và thân liền xuống hai chân.

Trong Chrome, xem trang xuất ở tư thế đứng từ trước, hai bên, hai góc 45°, sau, trên và dưới. So thêm `clothed.png` với `unclothed.png` ở các khung 0, 165, 219, 241, 256, 278, 322, 360, 389, 413, 475, 506, 546, 574, 634, 690, 711, 720, 730 và 748. Xem trực tiếp các lối mở cận bàn tay, lòng ống, góc dưới gấu, tà váy và cơ thể. Lòng ống và mặt dưới tà sáng hơn trong Cycles, nhất là khi nhìn thẳng vào miệng ống.

Đã quan sát cả lúc vào và ra khỏi tư thế ở 1× và 0,25× trong Chrome.

- Bài tay ngắn, trước và nghiêng 90°, tại 18, 32, 52, 68, 90, 105, 123 và 142. Không thấy cổ tay lọt qua thành ống trong các góc này.
- Bài 3A, cận bàn tay tại 380, 390, 402, 411, 421, 431 và 440. Các đầu ngón thu vào rồi tách khi mở. Khung 403 cho thấy ngón cái sát trỏ. Góc chéo 45° tại 235, 249, 266, 280, 295 và 314 cho thấy vai đưa khăn lên rồi ngả xuống theo tay.
- Chân trái ở −45° tại 702, 713, 723, 741, 759, 780. Chân phải ở 90° tại 820, 837, 849, 860, 879, 902. Vạt trước nhường theo gối rồi trở lại khi đặt chân xuống. Xem thêm `frame-711-90.png`, `frame-730-45.png`, `frame-845--90.png` khi ẩn váy để đối chiếu điểm tựa của chân.

## Kiểm tra kỹ thuật và tiếp xúc

- Blender 5.3.0 mở lại cảnh 3A, kiểm tra đế chân trụ, cao độ gấu và giới hạn lưới ở 908 khung, đối chiếu dáng nghỉ tại các mốc chuyển bài và cuối bài. Kiểm tra giao tam giác bằng BVH tại 91 khung gồm tư thế chính và giữa các chuyển tiếp trong `motion.json → contactFrames`. Với đoạn đầu và tay, kiểm tra phần trang phục có thể chạm vùng vận động. Với đoạn thân và chân, kiểm tra toàn lưới. Không suy rộng kết quả BVH sang từng khung còn lại.
- Các vùng tì có chủ đích gồm chân vương miện và khăn ôm đầu, cổ áo sát thân, đầu tay và lớp trong khăn ở vai, nách khi hạ tay, mặt khuất của hai tà ở thân váy. Giữ chồng lớp để tránh hở đường ráp. Danh sách cặp ở tư thế nghỉ có trong `export.json → standingContacts`. Các kiểm tra phân biệt tự giao, cặp ngoài phạm vi và tiếp xúc ở vùng ráp. Vải biến dạng theo xương, không mô phỏng động lực học.
- Nhập lại GLB toàn thân và so giới hạn từng lưới trong 908 khung. Bài tay ngắn có 151 khung, kiểm tra toàn bộ tam giác ở dáng gốc và lấy mẫu các góc tam giác sau biến dạng cùng tiếp xúc ở 18 mốc `armSamples`. Các khung 0, 72, 150 trở về dáng nghỉ. Hai GLB đều ở 30 khung/giây, dùng chung tám lưới với 697.896 tam giác. Đối chiếu dữ liệu chỉ số, vị trí, pháp tuyến, xương và trọng số từng lưới giữa hai tệp. Kiểm tra riêng chuyển động của 30 khớp ngón giữa 403 và 431.
- Mã băm SHA-256 rút gọn của `motion.blend` là `a70f7cc35daf`, `motion.glb` là `a76026c9f6dc`, `standing.blend` là `02823b86c17c` và `standing.glb` là `8f474ed4d2a2`. Xem đầy đủ trong `export.json`. Blender cảnh báo về quan hệ cha của lưới khi tách lưới khỏi xương trên bản sao xuất. Đã kiểm tra liên kết trước khi tách, nhập lại và đối chiếu sau khi xuất.
- Kiểm thử Python (5), npm (2) và `motion:smoke` đạt. Chrome 159.0.8154.108 ghi kết quả trong `browser.json`. Trình kiểm tra glTF không báo lỗi hoặc cảnh báo trên cả hai GLB. Đã sửa kiểm thử chuyển từ trang đo sang bài ngắn để tránh hai lệnh tải lại cùng lúc. Kiểm tra cả màn hình hẹp và trường hợp GLB hỏng. Chưa có rà soát mỹ thuật độc lập.
