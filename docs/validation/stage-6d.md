# 6D · Ghép chuyển động khi chạy

Ngày 26/12/2026 trên main từ `5a13686`. Chủ dự án mở 6D. Codex triển khai và tự kiểm theo [kế hoạch](../STAGE-6.md), [ADR-032](../decisions/032-animation-workflow.md), [điều kiện 6C](stage-6c.md) và [Bước 0](step0.md).

**Nghiệm thu ngày 26/12/2026.** Chủ dự án duyệt r2, yêu cầu chốt 6D rồi dọn kho. Phạm vi gồm ghép clip Hậu và Vua 20k bằng lệnh thử theo các giới hạn dưới đây. Chưa có kiểm độc lập. Chưa mở 6E, luật cờ, game-ready hoặc phát hành.

## Duyệt r2

[Mở và dựng lại](../../README.md#assembly6d). Dữ liệu cục bộ ở `artifacts/6d/r2/`. Mở `index.html` trong Chrome. Xem nhanh `review.webm`, ảnh tổng hợp `chrome-1798241167317/review.jpg`, từng ảnh theo số trong `shots.json` và số đo trong `result.json` cùng thư mục Chrome. Khi xem chân chọn **Chân trụ · ẩn vải**, khi nâng chọn **Hai tay**. Dùng **Toàn đường** để thấy khoảng cách và hướng so với lưới. Các tọa độ tính từ gốc bài thử, đơn vị mm.

- Đi liên tục trên Hậu và Vua. Chọn 1–7 ô và một trong tám hướng lúc bắt đầu. Khi đang đi thẳng có thể nối thêm một ô. Hậu có thể nhận lệnh rẽ trái hoặc phải trong bước, hãm ở tâm sớm nhất còn kịp rồi xoay 90° và đi tiếp 60 mm. Ví dụ chọn năm ô, ra lệnh ở khung 53 và 100 trong hai lượt riêng. Hậu sẽ rẽ ở ô thứ nhất và thứ hai. Không xoay tức thì trên chân trụ. Vua chỉ có Walk. Chưa đổi lệnh giữa đường chéo.
- Hậu có bài ngồi → đứng → nhìn → ngồi, đứng → đi → rẽ phải → đi và hai bài riêng bắt đầu sau tựa. Không nối từ Walk vào SitDown hay dịch ngai theo người đi. Nắm xong mới giữ, nâng, đặt xuống rồi nhả đúng bên. Từ cuối Grip đến trước Open, hai tay theo ngai đã bake. Trạng thái giữ tính từ pha, kể cả khi tua. Không gắn ngai làm con của bàn tay. Đây là tiếp xúc có sẵn trong thư viện, chưa giải IK thời gian thực cho đạo cụ tùy ý.
- **Bỏ qua** lấy mẫu đích, **Về đầu** khởi tạo lượt mới. **Thử thiếu clip** loại một đoạn khỏi bài, dùng đoạn cuối hoặc dáng nghỉ tại đích. Khi thiếu cả dáng nghỉ, hiển thị mũi tên chỉ đích và hướng. Bỏ chọn để khôi phục. Nếu bản đóng gói mất model, kiểm lại dữ liệu rồi dựng lại. Bài thử không có luật, lịch sử nước đi hay vật lý chiến đấu.

## Cách ghép và kiểm

`web-preview/scripts/assembly.mjs` đọc hai model và 17 clip 20k đã đối chiếu SHA-256 theo manifest, đóng gói ngoại tuyến. `study/sequence.js` căn gốc và hướng từng đoạn. Walk lặp từ sau Support_R 46 đến 74, mỗi vòng 20 mm. Đường chéo dùng số vòng gần nhất và chia đều sai số theo quãng tiến của Root. Không đổi tỷ lệ hình thể. `study/assembly.js` giữ một mixer mỗi quân, dùng lại action. Cấp UUID lúc đọc vì gói 6C bỏ UUID và Chrome lượt dev1 đã dùng nhầm Walk khi gọi đoạn khác. R1 có lúc dừng ngay khi phát do dấu thời gian khung đầu sớm hơn lần nhấn. R2 bỏ qua khung đó.

Đã chạy hai [lệnh 6D](../../README.md#assembly6d) với r2. `npm.cmd --prefix web-preview test` qua 8/8 và `npm.cmd --prefix web-preview run build` hoàn tất, còn cảnh báo kích thước gói Vite. Nhật ký tại `artifacts/6d/{tests,build}.log`. Không thay nguồn, bản xuất, khóa Hậu 3F, Vua 4D hay mã 5D. Không dựng lại rig, kiểm đồng bộ hoặc chạy toàn bộ hồi quy Blender vì chỉ ghép trong trình duyệt.

| Kiểm tra | Kết quả |
|---|---|
| ASSET-04, ANIM-01 | Chrome đọc đủ 17 clip. Đã thử phát, dừng, tua, bỏ qua, phát lại, thêm ô và đổi bài. Không có lỗi trang hay PropertyBinding trong lượt đo. |
| ANIM-04, 08 | 56 đường mỗi quân. Lệch tâm dưới 0,000005 mm, góc dưới 0,0000001 rad. Chênh vị trí xương và mốc Grip ở các điểm nối đã lấy mẫu dưới 0,000040 mm. |
| Đổi lệnh | `turns.json` có 56 ca Hậu, bốn hướng thẳng, hai bên, khung 39, 74, 75, 133, 158, 159, 233. Dịch Root ngay khi đổi dưới 0,000002 mm, lệch đích sau rẽ dưới 0,000006 mm. `velocity.json` đo hai phía khung 74 cách ¼ khung, hai ô, tám hướng, hai quân. Chênh vận tốc Root dưới 0,00044 mm/s. |
| ANIM-06, T-02 | Đo các đỉnh đế trong thế giới mỗi ¼ khung từ −3 tới +3 quanh từng Support ở hướng Nam và Đông Nam, 1–7 ô. Trượt tối đa 0,260 mm ở cả hai quân. Không suy rộng sang lăn gót. Với cả hai hướng nâng, từ cuối Grip đến đầu Release, cổ tay trái dịch tối đa 0,01003 mm, phải 0,00997 mm trong hệ Grip. Cuối nhả cách vị trí khóa hơn 14,94 mm mỗi bên. |
| ANIM-07, T-03 một phần | Lấy mẫu tại marker kể cả khi vượt nhiều mốc. So thứ tự và số lần với kế hoạch ở bước 7,3 khung nhân 0,5, 1, 2 và 1000. Tua lại trong cùng lượt không phát trùng. Chưa có Impact. |
| ANIM-11, T-12, T-15 một phần | Mô phỏng ẩn trang qua visibilitychange làm dừng. Ngoài nút thiếu clip, đã bỏ dữ liệu LiftLeft khi Chrome tải bản thử. Nhánh trái chuyển nhanh, nhánh phải vẫn phát được. Chưa kiểm mất WebGL, hỏng toàn bộ thư viện, không gian chật hay GAME-06. |

## Hình ảnh và hiệu năng

Mở bốn cảnh 6C bằng Blender 5.3.0 qua `blender -b -t 3 --factory-startup --disable-autoexec --python-exit-code 1 -P artifacts/6d/check.py`. Đối chiếu `artifacts/6d/blender.jpg` và ảnh 20k, Master ở Hậu 348/376, Vua 46/74. Xem trước, hai bên, sau, chéo, góc chơi. Váy Hậu che đế, cần ẩn vải trong Chrome. Hai mốc có cùng dáng chuyển tải. Ở 868–870, 989, 993, 1011, 1025, 1110, 1234, 1266 của Hậu, ngón ôm mép rồi mở sau khi đặt đế. Giữ vùng ép đệm ngón và khuỷu của 6C.

Chrome xem 60 ảnh, gồm Walk 73–75, 102, 148, 46, hai bên nâng 57, 58, 89, 208, 230, 244 và các điểm nối đứng, nhìn, ngồi, rẽ. Đã phát thuận và ngược 1×, 0,25× quanh Walk 74, nắm trái 58, nhả phải 230 và rẽ 212, xem ảnh trích video và `play.json`. Không thấy bật dáng hay dính tay sau nhả trong các mẫu đã xem. Chưa quan sát liên tục mọi góc và tốc độ. Blender kiểm cảnh nguồn theo khung, chỉ Chrome chạy phần ghép mới. Chưa kết luận đạt mỹ thuật.

Windows 11, i7-1255U, Intel UHD, Node 24.22.3, Three.js 0.187.0, Playwright Core 1.65.2, Chrome 159.0.8154.113. Trang 1080×740, canvas 770×596, khử răng cưa, không bóng hay hậu xử lý. Tải sẵn hai bộ, một quân hiển thị, không quân phụ. Ba tệp trang tổng 9.097.967 byte. Mỗi trường hợp một lượt, làm nóng 30 khoảng rồi lấy 150 khoảng giữa khung, ép vẽ cả lúc nghỉ. Không chạy Blender trong lượt đo. Heap JS trình duyệt báo khoảng 42,1 MB. Chưa đo thời gian GPU, VRAM hoặc toàn bàn.

| Quân | Lượt vẽ | Nghỉ gần / rộng, FPS | Đi gần / rộng, FPS | p95 lớn nhất |
|---|---:|---:|---:|---:|
| Hậu | 9 | 60,0 / 60,0 | 60,0 / 60,0 | 17 ms |
| Vua | 10 | 60,0 / 60,0 | 60,0 / 59,6 | 17 ms |

Dùng dữ liệu nội bộ, không gửi ra ngoài, không dùng credit. Hai tài liệu gốc trong Downloads khớp [hồ sơ nền](foundation.md), áp dụng mục 6.3 về grip và mục 11 về họ humanoid. Làm và kiểm trong phiên ngày 26/12, không có nhật ký tách riêng giờ lao động. Chủ dự án chưa phải sửa xương, chưa đo công duyệt.

## Dọn sau nghiệm thu ngày 26/12/2026

Sau khi chốt tại `1d9ba3f`, gom khung và góc cận theo bài trong `web-preview/tests/assembly.mjs`, kiểm số khung theo số góc và tính kích thước bảng ảnh từ các mẫu. Chạy lại hai lệnh 6D với `close6d`. Ba tệp trang, 60 ảnh, bảng ảnh và `shots.json` trùng SHA-256 với r2. Chrome qua 112 đường đi và các ca ghép, điều khiển, phục hồi. Giữ kết quả ở `artifacts/6d/close-results.json`.

Đã chuyển 79 tệp tạm (39.193.708 byte) của `dev1`, `dev2`, `r1` và `close6d` vào Thùng rác. Xem `artifacts/6d/cleanup.json`. Giữ bằng chứng Blender và toàn bộ r2. Sau dọn, 71 tệp r2 khớp `artifacts/6d/approved.json`. Chrome mở lại năm bài Hậu, phát Walk của Vua và video. Cả tám kiểm thử Node đều qua.
