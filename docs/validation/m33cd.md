# M3.3C–D · Hai chiều Hậu và Tốt · 28/12/2026

Bản nội bộ [m33cd-r1](../../artifacts/m31/m33cd-r1/index.html) đã được chủ dự án duyệt ngày 28/12/2026. [Cách thử và dựng lại](../../README.md#m33cd) · [ADR-050](../decisions/050-combat-pairs.md) · [Bảng kê đầu vào](../../artifacts/m31/m33cd-r1/manifest.json). Tệp lớn và bằng chứng ở máy dự án, ngoài Git. Có thể quay về [M3.3B r2](../../artifacts/m31/m33b-r2/index.html).

Chủ dự án giao các phần còn lại trong `Downloads/plan.md`, SHA-256 `45c3d0144bc660a837c64264a3d8fad3b9362ca9c64e529b68d67352fd7f5b6a`. Mã nền `3704e66`. Phạm vi GAME-03, 06–07, ANIM-03–05, 07–08, 11, PHYS-01–05, FX-01–03, CAM-02–05, UX-03–05, NFR-03–07 và phần đã thử của T-03–06, 10, 12–13, 15–16. Giữ luật, bàn 70 mm, Hậu Front, rig và khớp nắm, Hậu 3F, Vua 4D, M2, M3.1, M3.2, M3.3A–B. Không sửa hình thể hay xuất lại nhân vật nguyên. Tạo riêng dữ liệu vỡ của Hậu cùng ngai. Dùng nguồn nội bộ đã có. Không gọi dịch vụ tạo sinh, không phát sinh phí tài sản mới.

## Xem và đối chiếu

Chơi `1.e4 d5 2.exd5 Qxd5 3.c4 a6 4.cxd5`. Kiểm hai chiều với đúng quân trong ván. Tắt **Đi tức thì**, bật **Máy quay điện ảnh** trong **Trình diễn**.

| Đòn | 1× có âm | 0,25× không âm | Ảnh |
|---|---|---|---|
| Hậu Crimson quật Tốt Ivory | [Qxd5](../../artifacts/m33c/qar1-film/Qxd5.mp4) | [Chậm](../../artifacts/m33c/qar1-film/Qxd5-slow.mp4) | [Diễn biến](../../artifacts/m33c/qar1-film/Qxd5-contact.jpg) · [Năm góc](../../artifacts/m33c/qar1-film/Qxd5-angles.jpg) |
| Tốt Ivory nghiền Hậu Crimson | [cxd5](../../artifacts/m33c/qar1-film/cxd5.mp4) | [Chậm](../../artifacts/m33c/qar1-film/cxd5-slow.mp4) | [Diễn biến](../../artifacts/m33c/qar1-film/cxd5-contact.jpg) · [Năm góc](../../artifacts/m33c/qar1-film/cxd5-angles.jpg) |

Video lấy 515 và 168 khung của Chrome ở bước 1/60 giây, ghép lại từ PCM của game với độ lệch tương ứng. [Log video](../../artifacts/m33c/qar1-film/result.json) đo tại va, tách khỏi tốc độ thực. Góc kiểm phụ 0°, 35°, 90°, 180°, 270° tập trung vùng tiếp xúc ở −2 khung, ngay trước và khi thay mảnh, +2 và +5 khung. Góc phụ cận có thể cắt đầu Tốt ở −2. Góc chơi được đo trên toàn bộ đường bao của cả hai quân.

## Hình thể, điểm chạm và phản ứng

- [Blender 5.3.0](../../artifacts/m33c/contact-r1/sheet.jpg) kiểm trước, đúng và sau chạm ở chính diện, trái, phải, sau, chéo, cận. Quét ngai mỗi ¼ khung từ F19, kiểm tám lớp Hậu, chia đôi khoảng va 12 lần, lấy giao tam giác và hướng vận tốc tại chỗ. Không cần thay động tác nắm, tầm tay hoặc kích thước quân. [Kết quả](../../artifacts/m33c/contact-r1/check.json) và [dữ liệu máy quay](../../assets/animations/m33c.json) gồm năm thời điểm và 28 góc cho mỗi tầm. Hình Blender sau va ẩn mục tiêu để soi đường đi. Mảnh động xem trong Chrome.
- [So Hậu trước cắt, ghép lại và tách mảnh](../../artifacts/m33c/queen-r1/views.jpg) ở 0°, 45°, ±90°, 135° và 180°. Giữ đường bao vương miện, hai tay, nếp váy, tựa và chân ngai. Các mặt gãy tô cam để kiểm tra. Bản thử ban đầu đậy chồng khoang. Bản r1 khép biên riêng theo từng lớp. [Log dựng](../../artifacts/m33c/queen-r1/build.log) kiểm 14 mảnh Hậu, 6 mảnh ngai, 77.766 tam giác, 3.364.820 byte, kiểm cạnh kín sau giải mã, UV, normal, tangent và sai lệch đỉnh gốc tối đa 0,00000403 mm. glTF Validator không báo lỗi hoặc cảnh báo. Dựng lại trùng [SHA-256](../../assets/animations/m33c-queen.json).
- Tốt quay mặt đón ngai, mảnh văng theo đòn ngang. Trong lượt đầu máy lấy tâm quá thấp, cắt vương miện khi Hậu đứng. So [trước](../../artifacts/m33c/qadev-video/Qxd5-contact.jpg) và [sau](../../artifacts/m33c/qar1-film/Qxd5-contact.jpg) cùng pha. Nâng tâm lên 55 mm, giữ khoảng cách ít nhất 330 mm, 360 mm ở tầm kề chéo. Sau sửa, biên chiếu tuyệt đối lớn nhất ở hai cảnh mở đầu là 0,647 và 0,745 trên miền ±1.
- Hậu bị ăn xoay đồng bộ với ngai. Trong số các đỉnh cùng độ cao, điểm chọn trên vương miện cách đế khoảng 0,028 mm khi xoay 180°. Ở 165°, khe tại điểm này dưới 0,000001 mm trong Blender. Đỉnh đường bay của đế là 127,709 mm ở F38. Đế chạm F44, đẩy vỡ từ đỉnh xuống, dừng tại tâm ở F49, thu hết mảnh ở F79. Tại F44 trên Chrome sai số đến đế bằng 0, đến vương miện 0,000002 mm. Sai số hộp bao khi thay mảnh hai chiều dưới 0,000006 mm.

| Tầm Hậu | Khoảng cách mm | Khung va trên clip | Sai số bề mặt Blender mm |
|---|---:|---:|---:|
| Xa | 69 | 93,8250 | 0,000212 |
| Kề thẳng | 70 | 93,8651 | 0,000108 |
| Kề chéo | 98,995 | 94,4513 | 0,000967 |

Ở Qxd5, Chrome đo từ điểm dự báo đến cạnh ngai 0,02047 mm và Tốt 0,00021 mm. Giữ tiếng va theo marker của từng tầm, bỏ tiếng tiến ở hai tầm kề. Đòn Tốt giữ F23 bật, F44 chạm rồi ba tầng cách 25 ms, F49 dầm xuống. [ADR-049](../decisions/049-pawn-combat-sound.md) vẫn áp dụng cho tiếng trượt.

## Kiểm thử và hiệu năng

Node 24.22.3, npm 11.19.1, Python 3.14.2, Three.js 0.187.0, Rapier 0.19.3, chess.js 1.4.0. Chrome 159.0.8154.113 trên Windows 10.0.26300, Intel i7-1255U, Intel UHD Graphics qua ANGLE D3D11, RAM 8 GB, bóng bật, DPR 1. [Đo riêng trong Chrome](../../artifacts/m33c/qar1-live/result.json) với chuột, camera điện ảnh và âm thật. Tải đến kiểm xong bàn đầu 9,76 giây. 1280 × 800 trừ dòng cuối. Độ lệch tính ở khung trình vẽ đầu tiên qua marker so với đồng hồ Web Audio. Chưa tính loa và màn hình.

| Nước | Số quân trước nước | Tốc độ | FPS | p95 ms | Hình vỡ trễ ms | Đáp trễ ms |
|---|---:|---:|---:|---:|---:|---:|
| Qxd5 | 31 | 1× | 27,5 | 50,2 | 23,3 | — |
| cxd5 | 30 | 1× | 27,7 | 62,9 | 24,0 | 57,3 |
| Qxc4 kề chéo | 30 | 0,5× | 27,2 | 46,2 | 10,8 | — |
| Qxe5+ kề thẳng | 32 | 2× | 30,2 | 42,2 | 16,9 | — |
| cxd4 Crimson | 30 | 0,5× | 30,9 | 46,3 | 16,0 | 13,3 |
| gxh6 sát biên | 32 | 2× | 31,0 | 50,7 | 16,0 | 42,0 |
| Qxh5 | 32 | 1× | 26,6 | 49,5 | 24,5 | — |
| Qxh5 960 × 720 | 32 | 1× | 35,6 | 46,2 | 0,9 | — |

Đỉnh 194 lượt vẽ và 2.045.683 tam giác. Chưa đạt 60 FPS hoặc p95 ≤ 33,3 ms trên máy này. Không suy từ tốc độ video ra hiệu năng. Chưa đo GPU theo từng pha hay cấu hình chất lượng thấp. Lúc nghiền, các mảnh có thể chồng đến khi bật va chạm lẫn nhau ở F49, quân kề dùng hộp xấp xỉ.

- Qua 28 bài `game:test`, 10 bài `game:pawn:test`, 4 bài `game:pairs:test`, TypeScript và dựng Vite. Đủ 140 thế hai phe cho 30 cặp. Trong số đó 24 thế dùng bốn cặp có đòn riêng. 26 cặp còn lại dùng nước cơ sở. Kiểm cả tám trường hợp Tốt ăn Hậu khi phong cấp và một Hậu đã phong cấp ăn Tốt. Kiểm đế, mặt bàn, bước dài, lặp và rìa trên mảnh Hậu thật. Kiểm riêng mảnh Tốt văng ra mép khi ngai đánh chéo e4–h7. Cùng kết quả thu hồi sau 90 bước và khi nhảy thẳng tới 0,25 giây.
- [20 lượt ăn luân phiên](../../artifacts/m33c/qar1-cycles/result.json) bước dài, một lần thay mảnh mỗi đòn, thu hết, không lệch lịch sử, định danh, tâm quân hay lượt. Sau làm nóng, bộ đếm hình học 188/187 theo pha và 57 texture. Đây là bộ đếm tài nguyên của renderer.
- [Điều khiển và mất tài sản](../../artifacts/m33c/qar1-controls/result.json) qua cả hai chiều. Tạm dừng, kéo máy, tiếp tục ở tốc độ mới, ẩn tab, bỏ qua, chơi lại giữa cảnh, tắt máy và tắt âm. Khi lần lượt bỏ GLB mảnh Hậu và Tốt, các cặp bị ảnh hưởng báo đúng lý do và về đúng thế. Cặp chiều ngược lại tiếp tục diễn.
- [Hồi quy Tốt](../../artifacts/m33b/r1/qa-cd-r1/result.json) qua năm cảnh, gồm hai chiều bắt qua đường, chuyển động và âm, vỡ 12 mảnh, mất tài sản và thiết bị âm. Đo lại tiếp xúc Blender trùng dữ liệu C. Chạy lại `m32_framing.py` khớp 21 tổ hợp của Mã. Mọi đầu vào trong bảng kê M3.3B vẫn giữ nguyên. Sáu trong chín tệp ván trùng từng byte gồm `combat.js`. Ba tệp thay đổi là `models.js`, `game.js` và `manifest.json`.
- [Hồi quy Hậu ăn Mã](../../artifacts/m31/m33cd-r1/qa/result.json) qua 20 lượt, ăn lại bằng Tốt từ thế b8xe5 và từ khai cuộc, dừng, bỏ qua, ván mới và lỗi dữ liệu. `ERR_FAILED` là lượt chủ động chặn `combat.js` để kiểm đường dự phòng. Còn cảnh báo Three.Clock và cách gọi khởi tạo Rapier từ các phiên bản trước.
- [Ván 3D và dự phòng](../../artifacts/m31/m33cd-r1/smoke/result.json) qua năm kích thước màn hình, nhập thành, bắt qua đường, phong cấp, kết thúc, ván dài 28 lượt ăn, thử tải lại khi mất mô hình. [Vật lý Hậu ăn Mã](../../artifacts/m31/m33cd-r1/physics.json) giữ va chạm với Tốt d4, e4. Kiểm khóa `game:check`, `pawn:check`, `m2:check` đều qua.

Codex tích hợp và tự kiểm, có phần dựng mảnh và thử Chrome do hai agent riêng thực hiện. Chủ dự án duyệt kết quả trong phạm vi C–D. Chưa nghiệm thu toàn M3. Chưa mở M3.4, M3.5, game-ready hoặc phát hành.

## Chốt r1 ngày 28/12/2026

Chủ dự án duyệt toàn bộ kết quả M3.3C–D. [Khóa](../../assets/m33cd.json) bảo vệ 9 tệp ván, hai bảng dữ liệu đo và mảnh, cùng 226 tệp chứng cứ. GLB Hậu và ngai được kiểm riêng qua SHA-256. Bản m33cd-recheck trùng từng byte cả 9 tệp. Giữ các giới hạn về hiệu năng, độ trễ, va chạm và phạm vi bốn cặp ở trên.

Qua 42 bài Node, kiểm khóa M2, M3.3A và ván. Dựng sạch m33cd-seal sau khi thêm khóa, cả chín tệp trùng từng byte. Đã chuyển 136 tệp tạm (403.709.622 byte) vào Thùng rác Windows, gồm ba gói thử và dựng lại, các phép đo thử, bản cắt trung gian và QA trùng. Giữ nguồn, ảnh đối chiếu trước khi sửa khung máy, dữ liệu đã duyệt và bằng chứng. Chạy lại `game:check` sau dọn, mọi khóa đều khớp.
