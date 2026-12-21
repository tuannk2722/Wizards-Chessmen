# Vua 4C · Kiểm chứng chuyển động

Ngày 21/12/2026 · Nhánh `feat/king-4c` từ `749005b`. **Chủ dự án duyệt bản sửa 4C tại `44a8405` ngày 22/12/2026 và mở 4D.** Đã dọn hai bản GLB dựng lại trùng SHA-256 trong `fit-seat/clean` và `fit-seat/fresh`, giữ bản đối chiếu, ảnh và nhật ký. Chủ dự án đã duyệt [4B](king-master.md) và yêu cầu làm tiếp theo *tài liệu 2.md* §IV. Codex thực hiện, kiểm thử và tự rà soát. Chưa có đánh giá độc lập. Công cụ, mẫu M3B và rig đều ở máy cục bộ. Không mua dữ liệu hoặc dùng dịch vụ tính phí.

Xem [ADR-025](../decisions/025-king-motion.md), [đặc tả](../SPEC.md) và [lệnh chạy](../../README.md). Tất cả tệp bàn giao trong `validation/latest/king-4c/` là đầu ra kiểm tra cục bộ. Git lưu mã, kiểm thử và biên bản.

## Từng bài ở 30 khung/giây

Mở `index.html` bằng Chrome hoặc `motion.blend` trong Blender. Action `AN_King_Motion` có 1.056 khung từ 0 đến 1055. Chọn đúng khoảng, không phát qua ranh giới giữa hai bài độc lập.

| Bài | Khung | Dùng lại và điều chỉnh |
|---|---:|---|
| Idle | 0–90 | Nghỉ M3B, nhịp thở nhẹ qua ngực và vai, đầu và cuối trùng |
| Shoulders | 91–151 | Lịch 3A, hai vai nâng và hạ, đỉnh ở 107 và 133 |
| Elbows | 152–224 | Hai khuỷu gập tới 67°, đưa bắp tay vào trong và duỗi về nghỉ |
| Wrists | 225–321 | Giữ khuỷu gập, đổi hướng ở 259 và 285 |
| Hands | 322–436 | Thế mở và nắm từ 3C, kiểm tra ở 342, 377 và 413 |
| Posture | 437–633 | Nhịp 3B. Hông hạ 26,5 mm khi ngồi, hai lòng tay tì tay vịn. Bước ra 13 mm mỗi bên, đứng ở 529 rồi lùi và tựa lại |
| Walk | 634–754 | Bảy pha nhấc chân của 3D, tăng và giảm tốc trên một ô |
| TurnLeft | 755–844 | Bốn bước, hai lần đổi hướng 45° cho mỗi chân |
| TurnRight | 845–934 | Đổi bên dẫn, không dịch gốc |
| Handle | 935–1055 | Đỡ, siết và nới chuôi bằng tay phải. Ngón cái đối diện các ngón khác. Giữ nguyên bao và chắn tay |

Dùng lại cách nội suy, các kênh đốt ngón, nhịp chuyển trọng tâm, hướng nhìn sớm, bước, xoay và giải hai đoạn. Tính lại chiều dài chi, đường đế, độ nhún, độ gập tay và độ mở vải. Thế nắm chuôi có góc từng đốt riêng theo đường kính chuôi và khoảng hở đến chắn tay. Không sao chép action của Hậu hoặc dùng cảnh QA làm nguồn.

## Bản hiện hành · 22/12/2026

Chủ dự án yêu cầu sửa 4C theo ba ảnh, thay cả ngai đang dùng của Vua. Codex dựng và tự kiểm tra theo [ADR-026](../decisions/026-king-seat.md), không phát sinh chi phí dịch vụ. Tại thời điểm tự kiểm tra chưa có đánh giá độc lập hay duyệt mỹ thuật. Mở `artifacts/king-4c/fit-seat/compare.html` trong Chrome để đối chiếu chín cặp ảnh và mở hai bài. Đã thử cả 18 ảnh và hai đường dẫn chuyển động.

| Mốc đo trong Blender | Trước | Hiện tại |
|---|---:|---:|
| Mặt ngồi | 28,31 mm | 26,40 mm |
| Tay vịn trái và phải | 42,37 mm | 37,80 mm |
| Tâm hông khi ngồi | 34,40 mm | 32,50 mm |
| Tâm gối phải khi ngồi | 31,32 mm | 31,28 mm |
| Kích thước ngai kể cả chạm nổi | 42,62 × 33,34 × 68,50 mm | 42,20 × 30,11 × 68,00 mm |

