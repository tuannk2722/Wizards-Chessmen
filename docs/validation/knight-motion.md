# Mã M2 · Chuyển động ngựa và kỵ sĩ

Ngày 27/12/2026, chủ dự án duyệt và đóng sáu chuyển động Mã cho M2 ở r12 sau khi duyệt riêng tư thế kỵ sĩ. Codex tích hợp và tự kiểm từ `199c814` theo [ADR-032](../decisions/032-animation-workflow.md), [quy trình chuyển động](../ANIMATION.md) và [QA](../QA.md). Phần thử của ASSET-03, ASSET-07, ANIM-02, ANIM-05, ANIM-06, RISK-04 và T-19. Chưa có đánh giá độc lập. M2 chưa nghiệm thu và chưa mở mốc tiếp theo.

<a id="r12"></a>

## R12 · Kỵ sĩ khom sớm, thu tay và nhả theo đà

Bản chốt duy nhất ở `artifacts/knight-motion/r12/` thay r11. Giữ hình thể và rig đã duyệt riêng, nguồn M3B, khóa Hậu, Vua và phạm vi 6E. Chi phí dịch vụ 0. Chỉ xử lý tại máy.

- Mở `index.html` bằng Chrome để xem sáu clip, so với ngựa mẫu hoặc chuyển sang năm góc cận kỵ sĩ. Khi xem cận, máy quay đi theo hướng ngựa. Dấu cộng của góc thân trên chỉ hướng chúi về trước. Các lớp, xương, thanh tua nửa khung và phát ngược vẫn dùng được.
- `review.mp4` có 354 khung, 30 fps, 11,8 giây. K02 bắt đầu tại 0 giây, K03 tại 2,93 giây, K04 tại 5,77 giây và K05 tại 8,87 giây. `compare.mp4` có 470 khung, so cả sáu clip với `horse.glb`. Cả hai chỉ trình bày phiên bản hiện hành của quân Mã.
- [Lệnh dựng và kiểm](../../README.md#knight-motion) dùng tên lượt mới. Làm việc trên bản sao của `master.blend` hoặc `preview.blend`. Bản xem xuất `knight.glb`.

### Phân tích video

Số khung tính từ 0. Xem các pha toàn cảnh rồi đọc dày các đoạn chuyển lực bằng OpenCV và FFmpeg tại máy. Chỉ dùng nội bộ theo yêu cầu của chủ dự án, chưa xác nhận quyền phổ biến. Không lấy âm thanh.

- `14019371-hd_1080_1920_50fps.mp4` có 760 khung, 50 fps, 720 × 1280. SHA-256 `7c2e069279be887108187bfac9e2cbd08f409ff9357eea603a0a304544958ad3`. F0–56, tay thu về khi ngực ngựa nâng lên. F79–133, thân ngựa nghiêng nhanh hơn người, gối người gập và hông bám yên. F133–174, vai người ở sau hông, đầu vẫn hướng trước. F190–242, vai đi qua phương đứng khi ngựa còn đang chồm, khuỷu tay mở theo cổ. F250–290, đầu hạ và ngực tiếp tục đi về trước khi thân ngựa đã hạ. F300–350, vai và đầu trở về dần. Lần chồm thấp hơn ở F430–625 có biên độ bù nhỏ hơn. Không lấy tốc độ phát của video dọc làm tốc độ thời gian thực của Mã.
- Đọc thêm 16 khung tay gần máy và vai áo. Từ F0 đến F56 khoảng cách chiếu giảm từ khoảng 200 xuống 106 px. F195–273 mở từ 146 lên 228 px. Lần chồm thấp F425–680 cho thấy hai tay khác nhịp. Xem `evidence/landmarks.csv`, `rise-marked.jpg`, `recover-marked.jpg` và `short.jpg`. Các điểm đánh dấu thủ công chỉ dùng để đọc pha. Tượng vẫn nắm giáo và khiên. Gập khuỷu, giữ hông trên yên và ngực gập theo yên để diễn tả bám. Không suy ra độ khép ngang 3D từ khoảng cách pixel.
- `Video Project 2.mp4` có 139 khung, 30 fps, 1920 × 1080. SHA-256 `8587c5bfe5c0d484c519c6bd57eea130d4dd07094b8dac3d051cf00f5f4f2853`. Ngựa nâu bên phải. Đã soi từng khung F14–53 và F74–97. F10–18, cổ đổi hướng, một chân sau nhấc rồi bước vào, chân trước gần giữ chỗ. F19–30, mông đi ngang, hai chân sau lần lượt vượt nhau theo hình chiếu, đuôi còn văng sang phải. F34–40, hậu thân gần chính diện máy, hai chân sau tách ra, đuôi quét qua giữa. F41–55, vai hiện về bên phải, hông đi trước khi đuôi văng trái. F56–73, chân trước nhấc rồi đặt để đỡ, chân sau thu dưới thân. F74–80, cổ vươn, gốc đuôi nhấc, hai gót cùng lên. F82–88, hai chân sau bật ra, một chân hơi dẫn. F90–98, chân hạ, đuôi còn vút lên. Sau F102 ngựa đi tiếp. Chọn F10–102, giữ kết thúc tại chỗ cho quân cờ.

<a id="clips"></a>

### Sáu Action đã duyệt

| Clip, khung 30 Hz | Thay đổi và cách kiểm |
|---|---|
| K01_Paw_Ground F0–48 | Hai lần cào bằng móng trước trái, cúi đầu và đánh đuôi. Móng cào quét trên sàn có chủ ý. |
| K02_Rear F0–87 | Khom từ F6. F17 nghiêng trước 8,4°. F31 còn ngả sau 11,1°, hai khuỷu cách 20,5 mm thay cho 28,4° và 25,4 mm ở r11. F66 nghiêng trước 15,2°. F74 hai khuỷu mở lại 25,2 mm. |
| K03_Fence_Jump F0–84 | Giữ quãng tiến 60 mm. Bắt đầu khom từ F4, F21 nghiêng trước 1,8° thay cho ngả sau 12,9°. Khuỷu cách 20,4 mm. F43 chúi 22,2° khi nhận tải. F57 mở tay về 25,3 mm. |
| K04_Kick F0–92 | Xoay phải 180° trong F0–54. Hông đi trước đuôi. Dùng Turn_Left F34–129 đã tách hướng và Kick F1–39. Kỵ sĩ thu tay theo vòng xoay rồi ghì lần hai trước cú đá. F60 nghiêng trước 13,9°, khuỷu cách 20,0 mm. F74 giữ tay gọn, F91 nhả về 25,2 mm. |
| K05_Rear F0–87 | Cùng nhịp chuẩn bị với K02. F47–48 thu gối, F49–53 duỗi hai móng, F54–57 quét xuống và F63 chạm sàn. Giữ khuỷu đến sau nhịp giáng, F48 cách 20,7 mm, F53 cách 20,8 mm, F74 mở 25,2 mm. Không có quân đối phương trong cảnh. |
| Mane_Toss F0–66 | Hất đầu, lắc cổ qua hai phía và giảm dần biên độ. Bờm liền cổ. |

<a id="limits"></a>

### Giới hạn

Đo độ nghiêng qua hình chiếu dọc trục ngựa của đoạn Spine–Neck so với phương đứng. Đây là góc rig đích. Video đầu không có cú vượt rào hay cú đá hậu, video thứ hai không có người cưỡi. Suy ra pha bù người cho K03–K05 từ chuyển động yên và diễn xuất ở video đầu. Từ một góc máy không xác định chính xác mọi góc khớp, tải trọng hoặc chân bị che. Tỉ lệ, đuôi liền khối, bước chân và cách hồi phục của tượng khác ngựa thật. Chưa kết luận khớp 100%.

## Nguồn và phương pháp

- Ngựa do chủ dự án cung cấp, `Downloads/horse.glb`, SHA-256 `8b40c54a8d692fac70c62854c2d6048daa2ab28a134318f6569fba749c71c73a`. Có 56 xương, 22 Action, không có kỵ sĩ, không có clip giáng móng riêng. Chỉ dùng nội bộ. Trang HTML chứa bản mẫu. Chưa xác nhận quyền phân phối. Công cụ cục bộ, 0 credit dịch vụ.
- Mã từ `m3b/centered/knight.blend` đã kiểm dấu, SHA-256 `96177fd6fe0df7c7ec85498e84529405fd4544ab741d77b667026fd2eb7ae27c`. Đối chiếu *tài liệu thêm.md* §4.5 và nhóm Quadruped, *tài liệu.md* §4.5. Giữ 12 lưới, Master 4.862.759 và bản xem 1.161.083 tam giác. Số tam giác giữ nguyên từ r11. [Biên bản rig](knight-rig.md) giữ số liệu tại thời điểm chốt riêng mốc đó.
- [Lệnh Blender](../../blender/tools/animate_knight.py) dựng từ nguồn. Khi chốt đã dùng lại hình thể của Master r11 đã khóa, tính lại cả sáu Action bằng mã chính và ngựa nguồn, lưu riêng Master r12. Preview và GLB giữ từng byte của bản kỵ sĩ vừa duyệt sau khi đối chiếu đường cong. Lệnh dựng sạch đi thẳng từ M3B, không phụ thuộc bản thử hay r11. Không lấy kết quả QA hoặc mô hình mẫu thay nguồn hình thể.
- [Chuyển rig](../../blender/characters/knight/motion.py) lấy khung gốc theo tên và thời điểm thực. Blender dùng mét, Z lên, trước −Y. Đo bằng mm. Tỉ lệ chuyển hông 26 mm cho một đơn vị mẫu dựa trên trục hông tới gốc cổ. Dùng hướng trục này cho thân và chênh lệch xoay so với bind cho đầu. Điều chỉnh riêng chiều bước, độ nhấc và góc móng theo chiều dài chân và thể tích tượng. Khớp gáy và hai đoạn đuôi mới đưa số xương biến dạng lên 42. Điều khiển chân IK không xuất. Đạo cụ đi cùng hai bàn tay, giáp eo theo hông, yên và bàn đạp đi cùng thân ngựa. Hai bàn chân người giữ tư thế cưỡi. Không có ngón tách rời, mô phỏng đai treo hoặc tóc rời.
- Chỉ `KnightRoot` tiến và quay. Đặt rào thử ngang tại 30 mm, thanh cao đến 10 mm, cọc 12 mm. Khi so, ngựa mẫu vẫn nhảy tại chỗ, được đặt giữa khung. Trong K04 trình xem xoay hướng của mẫu theo pha để so cú đá. `Turn_Left` gốc không tự quay đủ nửa vòng. Ba clip K01, K02 và Mane_Toss tự lặp. Đầu cuối K05 cũng về cùng dáng. K03 và K04 chỉ phát một lượt theo mặc định.

### Đồng bộ và tự kiểm

Blender 5.3.0, Python 3.14.2, Three.js 0.187.0, Node 24.22.3 và Chrome 159.0.8154.113. Chuyển phần tạo tư thế vào bộ giải chính. Bỏ mã thay hàm lúc chạy và trang so thử. Nhịp thu tay trái trễ 0,85 khung, cẳng tay trễ 1,5 khung. Xoay khiên theo cẳng tay và chọn góc cổ tay phải riêng để cán giáo tránh giáp eo.

- Tính lại trên rig Preview bằng mã đã tích hợp cho 1.260 đường cong với 98.700 điểm khóa khớp tuyệt đối bản duyệt. So Master với Master r11 chỉ đổi 10 xương thân trên, đầu và hai tay ở K02–K05. Master và Preview có cùng kênh xoay. Độ khác vị trí lớn nhất theo một trục là 0,003564 mm trên chuỗi chân ngựa do hình học đế móng. Xem `sync.json`. So GLB từng kênh với r11 giữ ngựa, gốc quân, hông, chân, bàn đạp, yên, K01 và Mane_Toss. Số đo trước và sau ở `evidence/rider-comparison.json`.
- [Kiểm Blender](../../blender/tools/check_knight_motion.py) tại 24 tư thế cho mỗi bản Master, Preview và GLB nhập lại. Đủ 10 cặp tì và 4 cặp chồng lớp. Không phát hiện cặp ngoài danh sách. Kiểm móng ở 185 mẫu K04 và 57 mẫu K05, không thấy giao giữa hai móng cùng cặp. Khoảng dư nhỏ nhất so đỉnh cọc 12 mm ở K03 là 0,745 mm tại F50,5.
- Giữ kết quả kiểm chính Preview đã duyệt ở 704 mẫu K02–K05 cách nửa khung. Không phát hiện giao giáo với giáp eo hoặc ngựa, khiên với giáp eo, ngựa hoặc tay áo trái. Xem `evidence/rider-sweep.log` ghi định kỳ và khi có giao. Đây là kết quả trước tích hợp trên cùng tệp Preview.
- [Đối chiếu xương](../../web-preview/tests/knight-transfer.mjs) với Three.js có sai số lớn nhất lần lượt 0,004569 mm, 0,000076 mm và 0,000046 mm. Đã kiểm hồi quy pha khom sớm, khoảng cách từng khuỷu tới thân, khoảng cách hai khuỷu, hai cổ tay và pha nhả. So 416 khung ngựa nguồn lệch tối đa 0,164° ở đầu và 0,031° ở thân, không tính 54 khung quay mới.
- [Kiểm GLB](../../web-preview/scripts/knight-motion.mjs) gồm 934 mẫu. glTF Validator báo 0 lỗi và 0 cảnh báo. 20 điểm tì dịch dưới 0,000033 mm. Trượt gốc móng trụ theo khoảng tối đa 0,00661 mm ở K04 và 0,01209 mm ở K05. Sai số lún sàn khi nội suy còn 0,151 mm tại K04 F63,5 và 0,141 mm tại K03 F23,5.
- Tự xem ảnh Blender Master ở K02 F31, K03 F21, K04 F60 và K05 F53. Chrome xem cận K02 F51, K03 F35, K04 F60 và K05 F53. Có góc trước, sau, hai bên, chéo, cận khuỷu, nắm giáo, khiên, hông, yên, đáy và bàn đạp. Xem các bảng `master.jpg`, `around.jpg`, `rider.jpg`, `full.jpg` và `contacts.jpg` trong `evidence/`. Vai theo yên sớm hơn khi chồm. Ở pha chịu lực, khuỷu gọn và tay vẫn ôm đạo cụ. F32 K04 nhìn dọc thân ngựa, mũi giáo còn đi ngang một phần mặt theo hình chiếu. Có nếp ép tại khuỷu phải khi gập sâu. Chưa loại trừ mọi tự giao trong một lưới.
- [Kiểm Chrome](../../web-preview/tests/knight-motion.mjs) cho sáu clip ở ±1× và ±0,25×, đổi góc, ẩn lớp, hiện xương, đặt lại và tải lại. Thử khởi phát hai chiều từ hai biên, không đo tốc độ khung thực trên máy đích. Kiểm toàn bộ khung phim sau giải mã và tự xem ảnh trích ở `evidence/review.jpg`, `evidence/compare.jpg`. Ruff, 28 bài Python, kiểm cú pháp JavaScript, 8 bài Node và bản dựng web đều qua. Vite vẫn cảnh báo gói web 653,27 kB. Không đổi phần dùng chung hay chạy lại 3F, 4D.

### Chốt ngày 27/12/2026

Chủ dự án duyệt phiên bản kỵ sĩ riêng và yêu cầu đồng nhất, chỉ giữ một bản hoàn thiện. Lưu dấu đối chiếu 239 tệp r11 trong `evidence/r11-checksums.json`, SHA-256 `cf80777bef26552c940d3e3f488095e8c9c6a9b3c138b157457caf0015441156`. Các lần thử và tệp chuyển động bị thay thế được dọn sau khi xác minh. Nguồn và các khóa hình thể, rig độc lập giữ nguyên. Hai danh sách hình thể và rig trên máy khớp dữ liệu khi chốt r11 nhưng dấu của chính danh sách khác biên bản rig cũ. Không sửa hai danh sách đó.

| Tệp r12 | SHA-256 |
|---|---|
| master.blend | `0aa90548433abbd1820ea6aa7ae3600001fb929c73bb05efab96aae5fae2e2f5` |
| preview.blend | `94a30b50b99671fa13a47eca3c3ed5dd5ede5335c47df4aaae32fe875c3be639` |
| knight.glb | `474f829c220d775cfda0e02fe1c3960df0330ff2ac0b0d3ae8efaa0df3041424` |
| index.html | `91528bbe4a7aa68fafa58a052f5c197b29af26f35ef4eaddcf16450b058080a8` |
| review.mp4 | `6c79c865cbcf9a0c443134c140136c307be9c03be3e5c37a24c3799f046cdd1a` |
| compare.mp4 | `2ae4f01d5e2a5f251f6879865f29a0c123607cce36f8e874ea528fa69b93d16d` |

[Lệnh kiểm bản chốt](../../README.md#knight-motion) xác minh 243 tệp r12, tổng 327.498.442 byte. SHA-256 của danh sách `artifacts/knight-motion/approved.json` là `f40244424527d8f88c9fbd251642e8cacb0f452bf44b1c9f4cacf06a1f046d21`. Giữ danh sách cùng thư mục r12 ngoài Git. Đã chuyển vào Thùng rác 2.136 tệp (836.717.015 byte) thuộc r11, thư mục kỵ sĩ riêng, công cụ tạm, bản sao danh sách cũ và dữ liệu trung gian. Sau dọn chỉ còn r12 và `approved.json` trong thư mục chuyển động. Đã xác minh lại 243/243 tệp, mở đủ sáu clip ngoại tuyến, kiểm GLB nhúng trùng tệp duyệt và giải mã lại hai phim.
