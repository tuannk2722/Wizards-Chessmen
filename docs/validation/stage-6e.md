# 6E · Hậu cầm ngai · Đã đóng ngày 26/12/2026

Chủ dự án duyệt ba đầu ra cục bộ. Giữ Hậu Front 20k, rig và khóa 3F/4D. Không mở M2. Không thay DEMO-04–08. Hoãn chỉnh âm va chạm và chưa nối hồi phục sau F114.

| Bản duyệt | Phạm vi | Mở từ gốc kho |
|---|---|---|
| r8 | Sáu dáng Constant | `artifacts/6e/r8/review.html` |
| r12 | Chuyển động và hai tay, F0–114 | `artifacts/6e/r12/review.html` |
| combat2 | Bước 2, camera, che khuất, quân chắn và mảnh thử | `artifacts/6e/combat2/index.html` |

Agent tự kiểm trên Chrome, không có lượt kiểm độc lập mới. Bản dựng kiểm riêng khớp SHA-256 với combat2 ở index.html, combat.js, checks.json và ba ảnh avoid, fade, block. Các trang duyệt r8 và r12 chỉ mở tư liệu của bản đã duyệt. Tài liệu quyết định giữ lịch sử điều chỉnh. Phim nguồn ở Downloads, dữ liệu xuất ngoài Git. Không phát sinh chi phí.

## Tái kiểm

Chạy từ gốc kho với tên thư mục mới. Ba lệnh đầu dựng lại chuyển động theo mã r12 và góc kiểm. Lệnh cuối dùng trực tiếp motion.glb và audit.json của r12 đã duyệt. Các bảng duyệt và MP4 giữ riêng trên máy.

~~~powershell
$take = 'newtake'
blender -b -t 5 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/attack_6e.py -- $take
blender -b -t 5 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/review_6e.py -- $take
node web-preview/scripts/attack.mjs $take
node web-preview/scripts/combat.mjs verify6e
~~~

## R8

Chủ dự án yêu cầu khóa đúng sáu dáng Constant và duyệt đường bao trước khi nối chuyển động. Codex dựng lại từ Front 20k qua nguồn 6C, giữ ADR-034, khóa 3F/4D và mốc 30 Hz. Chưa thay DEMO-04–08 của M2. Không có hồi phục mới, phản ứng khối, camera chiến đấu, hiệu ứng hoặc âm thanh trong lượt này.

### Những thay đổi cần xem

| Mốc | So với r7 | Kiểm trực tiếp |
|---|---|---|
| F0 · Ngồi | Giữ tư thế đầu A01. Vải tì ghế và ống tay tì chỗ tựa như nguồn ngồi | Phim #0, góc chéo |
| F33 · Rời ghế và xoay | Bỏ dáng đứng thẳng giữa chừng. Hông đã xoay 119°, thân cúi và vai dẫn thêm 20°, đầu quay tiếp về ngai | Phim #26, góc phải và sau |
| F54 · Nắm | Giữ ngai tại chỗ, hai tay ôm hai cạnh dọc. Hạ vai, đưa hướng gập khuỷu xuống. Khoảng từ gốc đến điểm giữa hai cạnh theo hướng ngai là 41,70 mm, khuỷu gập 20° mỗi bên | Phim #43, cận tay, góc sau và chân |
| F86 · Nén | Chỉ một dáng nén cách chạm 9 khung. Thân nghiêng chéo, tựa nghiêng 48°, đáy cách bàn 6,80 mm. Độ vươn 30,50 mm, khuỷu trái/phải 66,6° và 70,2° | Chọn dáng theo pha nâng #43–57. Khung gần nhất theo thời gian là #69 sau cắt máy, bị che. Góc chéo và trên |
| F95 · Impact | Độ vươn tăng từ 28 lên 33,65 mm. Khuỷu mở còn 17,6° và 12,9°. Đáy ngai ở 23,27 mm. Probe55 giữ nguyên tâm, đứng theo lưới, không có khóa xoay hoặc dịch | Phim #76 nhòe, xem trái và trên để phân biệt điểm chạm với đường bao |
| F114 · Ghìm | Tựa ngang, thân từ cúi 11° thành ngả 4°, cằm nâng, đầu xoay về mục tiêu. Độ vươn 31,32 mm so với 27,84 mm. Khuỷu còn 16,5° và 12,9° | Phim #82 và #91, góc chéo, hai bên và cận tay |

