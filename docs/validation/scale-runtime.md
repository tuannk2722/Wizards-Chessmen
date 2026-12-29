# F · Kiểm ván f-r4 sau rà soát

Ngày 29/12/2026 · [Mở bản đã chốt trong Chrome](../../artifacts/m31/f-r4/index.html) · [Tình huống Hậu ăn Mã](../../artifacts/m31/f-r4/m32.html) · [ADR-056](../decisions/056-scale-runtime.md) · [Báo cáo gốc](../../artifacts/m31/f-audit-1798510693475/review.md).

**Chủ dự án đã duyệt toàn bộ f-r4 ngày 29/12/2026.** [Khóa F](../../assets/scale-f-runtime.json) ghi hai tệp thay đổi và 154 tệp bằng chứng. [Gói đối chứng f-r2](../../assets/scale-f.json) giữ nguyên trạng thái tại thời điểm lưu. F là bản chuẩn nội bộ. Chưa mở mốc tiếp theo.

Chủ dự án giao xử lý các phát hiện trên `048eab1`. Phạm vi CAM-02–05, ANIM-04–05, PHYS-03–05, NFR-03, T-10, T-13, T-19. Giữ nguyên hình Tượng c4 và Xe d4, tỷ lệ E, hướng đặt tâm, Vua r11, clip, âm thanh và bốn cặp đã có. Không phát sinh chi phí dịch vụ.

## Kết quả theo từng phát hiện

1. **Máy quay.** Ở thế `k6q/8/8/8/8/8/8/1K5N b - - 0 1`, Cận thấp 30°, zoom 1, điện ảnh bật, Hậu h8 ăn Mã h1. [Ảnh cũ](../../artifacts/m31/f-audit-1798510693475/camera-1280.png) cắt khoảng 11 px. [Ảnh mới](../../artifacts/m31/f-r4/edge.png) thấy trọn mũ. Trên canvas 972 × 477, [75 khung Chrome](../../artifacts/m31/f-r4/edge.json) có Y lớn nhất 0,97132, cách mép trên 6,84 px. Bài thử cố định bước 1/60 giây, thay thế cờ trong bộ nhớ. [Kiểm lưới thật](../../web-preview/tests/shot-f.mjs) trước sửa thất bại ở 0,583 giây, Y bằng 1,04756. Sau sửa, 1.263 khung ở năm ca, hai phe, khung dọc và ngang, cả vào và ra đều nằm trong khung, trả đúng máy cá nhân. Đọc đỉnh chỉ dùng trong kiểm thử. Xem [lúc nâng ngai](../../artifacts/m31/f-r4/combat/lift.jpg) và [sau va chạm](../../artifacts/m31/f-r4/combat/strike.jpg).
2. **Tầm đánh.** [Ma trận](../../web-preview/tests/m33d.test.mjs) dùng chung hàm chọn với game, kiểm độc lập bằng 76 mm cho Mã và 69 mm cho Tốt từ xa, 70 và 70√2 mm khi kề. Kiểm cả độ gần góc đón. Tráo hai tầm xa trong bộ nhớ làm bài thử thất bại đúng ở phép đo khoảng cách. Trong 140 ca hợp lệ thuộc 30 cặp có 24 ca thuộc bốn cặp có đòn riêng. Cặp chưa đăng ký, gồm Tốt ăn Mã, giữ cách đi cơ sở.
3. **Tốt và mảnh.** [Kiểm lắp lại](../../web-preview/tests/pawnScale.test.mjs) so vị trí, kích thước, tâm, bao lồi và hộp ép. Ở 100%, thân và mảnh cao 58,999609 và 58,999614 mm. Ở 95% mô phỏng trong bộ nhớ, hai số là 56,049629 và 56,049633 mm. Bước dựng từ chối dùng lại bộ tiếp xúc cũ khi đổi tỷ lệ thử. [Blender với Tốt](../../artifacts/m33c/f-pawn-scale-639341423423351613/check.json) đo sai số mặt tối đa 0,000399 mm ở ba tầm, đế trên vương miện lệch dưới 0,000001 mm. [Blender với Mã](../../artifacts/m32/f-r3/check.json) đo 19 hướng, sai số dưới 0,001127 mm. Tất cả đều dùng nguồn hiện hành, chưa thay dữ liệu duyệt.
4. **Số đo.** [Bảng đường bao](../../web-preview/game/motionMetrics.json) sinh từ lưới sau nạp. Bước dựng so cả hai phe và từ chối bảng cũ dù quá rộng hoặc quá hẹp. [Kiểm độc lập](../../web-preview/tests/scale-f.mjs) đo dự phòng nhỏ nhất 2,43 mm ở Vua. Đỉnh K03 là 225,232 mm, bán kính 54,783 mm, đáy khi đi ngang thấp nhất 102,525 mm. Khung nhảy 56 × 227 mm, chiều cao tĩnh 98 mm. Không tự di chuyển gốc theo tâm chân hay tâm thân. Xem số đo ba tâm trong báo cáo gốc, hình học vẫn khớp từng byte.
5. **Mép bàn.** Áp dụng cùng quy tắc thu mảnh cho hai đòn ngai. Ở thế `6k1/8/8/8/8/6K1/8/Nq6 b - - 0 1`, Hậu b1 ăn Mã a1. [Rapier](../../artifacts/m31/f-r4/physics.json) thu 8 trong 16 mảnh sau 0,5 giây, không có mảnh hiện ngoài biên theo tâm. Nhảy thẳng 180 bước và chạy từng bước thu cùng tập mảnh. Kiểm thêm 503 bước ở b8–e5 với ba vật cản. Lượt f-r3 phát hiện mảnh Tốt đã ẩn còn giữ tỷ lệ khung cũ khi tua. f-r4 đồng bộ cả biến đổi cuối và kiểm tỷ lệ 0.

