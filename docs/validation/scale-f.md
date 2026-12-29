# F · Đồng bộ sáu quân trong ván

Ngày 29/12/2026, chủ dự án duyệt [Vua r11](king-lap.md) rồi mở F theo §12–13 của `Downloads/plan.md`. Biên bản này ghi [f-r2 ngoại tuyến](../../artifacts/m31/f-r2/index.html) tại `048eab1`. Xem [f-r4 và cách kiểm hiện hành](scale-runtime.md). Chủ dự án đã duyệt f-r4. Các kết quả bên dưới là lịch sử f-r2 và f-r1. [Danh sách tệp](../../assets/scale-f.json) ghi dấu SHA-256 để so bản dựng. Giữ [ván M3.3C–D r1](m33cd.md) và các phòng A–E. Không phát sinh chi phí dịch vụ.

Phạm vi VIS-02–04, VIS-06, ASSET-03, 06–07, ANIM-03–06, PHYS, FX, CAM và T-10–16, T-19 trong các hành vi đã có. Không mở thêm cặp chiến đấu.

## Rà soát f-r2 ngày 29/12/2026

Trước lượt này, ván nạp cả bộ quân cũ rồi thay Vua, Xe và Tượng. Lệnh kiểm lượt mới vẫn so với M3.3C–D. Một số bài kiểm camera và tiếp xúc Hậu ăn Mã dùng số đo M3.2. Đã sửa cả ba chỗ.

- Gói F nạp thẳng sáu quân ở tỷ lệ E. Khi dựng, [bước đóng gói](../../web-preview/scripts/scale-pack.mjs) lấy hai vật liệu và ba ảnh PNG từ Vua M2 đã kiểm SHA. Bỏ lưới, ngai, clip Vua cũ và hai lưới Xe, Tượng cũ khỏi gói. `models.js` giảm từ 78.629.902 xuống 66.395.564 byte, giảm 15,56%.
- Kiểm 12 lưới Vua với bản xuất dùng trong ván, từng ảnh vật liệu với nguồn M2 và [16 lớp của hai phe](../../artifacts/f-audit/layers.json) với f-r1. Tọa độ, chỉ số mặt, biến đổi và màu khớp. Trong [28 ảnh Chrome cùng góc](../../artifacts/f-audit/screens.json), mỗi cặp ảnh có sai khác tuyệt đối trung bình trên các kênh RGB dưới 0,135 trên thang 255. Không chỉnh nguồn Blender hay tư thế. Giữ kết quả kiểm lớp và vùng tiếp xúc r11 ở biên bản trước, chưa dựng lại chu kỳ đứng.
- Dùng lại hộp bao lưới tĩnh cho va chạm với quân kề. Giải phóng bộ đệm hình học, vật liệu, ảnh, khung xương và hiệu ứng khi đóng cảnh hoặc hoàn tất tải sau khi đã hủy. Kiểm hệ số Mã hữu hạn và dùng đúng tỷ lệ khi lấy vị trí chân Tốt.
- Hai lần dựng lại đều khớp cả chín tệp. Đã kiểm khóa M3.1–M3.3C–D, phòng tỷ lệ, M2, Tốt, 6 clip Vua và 16 clip Hậu. Blender 5.3 [kiểm đồng bộ Hậu](../../artifacts/f-audit/sync-final.log) ở 10 khung trên 5 cảnh. TypeScript, 51 bài Node và 28 bài Python đạt. Thử 121 mẫu cú nhảy, 19 tiếp xúc Hậu ăn Mã theo dữ liệu F và [503 bước vật lý](../../artifacts/m31/f-r2/physics.json).
- [Toàn ván](../../artifacts/m31/f-r2/final/result.json), [Hậu ăn Mã](../../artifacts/m31/f-r2/qa/result.json), [Tốt ăn Tốt](../../artifacts/m33b/r1/qa-f-r2/result.json) và [hai chiều Hậu với Tốt](../../artifacts/m33c/qa-f-r2-live/result.json) đều qua các lượt Chrome đã chạy. Kiểm 20 va chạm Hậu ăn Mã và [20 va chạm Hậu với Tốt](../../artifacts/m33c/qa-f-r2-cycles/result.json). Sau mỗi đòn Hậu có 188 lưới, sau mỗi đòn Tốt có 187 lưới. Số ảnh vật liệu ổn định ở 57 sau giai đoạn khởi động. Đã thử [tạm dừng, ẩn tab, bỏ qua, chơi lại và thiếu từng bộ mảnh](../../artifacts/m33c/qa-f-r2-controls/result.json). Video Hậu với Tốt lấy mẫu đều ở phần đối chứng thuộc các lượt trước.

### Hiệu năng và giới hạn

