# Mã M2 · Lưới runtime và vật liệu

Ngày 27/12/2026. Chủ dự án giao riêng VIS-03, VIS-06, ASSET-04, ASSET-07 và đo theo ADR-008. Codex dựng và tự rà soát trên nền `a21b507`, theo [ADR-039](../decisions/039-knight-runtime.md). Chủ dự án đã duyệt và chốt 48k cho Mã M2 ngày 27/12/2026. Chưa có lượt kiểm độc lập hay nghiệm thu toàn M2.

## Đóng mốc và dọn ngày 27/12/2026

Chủ dự án duyệt 48k và cả hai phe. Lệnh mặc định dựng riêng 48k, kiểm số tam giác từng lớp và chặn đóng gói sai khóa. Đã dựng lại phần lưới từ Master, khớp 12 lớp. Không bake lại ảnh ở lượt đóng. Sau khi dọn, đã mở lại BLEND, phát Crimson trong Chrome, kiểm GLB, manifest, ảnh nhúng, 8/8 bài Node, Ruff và 243/243 tệp r12.

Chuyển 361 tệp thử và trung gian (896.443.592 byte) vào Thùng rác, gồm Master tạm budget-base, các bản thử, gói 24k và 36k cùng bản sao GLB đo tải. Giữ gói 48k, số đo và ảnh kiểm. Kết quả lịch sử 24k, 36k nằm trong `r6/evidence/24` và `r6/evidence/36`, gồm `metrics-results.json`, `soak-results.json` và lượt đầu 36k ở `initial.json`. Danh sách 137 tệp còn lại tại `artifacts/knight-runtime/approved.json` có SHA-256 `847a0d839d8fd425bd3d52daaffc147c8000e4eddad22a53fab8c9d8dd943094`. Chưa mở mốc tiếp theo.

## Tệp và cách xem