**Ngai.** Ảnh 3 cho thấy tay vịn nằm ngang, lưng phẳng, bệ có nẹp trên và rãnh dọc. Giữ chiều cao lưng gần mẫu cũ để đỡ tới vai. Tỷ lệ ưu tiên đế chân chạm sàn và hai cẳng tay được đỡ. Dựng riêng bằng nhánh `king_throne` của quy trình 4A trong README, giữ nguyên các tệp đã duyệt khác. Mở lại `assets/props/king_throne/model.blend`, xác minh năm điểm gắn, 65.432 tam giác, không biên hở, cạnh nhiều mặt, đỉnh rời hoặc giao giữa tam giác không chung đỉnh. Nhập lại GLB có sai số góc 0 mm. Dựng từ đầu lần hai trong `fit-seat/fresh/` cho cùng SHA-256 GLB `b896cf623eefbda36d3be204a635695f58e0ee2e90bf0c72199a838aa41d5581`. Chỉ thay mã đầu vào BLEND ngai ở 4C sau khi dựng lại theo yêu cầu. Mã mới `b4b43239f238bb4dcefc9039d868e358b10ee8e132d2987fa66c2a337b1d35bd`. Tính lại ba phép ghép ngai trong báo cáo 4B từ rig đã duyệt. Chạy lại hai trang 4A, 4B và kiểm tra Chrome bằng tên lượt `seat4`.

**Tư thế.** Ở 437 và 633, `contacts.json` đo khoảng cách nhỏ nhất đến ngai của vải sau lưng 0,00036 mm, vạt trên mặt ghế 0,00006 mm, tay trái 0,00053 mm và tay phải 0,00105 mm, làm tròn. Phép thử bổ sung kiểm tra vùng giao cơ thể với mép trước hai tay vịn. Cho phép ép lòng bàn tay quanh mép bo, vải tay áo dưới cẳng tay, vải lưng và vạt choàng lót dưới hông. Các vùng lấy mẫu đã tách khỏi ngai tại 480, 529 và 592. Ảnh nghiêng còn khoảng trống nhỏ theo độ cong thắt lưng dưới điểm tựa. Không ép toàn lưng thành một mặt phẳng.

**Đối chiếu ảnh.** Dùng cùng môi trường như ngày 21/12, lệnh trong README với `seat-review` (192 ảnh Blender) và `seat-web` (200 ảnh Chrome). Thư mục bổ sung dưới `artifacts/king-4c/fit-seat/` gồm `initial/`, các thử nghiệm `p1/` đến `p4/`, `saved/` (79 ảnh BLEND đã mở lại), `detail/` (114 ảnh Chrome phân màu). Đối chiếu trước, chéo, hai bên và sau tại 437, 480 và 1000. So ngai riêng trước và sau ở 0°, 33°, 90° và 180° trong Blender, cùng các góc cách 45° ở trình xem 4A. Sửa vệt tam giác trên nền phẳng quanh phù điêu. Khi phóng sát vẫn có bậc nhỏ ở nét chạm.

- Ảnh 2 và `initial/437-high.png` có tay lơ lửng và mảng tay áo xuyên vai. Lượt đầu còn đưa cổ tay quá xa. So `saved/437-high.png`, `437-hands.png` và hai bên ở 449, 457, 463, 470, 480, 592, 608, 622, 633. Hai tay ôm mép trước, rời tay vịn khi nghiêng, trở về khi tựa lại. Không còn thấy mảng xanh trên vai ở các góc đã so. Nếp ngang trên đùi còn khá thẳng lúc rời ngai.
- Ảnh 1 và `initial/935-close.png` có nếp quặp về trước dưới khuỷu. Các thử nghiệm làm trơn trực tiếp gây gãy nếp. Bản cuối kéo viền theo cánh tay và thả dọc xuống. So `saved/*-close.png`, `*-back.png` và `detail/*-270.png` tại 935, 970, 1000, 1020, 1055. Đường rủ thẳng hơn, còn đầu viền chạm nổi hơi cong khi nhìn chéo sau. Giữ nguyên tư thế nắm chuôi.
- Ẩn lần lượt choàng, hai ống tay, đai, tà, áo thân ở 437 và 1000. Xem từ vai qua cổ tay đến các ngón, thân qua hông đến giày. Khi mặc lại thấy mép ống và khoảng trong cổ tay, hai đế dưới gấu. Xem thêm đáy và ống tay ở 0, 183, 377, 437, 463, 480, 496, 633 theo bộ ảnh. Chưa kiểm hết mọi mặt vải nằm khuất khi bị ép.
- Phát cả hai chiều ở 1× và 0,25× trong Blender và Chrome. Xem `live/run.log` và `play.log`. Blender đồng bộ theo thời gian có bỏ khung, ảnh chụp lệch tối đa 22 khung khi máy tải cao. Dùng thêm kết xuất đúng khung cho các mốc tiếp xúc.

