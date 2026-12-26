# Mã M2 · Chuyển động ngựa và kỵ sĩ

Ngày 27/12/2026, chủ dự án duyệt và đóng sáu chuyển động Mã cho M2 ở r11. Codex thực hiện và tự kiểm từ `2c7f01c` theo [ADR-032](../decisions/032-animation-workflow.md), [quy trình chuyển động](../ANIMATION.md) và [QA](../QA.md). Phần thử của ASSET-03, ASSET-07, ANIM-02, ANIM-05, ANIM-06, RISK-04 và T-19. Chưa có đánh giá độc lập. M2 chưa nghiệm thu và chưa mở mốc tiếp theo.

<a id="r11"></a>

## R11 · Quán tính người cưỡi, xoay đá và giáng móng

Bản chốt duy nhất của lượt chuyển động nằm ở `artifacts/knight-motion/r11/`. Giữ nguyên bản tĩnh và rig đã duyệt riêng, nguồn M3B, khóa Hậu, Vua và 6E. Chi phí dịch vụ 0. Video được xử lý tại máy.

Mở `artifacts/knight-motion/r11/review.mp4` để xem bốn đoạn ở 1× và 0,25×. Mã r11 ở phải. K02 ghép video theo pha vì nhịp phát khác nhau. K04 ghép một khung video cho một khung đích. K03 và K05 so cùng khung với r7. Mở `index.html` để so tương tác với `horse.glb`. Phim `compare.mp4` cũng dùng ngựa GLB. Trang so xoay hướng hiển thị mẫu theo Mã ở K04. [Lệnh dựng](../../README.md#knight-motion) dùng tên lượt mới. Mở `master.blend` hoặc `preview.blend` để chỉnh Action. Bản xuất là `knight.glb`.

### Phân tích video

Số khung tính từ 0. Xem các pha toàn cảnh rồi đọc dày các đoạn chuyển lực bằng OpenCV và FFmpeg tại máy. Chỉ dùng nội bộ theo yêu cầu của chủ dự án, chưa xác nhận quyền phổ biến. Không lấy âm thanh.

- `14019371-hd_1080_1920_50fps.mp4` có 760 khung, 50 fps, 720 × 1280. SHA-256 `7c2e069279be887108187bfac9e2cbd08f409ff9357eea603a0a304544958ad3`. F0–56, tay thu về khi ngực ngựa nâng lên. F79–133, thân ngựa nghiêng nhanh hơn người, gối người gập và hông bám yên. F133–174, vai người ở sau hông, đầu vẫn hướng trước. F190–242, vai đi qua phương đứng khi ngựa còn đang chồm, khuỷu tay mở theo cổ. F250–290, đầu hạ và ngực tiếp tục đi về trước khi thân ngựa đã hạ. F300–350, vai và đầu trở về dần. Lần chồm thấp hơn ở F430–625 có biên độ bù nhỏ hơn. Không lấy tốc độ phát của video dọc làm tốc độ thời gian thực của Mã.
- `Video Project 2.mp4` có 139 khung, 30 fps, 1920 × 1080. SHA-256 `8587c5bfe5c0d484c519c6bd57eea130d4dd07094b8dac3d051cf00f5f4f2853`. Ngựa nâu bên phải. Đã soi từng khung F14–53 và F74–97. F10–18, cổ đổi hướng, một chân sau nhấc rồi bước vào, chân trước gần giữ chỗ. F19–30, mông đi ngang, hai chân sau lần lượt vượt nhau theo hình chiếu, đuôi còn văng sang phải. F34–40, hậu thân gần chính diện máy, hai chân sau tách ra, đuôi quét qua giữa. F41–55, vai hiện về bên phải, hông đi trước khi đuôi văng trái. F56–73, chân trước nhấc rồi đặt để đỡ, chân sau thu dưới thân. F74–80, cổ vươn, gốc đuôi nhấc, hai gót cùng lên. F82–88, hai chân sau bật ra, một chân hơi dẫn. F90–98, chân hạ, đuôi còn vút lên. Sau F102 ngựa đi tiếp. Chọn F10–102, giữ kết thúc tại chỗ cho quân cờ.

<a id="clips"></a>

### Sáu Action đã duyệt

| Clip, khung 30 Hz | Thay đổi và cách kiểm |
|---|---|
| K01_Paw_Ground F0–48 | Hai lần cào bằng móng trước trái, cúi đầu và đánh đuôi. Móng cào quét trên sàn có chủ ý. |
| K02_Rear F0–87 | Giữ ngựa chồm theo Rear. Hông tựa yên, cột sống bù chuyển động, đầu cúi sau vai, cẳng tay nhường theo đà. Ở F31, F51, F66, F74, trục từ Spine tới Neck lần lượt ngả sau 28,4°, nghiêng trước 0,4°, 15,2° rồi hồi về sau 3,0°. Tại F66 r7 nghiêng trước 2,4°. |
| K03_Fence_Jump F0–84 | Giữ quãng tiến 60 mm. Vai lao theo cú bật, thu lại trước lúc nhận tải rồi chúi thêm sau khi móng trước xuống. Độ nghiêng trước F29, F38, F43 lần lượt 16,8°, 12,8° và 22,0°. F52 ngả sau 2,5°. |
| K04_Kick F0–92 | Đổi chiều xoay để lưng ngựa đi qua góc máy như phim. F0–54 xoay phải theo cung, giảm từ 3,2 xuống 1,8 giây. Cổ dẫn, chân ngoài bước rộng, từng móng neo theo mặt bàn, đuôi theo trễ. Dùng Turn_Left F34–129 đã tách hướng cho chuyển động phụ, Kick F1–39 từ F54. Kỵ sĩ xoay vai và nghiêng ngang, tay giáo tránh giáp eo. F74 trùng video F84, người nghiêng trước 19,0°, F84 ngả sau 7,7°. |
| K05_Rear F0–87 | Dựa trên Rear. F47–48 thu cả hai gối, F49–53 đẩy thẳng hai móng, F54–57 quét xuống, sau đó gập lại, tiếp đất và nhận tải. Gốc móng trái ở 11,0 mm trước gốc quân tại F47 và 35,5 mm tại F53, so với 21,8 mm ở r7 F53. Cổ chân hai bên lệch nhịp 0,45 khung. Không có quân đối phương trong cảnh. |
| Mane_Toss F0–66 | Hất đầu, lắc cổ qua hai phía và giảm dần biên độ. Bờm liền cổ. |

<a id="limits"></a>

### Giới hạn

Đo độ nghiêng qua hình chiếu dọc trục ngựa của đoạn Spine–Neck so với phương đứng. Đây là góc rig đích. Video đầu không có cú vượt rào hay cú đá hậu, video thứ hai không có người cưỡi. Suy ra pha bù người cho K03–K05 từ chuyển động yên và diễn xuất ở video đầu. Từ một góc máy không xác định chính xác mọi góc khớp, tải trọng hoặc chân bị che. Tỉ lệ, đuôi liền khối, bước chân và cách hồi phục của tượng khác ngựa thật. Chưa kết luận khớp 100%.

## Nguồn và phương pháp

- Ngựa do chủ dự án cung cấp, `Downloads/horse.glb`, SHA-256 `8b40c54a8d692fac70c62854c2d6048daa2ab28a134318f6569fba749c71c73a`. Có 56 xương, 22 Action, không có kỵ sĩ, không có clip giáng móng riêng. Chỉ dùng nội bộ. Trang HTML chứa bản mẫu. Chưa xác nhận quyền phân phối. Công cụ cục bộ, 0 credit dịch vụ.
- Mã từ `m3b/centered/knight.blend` đã kiểm dấu, SHA-256 `96177fd6fe0df7c7ec85498e84529405fd4544ab741d77b667026fd2eb7ae27c`. Đối chiếu *tài liệu thêm.md* §4.5 và nhóm Quadruped, *tài liệu.md* §4.5. Giữ 12 lưới, Master 4.862.759 và bản xem 1.161.083 tam giác. Đây là số đo của r11. [Biên bản rig](knight-rig.md) giữ số liệu tại thời điểm chốt riêng mốc đó.
- [Lệnh Blender](../../blender/tools/animate_knight.py) dựng từ nguồn. Bản duyệt dùng hai cảnh trung gian chưa có Action, dựng từ M3B và kiểm SHA-256 trước khi tạo chuyển động. Lệnh dựng lại đi thẳng từ M3B, không phụ thuộc hai cảnh tạm. Không lấy kết quả QA hoặc mô hình mẫu thay nguồn hình thể.
- [Chuyển rig](../../blender/characters/knight/motion.py) lấy khung gốc theo tên và thời điểm thực. Blender dùng mét, Z lên, trước −Y. Đo bằng mm. Tỉ lệ chuyển hông 26 mm cho một đơn vị mẫu dựa trên trục hông tới gốc cổ. Dùng hướng trục này cho thân và chênh lệch xoay so với bind cho đầu. Điều chỉnh riêng chiều bước, độ nhấc và góc móng theo chiều dài chân và thể tích tượng. Khớp gáy và hai đoạn đuôi mới đưa số xương biến dạng lên 42. Điều khiển chân IK không xuất. Đạo cụ đi cùng hai bàn tay, giáp eo theo hông, yên và bàn đạp đi cùng thân ngựa. Hai bàn chân người giữ tư thế cưỡi. Không có ngón tách rời, mô phỏng đai treo hoặc tóc rời.
- Chỉ `KnightRoot` tiến và quay. Đặt rào thử ngang tại 30 mm, thanh cao đến 10 mm, cọc 12 mm. Khi so, ngựa mẫu vẫn nhảy tại chỗ, được đặt giữa khung. Trong K04 trình xem xoay hướng của mẫu theo pha để so cú đá. `Turn_Left` gốc không tự quay đủ nửa vòng. Ba clip K01, K02 và Mane_Toss tự lặp. Đầu cuối K05 cũng về cùng dáng. K03 và K04 chỉ phát một lượt theo mặc định.

### Sửa lỗi và tự kiểm

Môi trường cục bộ gồm Blender 5.3.0, Python 3.14.2, Three.js 0.187.0, Node 24.22.3 và Chrome 159.0.8154.113. Giữ các ca kiểm chân trụ, nối vòng, tiếp xúc và độ trễ của người cưỡi. Các lần thử trước chỉ ghi lại để truy nguyên lỗi.

- r8, gốc hai móng sau cách nhau chỉ 0,91 mm ở K04 F15, cán giáo giao giáp eo tại F10, 14, 19 và 26. Đổi chỗ đặt chân, hướng tay, biên độ đuôi và tầm đạp. r9 hết giao giáo trong các mẫu đã soi, còn trượt chân gần 1 mm ở cuối vòng. r10 giữ chân theo mặt bàn tới khi thân bắt kịp. Thử kiểm riêng bề mặt dưới 10 mm theo dáng nghỉ phát hiện hai móng trước giao nhau K04 F37,5–40. r11 đổi thời điểm và độ rộng bước, chỉnh đuôi và độ trễ đầu người.
- [Kiểm bề mặt](../../blender/tools/check_knight_motion.py) tách nhóm tam giác của bốn móng theo tư thế gốc. Preview r11 có 185 mẫu K04 F0–92 và 57 mẫu K05 F41–69 cách nửa khung. Không thấy giao trái–phải trong từng cặp trước, sau hoặc giữa cán giáo và giáp eo trong K04 (`previewcheck/hooves.json`). Đây là kiểm cục bộ, chưa loại trừ mọi tự giao. F63 K05 cả hai đế trước về sàn.
- Tại 24 tư thế của từng bản Master, Preview và GLB nhập lại, cả 10 cặp tì và 4 cặp chồng lớp đều hiện diện. Không có cặp ngoài danh sách. [Đối chiếu xương](../../web-preview/tests/knight-transfer.mjs) trong `transfer.json` cho sai số vị trí lớn nhất tương ứng 0,004569, 0,000076 và 0,000031 mm khi so với Three.js. 416 khung đối ứng GLB nguồn giữ mức lệch góc tối đa 0,164° cho đầu và 0,031° cho trục thân ngựa. Không tính 54 khung xoay mới vào hai số này. Ở K04 F27, gốc quân đã quay phải 90,06°. K05 F53, gốc hai móng trước vươn 35,50 và 34,94 mm trước gốc quân.
- [Kiểm GLB](../../web-preview/scripts/knight-motion.mjs) có 934 mẫu cách nửa khung. Trượt gốc móng trụ lớn nhất theo khoảng ở K04 là 0,00661 mm, ở K05 là 0,01209 mm. K04 F63,5 đế lún 0,151 mm, K03 F23,5 lún 0,141 mm. Các giá trị lún là sai số còn lại khi nội suy. Khoảng dư nhỏ nhất so đỉnh cọc 12 mm ở K03 là 0,745 mm tại F50,5. 20 điểm đo tì dịch dưới 0,000033 mm trong hệ liên quan. K01 và Mane_Toss có dữ liệu thời gian và giá trị của 126 kênh mỗi clip giống r7 theo từng byte (`idle.json`).
- Đã xem ảnh trích `decoded.jpg` của `review.mp4` dài 59 giây và `six.jpg` của `compare.mp4` dài 470 khung. Đầu các đoạn K02, K03, K04, K05 trong phim duyệt lần lượt ở 0, 14,67, 28,83 và 44,33 giây. Phim duyệt lưu đối chiếu cùng góc với r7. Góc trái K04 F27 thấy hông hướng vào máy, đuôi trễ về phải, F38 thấy chân phân tách, F74 thấy hai chân sau duỗi. Góc chéo K05 F53 thấy cả hai đế hướng ra trước. So với video, đuôi tượng ngắn hơn, góc đầu và cách chống chân khi kết thúc cú xoay còn khác.
- Chrome đã ghi 93 ảnh, không có lỗi khi thử điều khiển, mở lại và khởi phát từ hai biên ở ±1×, ±0,25× (`chrome/result.json`). Ruff, 28 bài Python, kiểm cú pháp JavaScript, 8 bài Node và bản dựng web đều qua. glTF Validator ghi 0 lỗi và 0 cảnh báo. Vite vẫn cảnh báo gói web 653,27 kB. Chưa chạy lại các mốc Hậu, Vua vì không thay đổi phần dùng chung. Chưa ghép vào ván hoặc chuyển game-ready.
- Đã xem ảnh Chrome và Blender trước, trong và sau các pha nêu trên, gồm chính diện, hai bên, chéo, sau, từ trên và cận eo, giày, yên, giáo, quai khiên. Tại K02 F51, K03 F33, K04 F74 và K05 F53, đế giày còn trên bệ, yên bám lưng, hai tay giữ đạo cụ. Xem `chromepose.jpg`, `chromecontacts.jpg`, `previewposespose.jpg`, `previewposescontacts.jpg`, `isolated.jpg` và `master.jpg`. Phát trọn 24/24 lượt trong Chrome tới đúng biên ở ±1× và ±0,25× (`playback.json`). Phát liên tục do máy kiểm, phần xem trực tiếp dựa trên khung kết xuất và ảnh trích phim. Chưa xem liên tục mọi khung trong cả hai môi trường.

| Tệp r11 | SHA-256 |
|---|---|
| master.blend | `5b6e445a5bec6f55921e1029670cd1ea886bd5af857d7ca728a2744487ea70fd` |
| preview.blend | `ed3ef3f45afa74c0b1c01a23fe99e276f0b3486dd38bde141070c5ba8bd0e094` |
| knight.glb | `ed15656245724634523c23722b7c0b4321a19c04337f574d92d390a3b9e3ca21` |
| index.html | `aee1b2d22b0b25ba72a348262ec4668bc3b7e0f54f927061cab1c6eec4391b93` |
| review.mp4 | `158e4e56100b7f450cc84e1f2141c9a7743496bd69417fd28129ce64a644b689` |
| compare.mp4 | `3245b8471233b3d5a60b7d1f8eead907967347441c8bc8ebc1347efce2c6f1ed` |

## Chốt và dọn ngày 27/12/2026

Đã đối chiếu sáu tệp trên với SHA-256 trước khi dọn. [Lệnh kiểm bản chốt](../../README.md#knight-motion) dùng `artifacts/knight-motion/approved.json` gồm 239 tệp r11, tổng 322.720.789 byte. SHA-256 của chính danh sách là `cf80777bef26552c940d3e3f488095e8c9c6a9b3c138b157457caf0015441156`. Giữ danh sách và thư mục r11 cùng nhau ngoài Git. Không dùng kết quả QA làm đầu vào sản xuất.

Đã chuyển 5.931 tệp (2.709.991.883 byte) vào Thùng rác, gồm các bản v1–v3, r4–r10, cảnh trung gian, ảnh thử, khung dựng phim, bộ nhớ đệm và công cụ tạm của lượt này. Chỉ còn r11 và `approved.json` trong `artifacts/knight-motion/`. Các đoạn đối chiếu với r7 nằm sẵn trong phim duyệt r11 được giữ nguyên.

Sau khi dọn, 239/239 tệp khớp SHA-256 và không có tệp ngoài danh sách trong r11. Blender mở được cả hai cảnh và nhập lại GLB với đủ sáu động tác. Chrome chạy cả sáu động tác ngoại tuyến. FFmpeg giải mã hết hai phim. Kiểm định GLB không báo lỗi hay cảnh báo. Ruff và kiểm tra cú pháp bốn mô-đun JavaScript đều qua. Python đạt 28/28 bài kiểm, web đạt 8/8. Bản dựng web thành công, Vite vẫn cảnh báo kích thước gói 653,27 kB.

Đối chiếu các mốc trước cho thấy 102 tệp hình thể và 171 tệp rig khớp với hai danh sách `approved.json` trên máy. SHA-256 của chính hai danh sách khác số ghi trong [biên bản rig](knight-rig.md). Giữ nguyên cả hai danh sách và biên bản cũ.