Chạy [lệnh dựng](../../README.md#knight-runtime) từ gốc kho. Lượt này dùng `budget-base` và `r6`. Mở `artifacts/knight-runtime/r6/48/index.html`. Các số đo 24k và 36k bên dưới là đối chứng lịch sử. Chọn **Gương mặt**, **Đầu ngựa**, **Tay nắm quai khiên**, **Gối và bàn đạp** rồi chuyển hai phe. Ô **Normal map** cho thấy phần nét chạm được bù bằng pháp tuyến. Phóng to để kiểm biên. Bản GLB 48 nằm ở `48/knight.glb`, trang ngoại tuyến ở `48/index.html`.

- **VIS-06 và T-19.** Nguồn M3B `m3b/centered/knight.blend` và ngựa mẫu `Downloads/horse.glb` do chủ dự án cung cấp, SHA-256 ghi trong [hồ sơ](../../assets/characters/knight/runtime.json). Dựng lại theo [hình thể](knight-form.md), [rig](knight-rig.md) và [r12](knight-motion.md). Đã kiểm 243/243 tệp duyệt r12. Không dùng GLB tĩnh hay phim làm đầu vào. Đối chiếu hai tài liệu gốc đúng dấu [hồ sơ nền](foundation.md), quy tắc rig, bản xuất và QA. Chỉ xử lý tại máy, 0 credit, chưa xác nhận quyền phân phối.
- **ASSET-04.** Giữ K01 F0–48, K02 F0–87, K03 F0–84, K04 F0–92, K05 F0–87, Mane_Toss F0–66. Ghi giây, khung, tư thế hai đầu, chuyển gốc, lặp và marker trong `manifest.json` của từng mức. K03 tiến 60 mm, K04 quay 180° đến F54. Dấu Study chỉ phục vụ soi tư thế. Chưa có Impact hay sự kiện ăn quân.
- **ASSET-07.** Mỗi bản xuất có 12 mesh, một skin 42 xương, KnightRoot, nhiều nhất bốn trọng số mỗi đỉnh. Validator 2.0.0-dev.3.10 báo 0 lỗi, 0 cảnh báo cả ba mức. Kiểm ảnh nhúng, kích thước, UV, tangent, kênh nhám G, so texel với PNG ngoài. Blender đóng gói lại PNG nhám nên so giá trị G sau giải mã. Hai ảnh còn lại khớp nội dung. `raw.json`, `uv.json`, `preview.json`, `validator.json` và `motion.json` lưu số đo và dấu từng khâu.
- **VIS-03.** Bản dựng dùng chung một atlas cho cả 12 phần. Base color sRGB 1K, pháp tuyến tiếp tuyến 2K, độ nhám tuyến tính 1K khoảng 0,56–0,90, metallic 0. Vân theo không gian gắn xương, mòn sáng và bớt nhám trên gờ, sẫm hơn trong hõm. Cùng một bộ ảnh cho cả hai phe. Ước tính 32 MiB nếu lưu ba ảnh ở RGBA8 với chuỗi mip đầy đủ, chưa gồm lưới, xương, bộ đệm khung và bản giải mã CPU. Đây không phải số VRAM đo trực tiếp.

## So hình học

Khoảng cách tính bằng mm từ đỉnh lấy mẫu đều theo thứ tự của từng lưới Master tới mặt gần nhất cùng lớp ở tư thế gắn xương. Đây là p99 một chiều trên mẫu. Không suy ra mọi điểm đều có sai số dưới p99. Số đỉnh tính sau tách UV và pháp tuyến trong GLB.

| Mức | Tam giác | Đỉnh | Byte GLB | Ngựa | Kỵ sĩ | Yên | Giáo | Khiên |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 24k | 24.000 | 23.168 | 6.749.888 | 0,0546 | 0,0592 | 0,1179 | 0,0824 | 0,0477 |
| 36k | 35.998 | 31.981 | 7.320.704 | 0,0363 | 0,0396 | 0,0764 | 0,0613 | 0,0477 |
| 48k | 48.000 | 40.441 | 7.996.864 | 0,0293 | 0,0295 | 0,0576 | 0,0407 | 0,0477 |

Bản xem tĩnh có 1.137.261 tam giác. Đối chứng chuyển động r12 có 1.161.083 tam giác, 38.027.708 byte. Master có 4.862.759 tam giác. Bản 48k giảm 95,9% tam giác và 79,0% byte so với GLB r12, tính cả ảnh mới và sáu clip.

### Các lỗi đã xử lý

1. Giảm trực tiếp lưới hàng triệu mặt tốn bộ nhớ và thời gian. Bước thô dùng MeshoptSimplifier đi kèm Three.js. Xử lý cặp mặt gập trùng, tứ diện thừa trên một cạnh và cạnh rời ở mép tay áo. Kiểm cạnh sau giảm. Hai ống tay có biên hở từ nguồn.
2. Chia khiên theo phần trăm ở lượt r5 làm mất tì ngón ở 24k và chạm tay áo trái. Thử riêng các mức 3.000–40.000. Giữ 3.000 cho cả ba bản, tăng tỉ phần yên, kiểm lại từng cặp. Không thay vị trí tay hoặc nới ngoại lệ.
3. Lượt UV đầu trên 48k có 5.415 mẫu trùng ở yên và một tangent bằng 0 trên ngựa. Tách và chiếu lại mặt có giao diện tích UV, tách pháp tuyến tại góc có tiếp tuyến triệt tiêu. Kiểm lại bằng trục phân tách trong từng lưới, đóng gói chung cách biên 4 px ở 2K. Vùng có mẫu trực tiếp chiếm khoảng 35% atlas, phần còn lại được điền từ mẫu gần nhất để giảm lem mip. 48k còn một tâm texel được lấy hai lần ở ngựa, không phát hiện cặp mặt chồng diện tích qua phép thử. Mật độ chưa tối ưu.

## Tư thế và tự kiểm

- Đã mở lại từng `preview.blend` và nhập lại từng GLB trong Blender. So với `artifacts/knight-motion/r12/mastercheck/report.json` ở 24 tư thế, độ lệch lớn nhất giữa các đầu xương là 0 mm trong BLEND, 0,000078 mm trong GLB. Đủ 10 cặp tì, không có cặp ngoài danh sách trong `previewcheck` và `glbcheck`. Ở BLEND cả ba mức, không thấy hai móng cùng cặp cắt nhau ở 185 mẫu K04 và 57 mẫu K05, giáo không cắt vạt khi xoay K04. 169 mẫu K03 còn dư tối thiểu 0,839 mm ở F50,5 trên 48k so đỉnh cọc thử 12 mm.
- Three.js kiểm 934 mẫu mỗi mức. 20 điểm trong không gian tựa dịch dưới 0,000033 mm. Trượt gốc móng trụ tối đa theo phép đo r12 là 0,01054 mm, không tính móng đang cào. Lún sàn lớn nhất trong các mẫu 48k là 0,141 mm. Giữ đường cong và độ lún cục bộ, không bù từng clip. Xem `qa.json` ở gốc lượt.
- Blender Workbench F0 có trước, sau, hai bên, hai góc chéo, mặt dưới, dưới vạt, cận gối, tay áo, tay giữ giáo và khiên, ẩn ngựa, riêng kỵ sĩ và riêng ngựa. Cycles hai phe K01 F0, K02 F31, K03 F21, K04 F60, K05 F53. Xem thư mục `blender/`. Khung Cycles đầu 48k cắt sát mũi giáo khi chồm, đã nới khung trong lệnh tái tạo.
- Chrome mở trang nhúng, chọn hai phe, 19 góc mỗi phe, ẩn hiện lớp, đổi tốc độ ±1× và ±0,25×, tải lại và thử 390×844. Xem `chrome/`, gồm K01 F0/12/19, K02 F17/31/66, K03 F21/35/43, K04 F32/60/74, K05 F48/53/64 và Mane_Toss F8/25/36. Bộ kiểm xác nhận khung đổi khi phát. Tự xem theo ảnh, chưa quan sát bằng mắt trọn mọi chuyển tiếp liên tục hai chiều ở mọi tốc độ trong cả hai ứng dụng.
- Ở cùng góc mặt, 24k còn cạnh gãy trên đỉnh mũ và môi, 36k và 48k tròn hơn. Tắt pháp tuyến làm mờ mí mắt và băng mũ. Bờm, khoen, sống giáo và viền hông yên còn đọc được. Vệt dọc khiên có sẵn ở ảnh đối chứng `artifacts/knight/r3/chrome/45.png`. Lòng tay khép quanh cán và quai, lòng giày tì bàn đạp, hông ép yên. Giữ lớp chồng ở giáp eo, tay áo với thân và giáp với yên. Chưa loại trừ mọi tự giao bên trong một lưới, răng cưa ở đường chạm mảnh hoặc lem mip khi thu rất nhỏ. Đây là giới hạn tự kiểm trước khi chủ dự án duyệt.

## Tải và bộ nhớ theo ADR-008

Windows, i7-1255U, Intel UHD qua ANGLE D3D11, RAM 8 GB, Blender 5.3.0, Python 3.14.2, Node 24.22.3, Three.js 0.187.0, Vite 7.3.8, Playwright Core 1.65.2, Chrome 159.0.8154.113. Phép đo ở `metrics/results.json` và ảnh cùng thư mục mỗi mức. Mỗi cảnh khởi động 35 khung rồi đo 2 × 120 khung, truy vấn GPU mỗi 5 khung. Số ms đã làm tròn. Tải cục bộ qua 127.0.0.1, tắt bộ nhớ đệm HTTP. Thử 404 và tải lại. Có biến thiên theo tải nền, không dùng chênh vài phần mười ms để xếp hạng lưới.

Hậu 20k đúng khóa 3B.5 và Mã K02 có hai mixer. Phát theo phần trăm hai clip để tạo tải. Toàn bàn có thêm ba Mã nghỉ, Hậu đối diện tĩnh và bốn loại tĩnh từ bài 3B.5. Vừa dùng 1.152 × 648, bóng 1.024. Thấp dùng 960 × 540 không bóng đổ. Không FXAA, vỡ, luật hoặc ghép đòn d6e5. Lượt đầu 36k khi máy còn dựng khác có p95 33,6 ms với bốn rig Mã (`36/budget`). Đã sửa màu hàng Tốt trong bài đo và chạy lại cả ba mức cùng quy trình, có thêm phương án ghép ba Mã nghỉ.

| Mức và cảnh | FPS | p50 / p95 / max | CPU p95 | GPU p95 | Lượt vẽ | Heap cuối MiB |
|---|---:|---|---:|---:|---:|---:|
| 24k cặp | 60,0 | 16,7 / 17,1 / 17,4 | 8,2 | 5,94 | 43 | 37,4 |
| 36k cặp | 59,5 | 16,7 / 17,0 / 33,7 | 7,3 | 5,79 | 43 | 38,9 |
| 48k cặp | 60,0 | 16,7 / 17,1 / 17,4 | 9,5 | 7,12 | 43 | 41,2 |
| 24k bàn, bốn rig Mã | 60,0 | 16,7 / 17,1 / 17,4 | 12,5 | 10,13 | 125 | 74,4 |
| 36k bàn, bốn rig Mã | 60,0 | 16,7 / 17,0 / 17,3 | 10,5 | 9,80 | 125 | 78,6 |
| 48k bàn, bốn rig Mã | 60,0 | 16,6 / 17,1 / 17,5 | 9,4 | 10,84 | 125 | 82,3 |
| 24k bàn, ghép nghỉ | 60,0 | 16,7 / 17,0 / 17,2 | 6,7 | 7,87 | 55 | 111,3 |
| 36k bàn, ghép nghỉ | 59,0 | 16,7 / 17,1 / 33,8 | 6,9 | 8,36 | 55 | 122,4 |
| 48k bàn, ghép nghỉ | 60,0 | 16,7 / 16,9 / 17,2 | 5,7 | 7,66 | 55 | 125,5 |
| 24k bàn, ghép nghỉ, Thấp | 60,0 | 16,7 / 17,0 / 17,2 | 3,3 | 3,58 | 28 | 57,9 |
| 36k bàn, ghép nghỉ, Thấp | 60,0 | 16,7 / 17,0 / 17,1 | 2,9 | 4,58 | 28 | 63,4 |
| 48k bàn, ghép nghỉ, Thấp | 60,0 | 16,7 / 16,9 / 17,1 | 3,2 | 4,54 | 28 | 70,9 |

Trong cảnh cặp 24/36/48k, tải riêng GLB Mã 100/77/130 ms, phân tích 123/115/133 ms. Thời gian tới lần gửi vẽ đầu cho cả cảnh 1.461/1.397/1.455 ms. Ở 48k toàn bàn Vừa ghép nghỉ, tải 87 ms, phân tích 105 ms, sẵn sàng 551 ms. 378.864 tam giác ở lượt màu, 756.960 tính cả lượt bóng. Ghép nghỉ giảm lệnh và thời gian GPU nhưng cần thêm bản hình học và bộ nhớ tạm. Heap tức thời có thể thay đổi theo thời điểm thu gom rác.

### Lượt dài

Đo lại toàn bàn Vừa ghép nghỉ 15 × 120 khung ở từng mức, xem `soak/results.json`. Cả 16 lần ghi trong mỗi lượt đều giữ 28 geometry và 16 texture. Tại 48k, heap cuối còn 49,6 MiB.

| Mức | FPS | p95 | Max | Khung trên 50 ms | GPU p95 |
|---|---:|---:|---:|---:|---:|
| 24k | 59,2 | 17,1 | 166,7 | 3 | 10,87 |
| 36k | 60,0 | 17,0 | 17,8 | 0 | 8,22 |
| 48k | 58,1 | 17,2 | 99,5 | 1 | 22,21 |

**Chọn 48k cho gói M2 ưu tiên cảnh cận.** 36k có dư địa tốt hơn ở lượt dài trên máy này. Nếu ưu tiên giữ 60 FPS, thử 36k trước khi giảm chất lượng bóng. Chưa chứng minh nguyên nhân khung chậm, độ ổn định qua ván dài hoặc ngưỡng LOD. Cần đo lại khi có đủ quân và cảnh M2, M3 thật. Chưa bật tự chuyển lưới.

### Bàn giao

Đã kiểm Ruff, 8/8 bài Node, build, Validator, nhập lại, Chrome ngoại tuyến và máy chủ cục bộ. Sau khi tách hàm lấy mẫu dùng chung, chạy lại trên GLB r12 và so chuỗi JSON kết quả khớp toàn bộ với biên bản r12. Lệnh `--verify` khớp khóa 48k. Vite vẫn cảnh báo bundle trình xem chung khoảng 653 kB. Thời gian từ đọc kho đến kiểm cuối khoảng nửa giờ theo đồng hồ máy, gồm dựng lại, dò lỗi và đo. Chưa có giờ công duyệt của chủ dự án. Giữ chứng cứ ngoài Git, không ghi đè khóa Hậu 3F, Vua 4D, r12 hoặc xuất sang game-ready.