**Kiểm thử.** Dựng hai lần, một lần trong `fit-seat/clean/` không có đầu ra cũ. Hai GLB 83.254.384 byte cùng SHA-256 `0ad2ee62eba6b7beea9da8b872e35e68d188de73a027aa33cc4d20b82270ea79`. BLEND bàn giao `16319d5d82d4c3354632baac1084cf3fbd3b86cda1b1debce7f1a48167381567`. Sai số khung bao sau nhập lại ở 84 khung dưới 0,0001 mm, Chrome ở 33 khung dưới 0,000235 mm. Không phát hiện giao chân dưới với tà trong 263 mẫu. Giữ tiếp xúc năm ngón khi siết. Validator 0 lỗi, 0 cảnh báo, một ghi chú UV ngai chưa dùng. Chrome phục hồi sau thử dữ liệu hỏng. Ruff, 14 bài unittest và kiểm tra đồng bộ Hậu `rig_queen.py -- --check-sync` đạt. Chưa đo điện thoại thật hoặc mở 4D.

## Lượt đầu ngày 21/12/2026 · Lưu đối chứng

Các mã tệp, mô tả điểm tì và lỗi dưới đây thuộc bản trước khi thay ngai.

Windows, Blender 5.3.0 `02f0899d78e3`, Python 3.14.2, Node 24.22.3, Three.js 0.187.0, Vite 7.3.8, Chrome 159.0.8154.108. Dùng lệnh 4C trong README với tên lượt `final` và `final-web`. Nhật ký, ảnh, các lần thử và bản dựng riêng nằm dưới `artifacts/king-4c/`.

- Kiểm mã rig 4B và ba đạo cụ trước khi ghép, xác nhận hình thể 4A. Hai lượt độc lập, gồm một lượt ở `clean-final/` chỉ có mã Blender, chỉ mục nguồn, rig và các đạo cụ chuẩn. Hai GLB cùng SHA-256 `6a38c3826d949cab4fe56a84060072b575b6528c432e03571e1ee649cab5a207`, 76.768.600 byte. SHA-256 của BLEND bàn giao là `e92db7c71099e0661665efa557b7e6b1b998905476a11507db06f096ea442942`. Xem `motion.json` cho khóa đầu vào và từng mẫu.
- Mở lại BLEND, so mục tiêu hai cổ chân tại các mốc trong bài chân, sai số lớn nhất 0,000016 mm khi làm tròn lên. Nhập lại GLB và so 84 khung, khung bao chín lớp lệch tối đa 0,000103 mm. Kiểm tra cả ma trận đạo cụ trong khoảng hiện. Blender cảnh báo tìm armature theo tên khi tách cha lưới trên bản sao xuất như 4B. Có một skin, 63 xương biến dạng, không xuất điều khiển. `validator.json` ghi 0 lỗi, 0 cảnh báo, một thông tin UV của ngai chưa dùng.
- Kiểm tra `contacts.json`. Đo đế cả 498 khung có đích chân. Điểm thấp nhất từ −0,000054 đến 0,001597 mm. Dịch chuyển lớn nhất giữa hai khung liên tiếp có cùng đích và hướng trụ dưới 0,000027 mm. BVH kiểm tra vùng chân dưới Z 55 mm của dáng gốc với tà ở 263 khung, gồm tất cả các khung xoay. Không còn giao trong mẫu này. Khi siết ở 970, 1000, 1020, mỗi ngón có ít nhất một điểm gần mặt kiếm trong 0,009 mm. Đo khoảng cách gần nhất không chứng minh toàn bộ ngón không lún.
- Chrome đối chiếu 33 khung bằng lưới có skin. Sai lệch khung bao tối đa 0,000235 mm. Quãng đi đo được 59,99977 mm và hai lần xoay ±89,99967°. Không có lỗi trang khi thử, không yêu cầu HTTP. Thử đổi bài, đặt lại, đổi góc, tắt trang phục, ẩn đạo cụ, phát ngược, tự dừng và tải lại sau giả lập dữ liệu hỏng. Kiểm tra 1060 × 810, 390 × 844 và các đoạn ngắn ở 884 × 680. Chưa đo trên điện thoại thật.
- Chạy Ruff và 14/14 bài `unittest`. Đối chiếu với mã tại `749005b` cho toàn bộ mẫu 3A, lịch 3B, các thế tay 3C và 8.428 lần đặt kênh đi, xoay 3D, đều trùng. Xem `compare.log`. Đã chạy `rig_queen.py -- --check-sync`, `--check-studies`, `npm.cmd --prefix web-preview run queen:check` cùng hai lượt web 4A, 4B `motion-regression`. Không thay khóa Hậu.

## Kiểm tra trực quan và xử lý lỗi