- Bỏ bộ đếm 28 bước, nhấc đế, lắc ngang và dao động hông theo bước. Tách bảng chân khỏi thân và tay. Cổ chân mở từ 12 lên 18,8 mm. Sau lúc rời ghế có hai thế trụ, giữ F33–86 rồi F95–114. Độ hạ chậu lần lượt 4 / 4,1 / 6 / 4,15 / 2,5 mm. Mỗi bên đế lệch mặt bàn dưới 0,00001 mm tại sáu mốc. So từng đỉnh đế với đầu mỗi thế trụ trong dung sai 0,001 mm. Không suy ra độ mượt của lần đổi trụ từ các dáng Constant.
- Hướng ngai theo trục đứng từ nắm qua nén, chạm và ghìm là 180° → 145° → 35,4° → −45°. Cung thuận chiều kim đồng hồ từ nén tới ghìm là 190°, từ nắm tới ghìm là 225°. Không có đoạn đảo chiều lên 267° như r7. Các góc mô tả ý đồ khi nối sau duyệt.
- Giao tam giác ngai và khối chỉ xuất hiện ở F95 trong sáu dáng. Các đỉnh ngai nằm trong khối có độ cao 28,85–50,93 mm, gần góc bên phải phía Hậu, X 10,68–11,46 mm và Y −74,70 đến −73,01 mm trong hệ bàn. Đã chạm thân, còn lệch về cạnh. Chưa đo thời điểm giao liên tục hoặc tâm lực. Chưa kiểm sự kiện gameplay bước 2.
- Lượt thử phát hiện gối xuyên váy, nếp vải trước chạm ngai và ống tay phải vướng tựa. Chỉnh hướng gối, điều khiển váy, độ cao tay và vị trí chậu. Tại năm dáng đứng không còn giao Body với Skirt có tâm tam giác Body dưới 38 mm. Không phát hiện vải giao ngai ở năm dáng đó. Giữ ép ngón cục bộ cả hai phía mỗi cạnh. Từ F54 tới F114 đo 241 mẫu cách ¼ khung mỗi môi trường, độ dịch cổ tay tối đa 0,00088 mm trong Blender và 0,00086 mm trong Chrome. Đây là phép kiểm dáng tĩnh.

## R12

Ngày 26/12/2026. Sửa tư thế nắm trên Hậu Front 20k theo [ADR-037](../decisions/037-queen-locked-grip.md). Đặt tay F54 thủ công. Nội suy từ hướng FK thật của từng tay ở F40. Bỏ giải ngược cánh tay từ bàn tay. Vai xoay theo hai trục trong khoảng 10° và 14° mỗi phía. Giữ lưng 6°, hông 2° đến F45, lấy đà 251°, trụ cũ và Probe55 thẳng lưới trước va chạm.

Xem `contact.jpg` trước. Tay mở ở F46 và F50, lòng tay tì ở F51, khép dần đến F54. Hai bảng `gripL.jpg` và `gripR.jpg` có góc trên, đáy, ngang và phía ngón cái tại F42, 46, 50, 52, 54, 72, 95, 114. Ở F42 và F46 chỉ góc trên hiện ngai để tránh tựa che tay. Xem thêm `side042.png`, `1x.mp4` và `index.html`.

Tại F54, góc giữa các đoạn xương từ gốc ra đầu ngón, tính cả độ xòe, đơn vị độ.

| Ngón | Gốc | Giữa | Cuối |
|---|---:|---:|---:|
| Trỏ | 63,4 | 68,1 | 41,5 |
| Giữa | 59,4 | 61,8 | 36,3 |
| Áp út | 59,2 | 54,0 | 33,8 |
| Út | 54,0 | 52,2 | 29,9 |

Gốc ngón trỏ vượt khoảng gợi ý 3,4°. Kiểm riêng `curl.json` mỗi ¼ khung F50–54. Tích vô hướng của pháp tuyến hai mặt phẳng gập liên tiếp luôn dương, nhỏ nhất 0,416. Hai bên dùng dấu điều khiển đối xứng. Không thấy đốt giữa gập ngược. Ở F54 ngón cái vẫn vươn trên góc bo, ngón trỏ còn cách mặt sau khoảng 0,06 mm và ngón áp út lún khoảng 0,33 mm. Miệng ống tay còn loe.

Trong `audit.json`, 241 mẫu mỗi bên F54–114 cho khoảng cách có dấu từ da lòng tay −0,036 đến +0,239 mm, gốc ngón cái −0,172 đến +0,065 mm. Đo tại điểm đại diện, chưa chứng minh toàn bộ diện tì kín. Kiểm cũ theo tâm tam giác báo `lost` ở 240/241 mẫu Blender và 238/241 mẫu GLB. Ví dụ F54 phía X dương trong GLB có Y nhỏ nhất 18,007 mm so với mốc 18 mm. Vẫn có giao trên cạnh. Giữ cảnh báo trong `sub.json` và `glb-check.json`, kiểm thêm khoảng cách da từng ngón ở hai phía tựa.