Trên i7-1255U, Intel UHD Graphics, Chrome 159, Direct3D 11, DPR 1, đo riêng tám cảnh Hậu với Tốt có 30–32 quân. Lượt [f-r1 đo lại](../../artifacts/m33c/qa-f-audit-base/result.json) tải trong 7,94 giây, đạt 31,36–52,35 FPS, trung vị 34,21. Lượt [f-r2](../../artifacts/m33c/qa-f-r2-live/result.json) tải trong 5,63 giây, đạt 31,43–52,53 FPS, trung vị 39,98. Hai cảnh Qxd5 và Qxh5 ở 1280 × 800 chậm hơn. Thời gian khung hình p95 cao nhất 67,2 ms, lệch thời điểm chạm cao nhất 56 ms. Mỗi bản chỉ đo một lượt trong lần so này.

Chưa đạt NFR-03 ở 60 FPS. Đã thử giảm tam giác cho bóng trong [cảnh đủ quân](../../artifacts/f-audit/pre.json). Tốc độ không tăng ổn định, nên f-r2 giữ bóng của f-r1.

### Dọn sau kiểm tra

Đã chuyển [37 mục gồm 444 tệp](../../artifacts/f-audit/cleanup.json), 532.425.468 byte, vào Thùng rác Windows. Gồm hai bản dựng trùng, thử nghiệm bóng, tám tệp f-check trùng f-r1, khung JPG trung gian, mảng đo vai, tệp tạm và bộ nhớ đệm Python, Ruff. Giữ `game.js` khác biệt và thư mục kiểm f-check, video đã ghép, các bản đối chứng, nguồn và khóa. Sau khi dọn, kiểm lại gói F, các mốc cũ, [liên kết cục bộ](../../artifacts/f-audit/audit.json) và bộ kiểm thử Node, Python.

## Đối chứng f-r1

[Mở bản trước](../../artifacts/m31/f-r1/index.html). Dấu SHA của lượt này nằm trong `assets/scale-f.json` tại commit `78875da`. Các số đo hình thể bên dưới vẫn áp dụng cho f-r2.

### Hình thể trong ván

[ADR-054](../decisions/054-scale.md) quy định hệ số, [ADR-055](../decisions/055-king-lap.md) quy định dáng nghỉ. Bảng đo theo mm ở F0 sau khi nạp đúng `models.js`. Gốc là tâm hộp bao ngang ở đáy. Phép kiểm so cả hai phe, sai số tâm và mặt bàn dưới 0,001 mm. Bán kính xa nhất tính từ tất cả đỉnh quanh trục đứng, nên bao gồm mọi góc xoay. Dự phòng bằng 35 mm trừ bán kính.

| Quân | Tỷ lệ | Rộng | Sâu | Cao | Bán kính | Dự phòng |
|---|---:|---:|---:|---:|---:|---:|
| Tốt | 100% | 33,97 | 23,52 | 59,00 | 17,54 | 17,46 |
| Mã b7 | 102% | 44,40 | 59,75 | 93,69 | 29,95 | 5,05 |
| Tượng c4 | 100% | 38,20 | 33,39 | 97,00 | 22,28 | 12,72 |
| Xe d4 | 100% | 42,47 | 42,86 | 94,00 | 23,59 | 11,41 |
| Hậu | 94% | 37,94 | 45,76 | 76,81 | 28,37 | 6,63 |
| Vua r11 | 95% | 49,62 | 46,67 | 80,28 | 32,57 | 2,43 |

- [Vua trong Blender](../../artifacts/king-lap/f-king.jpg) và [hai phe trong Chrome](../../artifacts/m31/f-r1/royals/views.png). Kiểm phía trước, hai bên, chéo, lưng và dưới. Chín lớp người và trang phục giữ tư thế M2. Để giảm tải, chỉ giảm số mặt trên ngai, kiếm và bao. 102.440 tam giác cả cụm. Vẫn thấy vạt gập trên hai tay vịn, hai tay ôm đúng vị trí. [Đo trên bản giảm](../../artifacts/scale-review/f-king3/checks.json) cho độ ép của bao trên đùi phải và trái 0,054 và 0,074 mm. Tay trái cách miệng bao 19,85 mm. Chênh cao 5,1°, hướng ra trước 10,5°. Giữ ngoại lệ tự giao ở nếp gập đã ghi tại r11.
- Vua trong ván trượt, xoay và nhập thành nguyên cụm. Không có pha Vua đứng dậy trong luật trình diễn hiện tại. [Chu kỳ đứng ở E](scale-balance.md) vẫn dùng dáng cũ tại cùng hệ số. Chưa chuyển clip rời ngai sang thế cầm kiếm trên đùi. Đã kiểm lại khóa 6 clip Vua, 16 clip Hậu và đồng bộ cảnh Hậu. Hậu đứng đánh và trở về trong ván ở 94%.
- Mã b7 dùng 0,87 × 1,02 ở cả cụm. Trong 121 mẫu g1–f3 từ K01 qua K03 và về K01, đỉnh đạt 225,23 mm, bán kính vung 54,78 mm, phần dưới 98 mm có bán kính tối đa 30,81 mm. Khi dịch ngang, đáy thấp nhất 102,53 mm. Gốc xương giữ độ lệch tĩnh 1,986 mm. Camera lấy bao 56 × 227 mm theo bán kính và cao độ.
- Khi Tượng đi f1–b5, Vua e1 nhường 4,35 mm theo từng trục, Tốt d2 và f2 nhường 3,5 mm. Phép thử các góc chéo loại riêng trường hợp hai Vua kề nhau vì cả hai đầu bước đều đang bị Vua đối phương khống chế.