Xem lại mẫu ngồi M3B ở `artifacts/king-4a-01/views/seat-full-{0,90,135}.png` và dáng đứng đã chốt. Mẫu ngồi thể hiện tay áo tì tay vịn, choàng ép vào lưng và mặt ghế, kiếm có bao hướng lên. Tách bài cầm chuôi ra khỏi bài đứng ngồi để kiểm chứng bàn tay riêng. Tư thế ngồi mới đặt hai tay về phía đùi.

- Xem các khung đã lưu trong Blender Workbench ở `final/` (192 ảnh) và cùng bài trong Chrome ở `final-web/` (200 ảnh kể cả giao diện). Toàn thân 0°, 45°, 90°, 180°, 270° tại 0, 183, 377, 437, 480, 683, 789, 879 và 1000. Thêm trước và nghiêng tại các mốc trung gian. Xem thân riêng bốn phía ở 0, 437, 683 và nhìn nghiêng ở các mốc chuyển tiếp. Vành tay áo và khoang tay ở 0, 183, 377, dưới đáy và gấu ở 0, 437, 480, 496, 669, 683. Chỗ nối cổ tay còn đủ thể tích, miệng tay áo có khoảng trống, thấy hai đế dưới gấu. Bàn tay mở ở 342, co các đốt ở 377, ngón cái ở phía ngoài. Nếp choàng trên bắp tay chuyển theo vai, mép sau còn mở.
- Lượt `r1/` và `r2/` không kích hoạt được kênh nếp vải qua driver. Chuyển sang ghi trọng số trực tiếp trên các kênh dùng chung. Lượt `r3/` còn lộ hai gối ở 480 và 488. Lượt `r4/` đã đỡ được trước gối nhưng còn chạm sau cổ chân ở 496, 504. Sửa vị trí gấu theo độ tách bước. Lượt `r5/` chỉnh tay vào gần đùi. Bản sau nhấc tay sớm khi nghiêng. So 437, 463, 470, 480, 488, 496, 504, 529 với 580, 592, 601, 633. Không thấy gối bật ra mặt trước sau sửa. Tà vẫn phồng và nếp ngang trên đùi còn khá thẳng khi nhìn nghiêng lúc đứng lên.
- Chấp nhận ép cục bộ tại tay áo với tay vịn, ngón phải với mặt trên tà, đuôi choàng và tà tại mép ghế ở 437 và 633. Giữ các tiếp xúc này để nhân vật có điểm tì. Các ngón rời đùi khi nghiêng tới, hai tay áo rời ghế trước khi bước. Chưa kiểm tra toàn bộ mặt bị ép giữa lưng và ghế theo từng khung.
- Bản đầu phát hiện giao phía trong gối khi xoay ở 808 và 900 cùng khoảng cách sàn tới 0,079 mm khi lấy mẫu dải đáy hẹp. Dùng hướng gập gối để bù phần đỡ thiếu khi quay ngang và đo hình đế cong đến Z 3,5 mm để đặt cổ chân. So trực tiếp `before/`, `after/`, `before-web/`, `after-web/` ở 676, 808, 900 gồm năm góc, cận gối và giày. Các nếp dọc theo gối, đế sau lăn lên khi chân trước nhận lực. So thêm khung 648, 669, 683, 690, 708, 754, 775, 789, 818, 844, 865, 879, 908 và 934.
- Xem cận tay phải ở −80°, 0°, 90° và góc chuôi, lòng tay, mu tay trong Chrome. So 935 với 970, 1000, 1020 và 1055. Ngón cái đối diện ngón trỏ, ngón út nới ra lúc cuối. Không thấy chuôi trượt khỏi tay khi nâng. Khi tay đưa về trước còn một nếp nhô ở cạnh ngoài áo choàng ngay dưới khuỷu.
- Xem các đoạn chuyển tiếp trên Chrome theo cả hai chiều ở 1× và 0,25×. Xem `play.log`, `playback/` và `final-web/play-*.png`. Trong Blender đã xem chuỗi khung kết xuất và thử phát trực tiếp trong viewport cả hai chiều ở 1× và 0,25× quanh các khung 478, 676, 808, 900, 955. Xem `live2/run.log` và ảnh trong `live2/` cho 20 mẫu thực tế. Khi đồng bộ theo thời gian, một số ảnh ở tốc độ thường lệch đến 6 khung so với mốc nhắm tới. Không khẳng định đã kiểm tra mọi tổ hợp góc nhìn, mọi mặt vải hay mọi khung trung gian của bản nội suy.

**Chờ duyệt** nhịp bước, độ rủ vải khi rời ngai và cách siết chuôi. Chưa kiểm chứng rút kiếm, giao chiến, khả năng chạy hai nhân vật hay hiệu năng trên máy yếu. Chưa chuyển sang game-ready.