## Kiểm trong Chrome

- [Toàn ván](../../artifacts/m31/f-r4/final/result.json) có 28 ảnh, không ghi lỗi. Kiểm nhập thành cánh Vua của hai phe trong ván thử, nhảy, đường chữ L, nhường chéo, bắt qua đường, chiếu, chiếu hết, hòa và năm kích thước giao diện. [Phong cấp](../../artifacts/m31/f-r4/final/promoted.png) đạt 16/16 lần so lưới, vật liệu, tỷ lệ và ma trận từng lớp ở chế độ đi tức thì. Có cả ăn và không ăn, đủ hai màu và bốn lựa chọn.
- [Hậu ăn Mã](../../artifacts/m31/f-r4/combat/result.json) qua 20 va chạm lặp, phục hồi, thử từ khai cuộc và lỗi tải. [Điều khiển Hậu và Tốt](../../artifacts/m33c/qa-f-r4-controls/result.json) qua tạm dừng, kéo máy, đổi tốc độ, ẩn tab, bỏ qua, tắt âm, tắt điện ảnh, chơi lại và thiếu từng bộ mảnh.
- [So bóng](../../web-preview/tests/shadow-cache.mjs) trên cùng khung với hai đường vẽ. 102 khung lấy mẫu trong 14 nước gồm nhập thành cả hai bên, không có điểm ảnh khác, giảm tối đa 1.946.112 tam giác mỗi khung. Sau từng nước đã trả lớp bóng và lớp hiển thị. Phép so này có đọc lại GPU, tách khỏi phép đo tốc độ.

- [Tốt ăn Tốt](../../artifacts/m33b/r1/qa-f-r4/result.json) qua năm cảnh ở các tốc độ 0,5×, 1× và 2×, gồm bắt qua đường. Biên chiếu lớn nhất 0,76136. [Chuỗi tiếp xúc](../../artifacts/m33b/r1/qa-f-r4/contact.jpg) và [video](../../artifacts/m33b/r1/qa-f-r4/exd5.mp4) cho thấy Tốt chạm đầu đối thủ, mảnh tách và quân tấn công hạ xuống ô đích.
- [Đo ở 60 Hz](../../artifacts/m33c/qa-f-r4-video/result.json) trên lưới trong Chrome. [Hậu ăn Tốt](../../artifacts/m33c/qa-f-r4-video/Qxd5-contact.jpg) có sai số tiếp xúc lớn nhất 0,01704 mm, biên chiếu 0,64661. [Tốt ăn Hậu](../../artifacts/m33c/qa-f-r4-video/cxd5-contact.jpg) đáp lên vương miện, sai số dưới 0,000001 mm, biên chiếu 0,75030. Hộp bao mảnh ghép lệch dưới 0,000008 mm ở cả hai. Video [Qxd5](../../artifacts/m33c/qa-f-r4-video/Qxd5.mp4), [Qxd5 chậm](../../artifacts/m33c/qa-f-r4-video/Qxd5-slow.mp4), [cxd5](../../artifacts/m33c/qa-f-r4-video/cxd5.mp4), [cxd5 chậm](../../artifacts/m33c/qa-f-r4-video/cxd5-slow.mp4) dùng bước thời gian cố định, tách khỏi đo FPS.
- [Lần lặp đầu](../../artifacts/m33c/qa-f-r4-cycles/result.json) dừng khi số hình học và texture cùng tăng một ở vòng sáu. [Đo riêng lần đầu vẽ ô sáng](../../artifacts/m33c/qa-f-r4-steady/result.json) ghi nhận 163 lên 164 hình học, 51 lên 52 texture. Sau bước này cả 20 va chạm giữ đúng 189 hình học sau Qxd5, 188 sau cxd5 và 59 texture. Phép so số lượng vẫn yêu cầu bằng nhau ở cùng pha. Đây là bộ đếm Three.js, không đo tổng dung lượng bộ nhớ.