### Tiếp xúc và chiến đấu

- [Hậu ăn Mã](../../artifacts/king-lap/f-knight.jpg). Blender đo 19 hướng chạm vào thân ngựa, gồm 8 hướng từ xa ở 76 mm, 3 hướng thẳng ở 70 mm và 8 hướng chéo ở 70√2 mm. Đã loại hướng va khiên hoặc chạm người trước ngai. [Sai số mặt](../../artifacts/m32/f-knight2/check.json) lớn nhất 0,00113 mm. Cắt lại 16 mảnh từ b7. [Rapier](../../artifacts/m31/f-r1/physics.json) kiểm 503 bước và phản ứng với ba quân lân cận. [Video](../../artifacts/m31/f-r1/video/b8e5.mp4) và [đo Chrome](../../artifacts/m31/f-r1/video/result.json) dùng khoảng cách đến đỉnh gần nhất trên ngai và ngựa 2,193 và 0,261 mm. Chỉ số này khác phép đo đến bề mặt trong Blender. Sai lệch tâm mảnh dưới 0,000004 mm.
- [Hậu và Tốt](../../artifacts/king-lap/f-pawn.jpg). Ba tầm 69, 70 và 70√2 mm, sai số mặt dưới 0,0004 mm trong [Blender](../../artifacts/m33c/f-pawn/check.json). Tốt đáp lên vương miện ở 76,806 mm. Hậu quay 155°, sáu mảnh ngai và các mảnh người cùng hệ số 94%. Trong Chrome, sai số đến mặt ở [Qxd5](../../artifacts/m33c/qa-f-cd/Qxd5.mp4) dưới 0,018 mm, [cxd5](../../artifacts/m33c/qa-f-cd/cxd5.mp4) dưới 0,001 mm. Có bản chậm [Qxd5](../../artifacts/m33c/qa-f-cd/Qxd5-slow.mp4) và [cxd5](../../artifacts/m33c/qa-f-cd/cxd5-slow.mp4).
- [Tốt ăn Tốt](../../artifacts/m33b/r1/qa-f-pawn/exd5.mp4) giữ nguồn đã duyệt. Kiểm cả hai màu, bắt qua đường, tốc độ 0,5×, 1× và 2×, âm trượt, va chạm, dừng, ẩn tab, lỗi tải và thiết bị âm thanh.
- Kiểm đủ chức năng trước khi nới khung nhảy ở [Hậu ăn Mã](../../artifacts/m31/f-check/qa/result.json), [Tốt ăn Tốt](../../artifacts/m33b/r1/qa-f-pawn/result.json) và [Hậu với Tốt](../../artifacts/m33c/qa-f-cd/result.json). Hai lượt kiểm độ ổn định gồm 20 va chạm mỗi lượt. Giữa f-check và f-r1, tám tệp giống từng byte. Kiểm nội dung `game.js` cho thấy chỉ đổi hai giới hạn camera của cú nhảy. Giữ bằng chứng f-check riêng.

### Kiểm toàn bàn và hiệu năng

[Lượt Chrome cuối](../../artifacts/m31/f-r1/final/result.json) ghi 28 ảnh, không ghi lỗi. Đã thử nhảy và hai lối đi chữ L, nhường chéo, nhập thành, phong cấp, chiếu, chiếu hết, hòa, bắt qua đường, đổi bên, khôi phục khi thiếu dữ liệu và ván có 28 lần ăn. Các lượt đầu phát hiện giới hạn khung nhảy cũ, phép thử giả định gốc Mã bằng 0 và độ nhường cũ của Vua. Đã đo lại bằng lưới F, kiểm độ lệch gốc qua thời gian và lấy mẫu góc rẽ ở 0,5×.

Đạt 50 kiểm thử Node, 6 kiểm thử Python cho Vua, Ruff trên các tệp Python liên quan, TypeScript, các kiểm tra khóa cũ và dựng lại 9 tệp trùng từng byte. [Phép đo hai phe và cú nhảy](../../web-preview/tests/scale-f.mjs) kiểm cả đầu vào và bản dựng.