Gập lớn nhất 28,0° tại F95 và xoắn 26,7° khi ghìm vượt ngưỡng cũ 15° và 5°. Bản dựng dùng ngưỡng cảnh báo 30° mỗi đại lượng. Chrome kiểm trục xương Hand, vẫn ghi góc theo hướng tới gốc ngón giữa 36,6° (trước giới hạn 25°). Cẳng tay còn xiên. Để tay với được, giảm độ vươn đặt trước ở F95 từ 35,5 xuống 32 mm và F114 từ 30,05 xuống 25,3 mm. Va chạm đầu giữa F94 và F95, tại F95 vùng trong khối cao 27,75–54,97 mm và thiên phải.

Đã xem ảnh Blender CLI và Chrome hai bên, trước, sau, chéo, trên, chân và tay. Chrome chạy xuôi ngược 1× và 0,25×, giải mã ảnh và phát hết H.264 115 khung 30 Hz không âm thanh. Đã kiểm glTF Validator, nhập lại, Ruff, Node, `--check-sync` và `--check-studies`. Chưa xem phát liên tục trong giao diện Blender, chưa chạy đòn Master hay toàn bộ Vua. Giữ khóa 3F/4D. Không phát sinh chi phí. Ngày 26/12/2026, chủ dự án duyệt kết quả hiện tại của bản thô r12 từ F0 đến F114, gồm tư thế tay và chuyển động. Giữ nguyên các giới hạn đã ghi. Probe55 chưa thay DEMO-04–08 của M2.

## Bước 2 · Lượt 2 theo điều chỉnh ADR-038

Mở `artifacts/6e/combat2/index.html`. Giữ nguyên GLB r12. Bản này thay cách xử lý vướng cung của lượt đầu. Không chỉnh âm va chạm.

- Thử ±35°, ±50°, ±65° với độ cao 28°, 35°, 42°, giữ phía góc chơi. Dùng 31 tia tới Impact và 30 mẫu trên hai mặt hộp mục tiêu đứng. Ở F95 trong `avoid.jpg` góc 65° cao 42° để lộ chân khối, giữ cả ba quân và bóng. Dùng khối chắn rộng 58 mm cao 97 mm cho `fade.jpg` vì camera mới né được quân chắn tròn cũ. Chỉ quân chắn có độ đục 0,21. Tắt đổ bóng khi giảm độ đục, bật lại khi hiện đầy đủ.
- Lấy hộp người và ngai riêng mỗi ¼ khung cả lúc tiếp cận lẫn vung. Tạm ẩn từng quân phụ có hộp giao đường quét trong lượt diễn. Đây là kiểm bảo thủ, có thể ẩn dư. Không phân xử nước đi hoặc mô phỏng va chạm giữa các quân. `block.jpg` có một quân ẩn, hai quân còn lại giữ nguyên. Cả ba bố trí đều phát đúng một Impact. `restored.jpg` ghi hình F114 sau khi trả quân. Kiểm thêm bỏ qua, đặt lại, tắt điện ảnh và giảm chuyển động.
- `settle.jpg` F100 có bụi theo mép khối đang đổ. `roll.jpg` F108 có mảnh trên bàn. Tính quỹ đạo từ thời gian phát, một lần nảy, lăn giảm tốc rồi mờ. Kiểm mảnh đầu ở bước 0,05 khung từ F100 đến F108. Mảnh vẫn là mô phỏng thử, chưa va với quân khác. Probe55 còn giao sâu ở F95 như r12. Chưa kiểm mọi thế cờ, chưa mở M2.

## Chốt và dọn sau nghiệm thu

Đã chuyển 14.336 tệp thử và trung gian (2.168.684.895 byte) của riêng 6E vào Thùng rác, gồm khung trích và bảng so bản cũ. Không động đến phim nguồn. Kiểm lại 1.005 tệp của r8, r12 và combat2 theo `artifacts/6e/approved.json`. SHA-256 của danh sách là `21b743e82feb9755328d8815d12dfbc48bf7d94c4a2976b56dc9d2b3271a6324`.

Sau dọn, hai cảnh Blender mở đủ liên kết, Chrome đọc các bảng duyệt, phát ba bản và đặt lại combat2. ffprobe đọc đủ ba MP4. Ruff, Node và tám ca kiểm hợp đồng web qua. Không đưa tệp nhị phân, ảnh, phim hoặc dữ liệu tạm vào Git.