## Hiệu năng

Chrome 159.0.8154.113 trên i7-1255U, Intel UHD Graphics, Direct3D 11, DPR 1. Cùng tám cảnh 30–32 quân, 1280 × 800 và 960 × 720, tốc độ 0,5×, 1× và 2×. Mỗi dòng lấy trung vị của tám giá trị từng cảnh. Với số tam giác, lấy trung vị khung trong từng cảnh trước. p95 là thời gian mà 95% khung không vượt quá trong từng cảnh.

| Lượt | FPS trung vị | Trung vị p95 (ms) | p95 cao nhất (ms) | Tam giác trung vị mỗi khung |
| --- | ---: | ---: | ---: | ---: |
| [f-r2 lần một](../../artifacts/m33c/qa-before-fit-1/result.json) | 27,83 | 55,30 | 67,50 | 2.818.964 |
| [f-r2 lặp](../../artifacts/m33c/qa-f-r2-repeat/result.json) | 50,71 | 29,55 | 33,10 | 2.818.964 |
| [f-r4 lần một](../../artifacts/m33c/qa-f-r4-live/result.json) | 52,01 | 29,20 | 60,90 | 933.274 |
| [f-r4 lặp](../../artifacts/m33c/qa-f-r4-repeat/result.json) | 28,83 | 51,55 | 58,50 | 933.274 |

Số tam giác giảm 66,9% theo cách tổng hợp trên. Khung đầu vẫn phải tạo bóng, đỉnh tải có thể trên bốn triệu tam giác. Bộ đệm bổ sung khoảng 16–18 MiB danh nghĩa. Tốc độ thay đổi nhiều theo tải máy. Chưa đạt NFR-03 ở 60 FPS hoặc bảo đảm mức 30 FPS cho mọi cảnh. Hai lượt f-r4 có sai lệch âm tại va chạm tối đa 55,1 ms và lúc hạ xuống tối đa 86,7 ms. Bản thử trung gian chưa có bộ đệm từng vượt ngưỡng 120 ms khi hạ xuống. Giữ nguyên ngưỡng trong phép kiểm.

[Đối chứng cùng trang Chrome](../../artifacts/m33c/qa-f-r4-profile/result.json) giữ nguyên f-r4, 1280 × 800, tốc độ 1×, thế trước và sau từng nước. Chạy Qxd5 rồi cxd5 bốn lần theo thứ tự tắt, bật, bật, tắt bộ đệm. Khi tắt, vẽ lại toàn bộ bóng trên lớp 0. Mỗi chế độ có bốn mẫu. Trung vị FPS tăng từ 29,82 lên 33,74. Trung vị p95 giảm từ 49,45 xuống 41,15 ms. Trung vị số tam giác giảm từ 2.851.168 xuống 968.478. Chênh lệch rõ hơn ở Qxd5 (29,75 lên 33,74 FPS) so với cxd5 (33,47 lên 34,57 FPS). Mẫu nhỏ, giới hạn trong hai nước trên máy này. Khi tắt bộ đệm, sai lệch lúc hạ xuống có lần đạt 116 ms, sát ngưỡng 120 ms.

## Chốt và dọn dữ liệu