[Ảnh đối chiếu](../../artifacts/king-lap/f-review.jpg) gồm khai cuộc, nhập thành, phong cấp, cận cảnh trước và sau va chạm cùng các góc kiểm trong Chrome. [Thử từ khai cuộc](../../artifacts/m31/f-r1/opening/result.json) cho Hậu ăn Mã từ c5 và d5, chiếu Vua rồi bị bắt lại ở tốc độ 0,5× và 2×. Sau nhả, Vua trở về hướng thường.

[Đo riêng f-r1](../../artifacts/m33c/qa-f-live/result.json) trên i7-1255U, Intel UHD Graphics, Chrome 159.0.8154.113, Direct3D 11, DPR 1, bật bóng. Tải mất 6,52 giây. Tám lượt Hậu và Tốt với 30–32 quân cho 25,20–41,93 FPS, thời gian khung hình p95 từ 37,1 đến 60,4 ms. Đỉnh 4.036.751 tam giác tính cả các lượt vẽ. Cảnh chậm nhất là Qxe5+ ở 2× trên bàn đủ 32 quân. Sai lệch thời điểm va chạm so với âm thanh cao nhất 42,4 ms. Các phép đo hồi quy f-check cho Tốt ăn Tốt 28,35–36,92 FPS và Hậu ăn Mã ở thế ít quân 39,89 FPS. Có tác vụ khác chạy cùng các lượt hồi quy. Không dùng số này làm chuẩn toàn bàn.

**Giới hạn NFR-03**. Chưa đạt mục tiêu 60 FPS và có cảnh dưới mức dự phòng 30 FPS. Chưa đo trên GPU rời hoặc một cấu hình chất lượng thấp riêng. Ở lượt f-r1, F còn chờ nghiệm thu. Rapier và Three.js còn cảnh báo API cũ trong môi trường kiểm.

### Dọn dữ liệu

Sau khi kiểm bản dựng lại, chuyển 102 mục tạm của lượt Vua và F vào Thùng rác Windows, tổng 1.024.352.973 byte. [Danh sách cục bộ](../../artifacts/king-lap/cleanup-r11.json) ghi từng đường dẫn. Giữ r8–r9 làm bằng chứng, r11, góc so vai, hồi quy 4A, nguồn F, bản để duyệt và các kết quả đo. Kiểm lại 96 đường dẫn ảnh của r11. Không dọn nguồn hoặc mốc cũ.

## Dựng và kiểm f-r2 ở commit 048eab1

Dùng mã ở `048eab1` trong bản làm việc riêng cho các lệnh lịch sử bên dưới. Với mã hiện hành dùng [quy trình f-r4](scale-runtime.md) hoặc chạy `node web-preview/tests/scale-f.mjs f-r2` để kiểm lại gói đối chứng.

Từ gốc kho, giữ nguồn và khóa cũ, `artifacts/king-lap/r11`, các phòng b7, c4, d4, E, `artifacts/scale-review/f-king3/lap.glb` và `artifacts/m2/f-b7/16.{bin,json}`. Không ghi đè các lượt đã có. Node 24, Blender 5.3, Chrome và FFmpeg trên PATH.

~~~powershell
$take = "f-$([DateTime]::Now.Ticks)"
node web-preview/scripts/scale-review.mjs --verify
npm.cmd --prefix web-preview run game:check
npm.cmd --prefix web-preview run m2:check
npm.cmd --prefix web-preview run pawn:check
npm.cmd --prefix web-preview run king:m2
npm.cmd --prefix web-preview run queen:m2
blender -b -t 4 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/rig_queen.py -- --check-sync
blender -b -t 4 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/scale_contact.py -- $take --views
blender -b -t 4 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/m33c_contact.py -- $take --balance --views
Push-Location web-preview
node --test tests/*.test.mjs
Pop-Location
npm.cmd --prefix web-preview run game -- $take
npm.cmd --prefix web-preview run game:check -- $take
node web-preview/tests/scale-f.mjs $take
node web-preview/tests/m32-physics.mjs $take
npm.cmd --prefix web-preview run game:smoke -- $take final
npm.cmd --prefix web-preview run game:combat -- $take qa
npm.cmd --prefix web-preview run game:combat -- $take video video
npm.cmd --prefix web-preview run game:combat -- $take opening opening
npm.cmd --prefix web-preview run game:pawn -- $take "qa-$take"
npm.cmd --prefix web-preview run game:pairs -- $take "qa-$take" full
~~~

Để tái tạo riêng GLB Vua và mảnh Mã, dùng cùng tham số Blender với `-P blender/tools/scale_king.py -- $take` và `-P blender/tools/m2_fracture.py -- --balance $take`. So kết quả với các tệp tương ứng trong danh sách SHA trước khi dùng. Chạy `node web-preview/tests/scale-f.mjs` không tham số để kiểm trực tiếp f-r2.