Đã kiểm lại f-r4 từ bản dựng sạch f-seal bằng TypeScript, Rapier và Chrome ở năm kích thước. Lệnh ghi vào thư mục ván từ chối f-r4 và f-r2, kể cả khi viết hoa. Kiểm chỉ đọc dùng f-r4 mặc định. Dùng `game:test` để kiểm cả đường bao và `game:pawn:test` để kiểm cả tỷ lệ mảnh Tốt.

Đã chuyển [78 mục tạm](../../artifacts/f-cleanup-r4.json) gồm 235 tệp, tổng cộng 731.264.105 byte, vào Thùng rác Windows. Gồm bản thử bóng, f-r3, bản dựng trùng, lượt đo trung gian, log cũ của F và bộ nhớ đệm. Giữ nguồn, khóa, bằng chứng, các đối chứng và đầu vào để tái lập. Khi chuyển máy cần sao chép cả dữ liệu cục bộ ngoài Git, gồm các đường dẫn trong khóa F, các khóa kế thừa và các nguồn trong hướng dẫn dựng.

Sau khi dọn, kiểm lại khóa ván, M2, Tốt, đo sáu quân và chạy đủ 56 bài Node. Lượt so bóng mới trên f-r4 có 122 khung, không có điểm ảnh khác biệt. Kiểm 1.656 liên kết cục bộ trong tài liệu và mục lục bằng chứng. Bộ kiểm Python đạt 28/28 và Ruff đạt trên thư mục Blender.

## Tái lập

Node 24.22.3, npm 11.19.1, TypeScript 5.9.3, Three.js 0.187.0, Blender 5.3 và FFmpeg 6.1.1 cục bộ. Đã kiểm TypeScript, 56/56 bài Node, Ruff trên công cụ Blender vừa sửa, khóa M2, Tốt, các ván và bốn phòng tỷ lệ. Dựng riêng hai lượt f-r4-rebuild và f-seal, mỗi lượt trùng cả chín tệp. [Dấu kiểm f-r4](../../assets/scale-f-runtime.json) ghi riêng hai tệp thay đổi. Bảy tệp còn lại theo [f-r2](../../assets/scale-f.json). Có thể mở trực tiếp [f-r2](../../artifacts/m31/f-r2/index.html) để đối chiếu.

Chạy từ gốc với FFmpeg trong PATH và các nguồn cục bộ như [hướng dẫn F](scale-f.md). Mỗi lệnh đo Chrome có đầu ra riêng. Chạy lần lượt để tránh tranh GPU.

~~~powershell
$take = "f-$([DateTime]::Now.Ticks)"
node web-preview/scripts/scale-review.mjs --verify
npm.cmd --prefix web-preview run game:check
npm.cmd --prefix web-preview run m2:check
npm.cmd --prefix web-preview run pawn:check
Push-Location web-preview
node --test --test-concurrency=1 tests/*.test.mjs
Pop-Location
npm.cmd --prefix web-preview run game -- $take
npm.cmd --prefix web-preview run game:check -- $take
node web-preview/tests/scale-f.mjs $take
node web-preview/tests/m32-physics.mjs $take
node web-preview/tests/shot-f.mjs $take
node web-preview/tests/shot-edge.mjs $take
node web-preview/tests/shadow-cache.mjs $take
node web-preview/tests/m31.mjs $take final
node web-preview/tests/m32.mjs $take combat
node web-preview/tests/m33b.mjs $take "qa-$take"
foreach ($mode in 'live','profile','cycles','controls','video') {
  node web-preview/tests/m33c.mjs $take "qa-$take-$mode" $mode
}
blender -b -t 4 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/m33c_contact.py -- $take --balance
blender -b -t 4 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/scale_contact.py -- $take
~~~

Chỉ khi chủ động thay nguồn hoặc chuyển động mới chạy `node web-preview/scripts/m31.mjs --measure-motion` để ghi lại bảng, kiểm diff và đo lại. Không sửa khóa cũ để vượt kiểm tra. Rapier còn cảnh báo khởi tạo và Three.js báo `Clock` đã cũ. Có rà soát độc lập mã máy quay và bóng. Lượt kiểm này giữ nguyên rig, trang phục và chuyển động đứng của Vua, không kiểm lại toàn bộ các lớp đó. Các giới hạn này được ghi nhận khi chốt F.
