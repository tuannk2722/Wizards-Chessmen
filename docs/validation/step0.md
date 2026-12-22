# Bước 0 · Nợ kỹ thuật sau 5E

Ngày 22/12/2026. [ADR-031](../decisions/031-technical-qa.md) ghi phạm vi chủ dự án đã chốt. Codex thực hiện và tự kiểm tra, chưa có đánh giá độc lập. Blender 5.3.0 (02f0899d78e3), Three.js 0.187.0, Chrome 159.0.8154.113, Windows. Không dùng dịch vụ trả phí. Tệp thử nằm trong `artifacts/step0` trừ khi ghi khác. Các đường dẫn bằng chứng cục bộ yêu cầu máy có dữ liệu tương ứng.

## Đóng Bước 0 ngày 22/12/2026

Chủ dự án duyệt bản thử Vua 20k normal map 1K hiện có, giữ áo choàng mượt. Chốt Hậu với ngoại lệ tiếp xúc đã ghi cho bản thử, giữ nguyên phép kiểm ngoài vùng, hình thể, trọng số và chuyển động. Không đưa vào game-ready hoặc thay GLB chuẩn 4D. [ADR-031](../decisions/031-technical-qa.md) ghi quyết định. Các ghi chú chờ duyệt phía dưới mô tả trạng thái trước khi chốt.

Checkpoint cục bộ `step0-clean` trỏ đến `e4a55c46db3621b0e546e0f43008bb16558388e8`, đủ 87 tệp (+3.583/−1.862) trước khi dọn và tối ưu bổ sung. Git lưu văn bản theo LF trong index. Không chuyển đổi hàng loạt bản làm việc vì biên bản dựng cục bộ kiểm tra byte mã Front. Tag đánh dấu mã và tài liệu, dữ liệu lớn vẫn nằm ngoài Git. Chưa đẩy thay đổi mới lên remote.

### Bản thử Vua được duyệt

Dưới `artifacts/step0/normal/20`, đối chiếu SHA-256 để phân biệt với 4D. Không ghi đè các tệp này khi thử tiếp.

| Tệp | SHA-256 |
|---|---|
| motion.blend | `8a4512d968bf9070949e57a855ce9430abe09af359e2279edce486e38b5b6a0f` |
| motion.glb | `28fd902a02729158731bb04ef48f0c507cc2af25cc3df3fc3747bb8ae6da5494` |
| normal.png | `6b319681f13341bccb5022cc51f94a1ef262beb52efee3faf2b142ee24a2cf69` |
| index.html | `2da37f2c6550e528b57d7b8aafe4ca8110b2822cf2106d8a31d2bfd03d283c72` |

### Dọn sau duyệt

Từ 4.062,02 xuống 1.264,39 MiB trong `artifacts`, giảm ròng 2,73 GiB theo tổng kích thước tệp. Đã xóa 12.601 tệp (2.942.676.169 byte trước khi trừ biên bản và lượt đo mới). Trong đó `step0/clean-king` có 2.079 tệp, 1.044.533.746 byte. Hai nguồn và bảy GLB trùng bản chính theo SHA-256. Giữ riêng `step0/clean-king-browser.json`, `step0/king.log` và số đo. Các danh sách `step0/audit-*.csv` ghi 12.592 tệp còn lại ngoài chín bản trùng. Đã dọn cả 193 bản sao mã đối chiếu theo `cleanup.json`. Không còn thư mục `retired-scripts`.

Giữ đầu vào đang dùng, bản duyệt, ảnh và số đo chính của 4D, 5C–5D, mẫu thử và tệp chưa rõ nguồn. Đã bỏ các lượt ảnh bị thay thế, trang ghép cũ mất đầu vào, bản dựng sạch, mã sao chép có trong lịch sử Git, cache Ruff và 80 tệp pyc của Blender. Các đường dẫn tạm cũ có thể không còn. Duyệt tự động chặn xóa cả cây và dọn gộp với lý do “blocked by policy”. Chỉ dọn các nhóm tệp đã xác minh riêng. Còn 13 thư mục `__pycache__` rỗng vì thao tác xóa thư mục bị chặn.

Sau dọn kiểm tra lại 11 tệp theo khóa runtime và bài tập, 10 SHA của giai đoạn 5 và dữ liệu nhúng của chín gói JS. Chrome mở lại hai trang 5C–5D, normal map Vua, hai lựa chọn quân của trình phát clip và đủ 40 ảnh tại 10 góc của bảng 4D. Dữ liệu gốc 44 trường hợp của bảng 4D vẫn mở được. Ruff đạt 102 tệp, 8 kiểm thử Node đều qua.

### Kiểm tra bổ sung 4D

Trang đã dùng bốn nhóm InstancedMesh cho 28 quân phụ. Trong `king-runtime.js`, chỉ giữ tắt culling cho lưới biến dạng vì vùng bao ban đầu không bao trọn mọi tư thế. Đạo cụ cứng dùng culling mặc định. Với nguồn sáng cố định, chỉ yêu cầu cập nhật bản đồ bóng khi đổi khung chuyển động, kể cả khung đầu và khi tiếp tục. Khi tạm dừng không gửi lệnh vẽ mới trừ khi đổi góc hoặc kích thước. Bóng vẫn cập nhật liên tục khi hai rig chuyển động.

Đo bằng `node artifacts/step0/profile-4d.mjs <tên-lượt>`, cùng bàn 20k, Cao, cận, không hậu xử lý, 240 mẫu. Khi **ép vẽ lại cùng tư thế** 67,5, lượt vẽ giảm 49 → 26 và GPU p95 từ 16,92 xuống 6,07 ms. So bốn ảnh `before4d-*.png` và `after4d-*.png` tại khung này, SHA trùng nhau. Khi **đang chạy**, số lượt vẽ vẫn là 49 với 473.420 tam giác. Cặp đo trước/sau đạt 55,6/60,0 FPS, p95 33,1/17,2 ms. Không quy chênh lệch khi chuyển động cho việc lưu bóng.

Trong `artifacts/king-4d/step0-close-ab/measurements.json`, Cao tắt hậu xử lý đạt 60,0 FPS và p95 17,2 ms ở cả hai góc. Khi bật đạt 39,7 FPS ở góc gần, 38,5 ở góc rộng. Vừa đạt 59,8–60,0 FPS. Giữ mức Vừa là khuyến nghị.

Ở lượt 49 FPS trước đó (`step0-repeat`), làm tròn theo chu kỳ 16,67 ms cho 197 khoảng một chu kỳ, 40 khoảng hai, hai khoảng ba và một khoảng 183,1 ms. Dạng phân bố phù hợp với lỡ nhịp hiển thị. p95 thời gian gọi vẽ phía CPU là 24,5 ms, so với 11,6 ms ở lượt mới. GPU p95 lần lượt là 13,06 và 13,37 ms. Thời gian gọi vẽ có thể gồm chờ trình điều khiển. Không cộng hai phân vị vì các giai đoạn có thể chồng lấp và GPU chỉ lấy 48 mẫu. Chưa có trace compositor để khẳng định nguyên nhân hoặc bảo đảm 60 FPS.

Chrome chạy `node web-preview/tests/king-runtime.mjs step0-close --smoke` qua 16 trường hợp 16k gồm tạm dừng, đổi camera, tiếp tục, lỗi tải, tư thế ngồi và cầm kiếm. Thử lại chế độ `--ab` ở 20k. Tự kiểm tra bằng Codex, không thuê dịch vụ ngoài. Không dựng lại Blender ở lượt đóng vì không đổi rig hoặc bản xuất.

### Giới hạn để mở việc sau

Mẫu thử chỉ có đứng dậy, đi, rẽ trái và bốn kiểu chống má của Hậu. Chưa có ngồi lại, rẽ phải, thao tác ngai hoặc chiến đấu trong trình phát này. Trộn 0,22 giây chưa khóa chân. Định dạng JSON gzip đang dùng cần so tốc độ, dung lượng và sai số với phương án nhị phân trước khi đổi. Chưa xác nhận `toHex`, `fromBase64` và giải nén trên Safari hoặc WebView cũ. Quả cầu rơi tự do 50 mm mất khoảng 0,101 giây theo mô hình liên tục. Chuyển động thực còn phụ thuộc bước thời gian. Giữ quy mô thử nghiệm, chưa có luật cờ và chưa mở giai đoạn 6.

## Biên bản trước khi chốt

## 0 · Khôi phục và dọn thư mục

Đã đẩy đồng thời ba ref lên origin trước khi sửa và đối chiếu lại bằng `git ls-remote`. Bảng ghi commit đích sau khi giải tham chiếu tag.

| Ref | Commit |
|---|---|
| main | `8068c2dc5adc328c1b5c4a094307a08fe8ca88a6` |
| stage-4-stable | `c4645b307c16004ecb8b9ac1ae5cc6e1c4335a63` |
| stage-5-stable | `8e8907cf89a0d242064b2ea0b91e469948afcee1` |

Phạm vi sao lưu chỉ gồm nội dung Git của các ref này. Nguồn và kết quả bị bỏ qua cùng thay đổi sau đó trên máy không nằm trong lần đẩy.

Ba thư mục `king-clean-02`, `king-drape-clean2`, `king-4b-clean2` chứa bản sao mã Blender cũ. Đối chiếu lần lượt với 7e8641d, ac5430a và e6d39a4. Hệ thống xét duyệt tự động từ chối xóa nhóm bản sao với lý do “blocked by policy”. Đã chuyển riêng nội dung mã sang `retired-scripts/<tên lượt>`, đối chiếu lại 193 SHA-256 với `cleanup.json`. Sau khi chủ dự án chốt, đã dọn 972.700 byte này. Đối chiếu lịch sử bằng các commit trên.

## A · Mã nguồn và xuất GLB

- Chuyển hai cấu hình sang v2. Trình nạp kiểm tra tập trường, nguồn, lớp trùng, ghi đè, dữ liệu mở rộng của Hậu. Kiểm tra SHA đầu vào vẫn thuộc pipeline. Chạy lại catalog và kiểm tra manifest độc lập.
- Đếm tại main có 1.522 dòng trong `standing.py`. Còn 134 dòng. Năm tệp `front_surface`, `front_anatomy`, `front_garments`, `front_skin`, `front_review` tách dựng bề mặt, giải phẫu, trang phục, trọng số, kiểm tra. Đối chiếu AST giữ đủ 28 hàm cũ. Kiểm tra tên và dấu toàn bộ nhóm ở Python và Node. Gom phần chuẩn bị bản sao, máy chủ tệp và bộ vẽ bàn cờ. Tiếp tục giữ các điểm vào chuyên biệt để chạy lại các mốc cũ.
- Bộ xuất trước đây tháo cha quá sớm khiến Blender phải tìm armature theo tên. Giữ quan hệ đến khi xác định xong rig, sau đó tách trên cây xuất tạm. Thử đầu đổi thứ tự kênh morph. Đã phục hồi thứ tự duyệt, xuất lại 5C 20k và so với GLB gốc, khớp `f623143fd03870163d7f76895eb9124952e3ef14b33f442af49feae1aea0df23`, hết cảnh báo chọn theo tên. Xem `export2.log`, `exportA.log`, `exportB.log`. Kiểm tra lại khi nâng Blender vì hook phụ thuộc bộ xuất đi kèm.

## B · Độ tin cậy

### Dựng lại và so ngữ nghĩa

Kiểm tra nghiêm ngặt mặc định. Chỉ trong bản dựng QA riêng mới so theo quy tắc [ADR-031](../decisions/031-technical-qa.md). Với bản sao GLB ngai chỉ đổi tên trình tạo, QA chấp nhận sau khi xác thực SHA của chuẩn, kiểm tra trong kho từ chối. Ca thử tự động còn thay đổi tên node, nội dung ảnh, pháp tuyến, giá trị không hữu hạn và cắt cụt tệp.

| Ngai Vua | Đỉnh | Tam giác | SHA-256 |
|---|---:|---:|---|
| 4 luồng, chuẩn | 46.110 | 65.432 | `b896cf623eefbda36d3be204a635695f58e0ee2e90bf0c72199a838aa41d5581` |
| 1 luồng, dựng thử | 46.712 | 65.432 | `6067b357a26bed23944d1b9ff2e80baab96e490aa0b2530332976d7c517fbdb4` |

Nhập lại hai GLB, dùng BVH tìm điểm gần nhất trên bề mặt kia từ mỗi đỉnh và trọng tâm mỗi tam giác. Từ 4 sang 1 có 111.542 mẫu, p99 0,000911 mm và cực đại 0,039323 mm gần chân ngai. Chiều ngược có 112.144 mẫu, p99 0,000994 mm và cực đại 0,022429 mm. Đây là cận đo trên mẫu. Hai bề mặt và số phần tử UV khác nhau. Bộ so từ chối tại `accessors`. Xem `chair-distance.py`, `distance.log`. Giữ dựng Vua 4A một luồng và dựng lại ngai bốn luồng. Không coi cùng số tam giác là đủ. Chưa chứng minh độ lặp trên CPU hoặc Blender khác.

### Hồi quy tay nắm

Bài cũ đọc đồng hồ trong trang rồi đợi Playwright gửi lệnh dừng. Trong khoảng chờ, clip 120 khung tiếp tục chạy và quay vòng. Với trễ chủ động 440 ms, chiều thuận đi từ 119 đến 14, chiều ngược từ 0 đến 104. Trễ 680 ms cho 21 và 98. Không trễ cho 1 và 118, đều qua. Xem `probe.log`. Tái hiện được cơ chế sai, không có trace để quy chính xác từng lần lịch sử 11, 100, 111.

Đưa phát, lấy mẫu và dừng về cùng chu kỳ requestAnimationFrame. Từ thời gian từng khung tính vị trí kỳ vọng theo 30 fps, giới hạn 100 ms như trình phát. Kiểm sai số vòng tối đa một khung, cửa sổ kết thúc và trạng thái dừng. Giữ p95 riêng. Tám trường hợp 20k/Master, 1×/0,25× và hai chiều đều qua lúc máy bận lẫn trong bộ hồi quy. Xem `grip.log`, `queen-check.log`.

## C1 · Tải riêng mô hình và clip

Xác thực ba đầu vào 5D Vua, 5D Hậu, 5C Hậu 20k trước khi tách. Loại phần animation và vùng dữ liệu tương ứng. Đối chiếu cùng mô hình Hậu giữa 5C và 5D sau khi bỏ tên cảnh. Hai GLB qua glTF Validator với 0 lỗi và 0 cảnh báo. Track theo tên node, gồm xương và morph. Sau tối ưu, nén gzip và đọc lại, lấy mẫu mọi kênh ở từng khung gốc của 10 clip. Sai lệch thành phần tối đa 1,20 × 10⁻⁷. Xem `roundtrip.log` và `clips/manifest.json`.

| Quân | GLB đầu vào (byte) | Model (byte) | Tải lần đầu với rise | Tải hết clip với model |
|---|---:|---:|---:|---:|
| Hậu | 8.434.636 | 2.918.188 | 3.089.898 | 4.791.879 |
| Vua | 1.304.752 | 1.110.012 | 1.163.674 | 1.315.852 |

Số liệu tính dung lượng tệp, không tính JS, manifest hoặc HTTP. Hậu giảm 43,2% khi lấy đủ bảy clip so với cả 5C và 5D. Vua tăng 11.100 byte nếu lấy hết ba clip. Mỗi clip rời của Vua 53.662–79.481 byte. Chưa đóng gói toàn bộ thư viện 3B–4D.

## C2 · Điều khiển trong Three.js

Dùng [lệnh trong README](../../README.md) để chạy. Mỗi lần mở tải một GLB và clip đứng lên để lấy tư thế ngồi, lưu các clip tiếp theo trong bộ nhớ của trang. Đổi quân hoặc đặt lại sẽ tải trang mới. Lệnh `lab.command({confirmed: true, name})` nhận `rise`, `walk`, `turn`, bốn kiểu chống má của Hậu, `attach` và `release`. Từ chối lệnh chưa xác nhận, đi khi ngồi, gắn hoặc nhả sai trạng thái. Căn vị trí và góc Root của clip đến theo trạng thái hiện tại, trộn 0,22 giây. Chỉ có rẽ trái 90°.

Chrome đã phát trên hai quân, thử lỗi 404 rồi tải lại, đổi tốc độ, tạm dừng, chuyển lúc đang đi, đi tiếp 60 mm theo trục X sau rẽ. Quả cầu thử gắn vào `Middle_03_R`, giữ vị trí thế giới khi nhả với sai lệch dưới 10⁻⁷ m rồi rơi đến mặt bàn. Kiểm tra bố cục 960 × 720 và 390 × 844. Xem `clips/browser.json`, `runs.png`. Chưa có luật cờ, mô phỏng cầm kiếm, khóa chân trụ hay kiểm chứng hết trượt chân và tiếp xúc khi trộn. Chưa thử điện thoại thật.

## C3 · Vị trí cần duyệt mỹ thuật

**Hậu.** Đọc lại số đo lần ba [5C](queen-cheek.md), kiểm tra `artifacts/stage5/cheek/blender/*-contacts.json` và ảnh hiện có. Ở khung 90 so 20k và Master của Palm_L, Lewis_L từ 0°, 45°, ±90° và 180° trong `cheek-angles.png`. Ảnh Chrome `cheek-contact.png` từ `compare/run-1797934249866` đối chiếu mặt và khuỷu ở 55, 82, 90, 115, 135 góc 45°. Các nếp dồn ở eo khi tựa. Bàn tay khép vào má, khuỷu Lewis chịu lực qua tay kia. 20k giảm nét ở ngón. Ở 125, khoảng cách lòng tay tới má trên 20k là 7,06–8,69 mm.

| Vùng ở khung 90 | Master, số cặp | 20k, số cặp |
|---|---:|---:|
| Váy Palm trái / phải | 3.634 / 3.757 | 279 / 252 |
| Ống tay Lewis trái / phải | 68 / 92 | 8 / 8 |
| Thân, gồm tay tì má | 1.428–1.750 | 262–323 |

Ở [3B.5](queen-runtime.md), 91/197 khung báo thân tự giao, 70/197 báo váy và ngai ngoài vùng. Khung 0 có ba cặp ở cao độ 20,64–20,78 mm. Xem lại ảnh Blender và Chrome `seat.png` ở 0/45°, 25/−90°, 52/90°, 92/180°, 196/45°. Tay tì đùi ở hai đầu, chưa thấy tà lộ ra mặt ngoài ngai từ các góc trên. Ảnh `validation/latest/queen-runtime/c-20-arm-107-0.png` còn đốm nhỏ ở ngực và cạnh ngón góc cạnh. Cổ tay cần kiểm tra cận thêm. Số cặp không đo độ xuyên. Giữ tiếp xúc có tải, chưa mở rộng vùng ngoại lệ hoặc sửa lưới, UV, trọng số, động tác.

**Vua.** Thử 1K trong `normal/20`. Bản đầu thiếu tangent sinh cảnh báo. Bản có tangent trên mọi lớp xuất hiện đốm dưới đai và vệt ở lưng áo. Chỉ bake Body, HairBeard, Crown và Tunic ở lần cuối. So bật/tắt trên cùng tư thế khung 0, cùng ánh sáng từng ứng dụng. Blender Cycles xem cận và toàn thân ở 0°, 45°, 90°, 180°, 270° trong `king-final.png`. Chrome xem năm góc toàn thân trong `normal/20/full.png`, mặt, thân trước và lưng trong `normal/20/detail.png`. Hàng trên tắt, hàng dưới bật ở từng cặp. Tóc sau gáy, râu, chân mày và nếp áo trong rõ hơn. Tránh được vệt mới trên áo choàng. Vẫn có một vạch nhỏ dưới đai bên phải ảnh chính diện ở cả hai chế độ. Đường bao vương miện vẫn phụ thuộc lưới.

GLB thử có 3.388.124 byte so với 2.373.180 byte, ảnh nhúng 574.345 byte. Giữ số tam giác theo lớp, một skin và 63 khớp. Validator 0 lỗi, 0 cảnh báo. SHA-256 GLB thử `28fd902a02729158731bb04ef48f0c507cc2af25cc3df3fc3747bb8ae6da5494`. Chủ dự án đã duyệt bản thử sau lượt đo. Chưa kiểm hết các khung chuyển động của vật liệu. Không thay bản 4D.

## C4 · Đồ họa và quân nghỉ

Chrome, Intel UHD Graphics qua ANGLE D3D11, 1280 × 720, 32 quân, mức lưới 20k. Mỗi dòng khởi động 35 khung, đo 2 × 120 khung. Lấy thời gian GPU mỗi năm khung khi truy vấn trả dữ liệu. Kiểm tra lựa chọn trên trang, số rig, chuyển động có thể phát lại và số tài nguyên. Khi tắt hậu xử lý dùng đường vẽ trực tiếp. Công tắc điều khiển cả EffectComposer, RenderPass, OutputPass và FXAA. Phép đo không tách riêng shader FXAA.

| Trang và góc | Mức | Chế độ | FPS | p95 khung (ms) | p95 GPU (ms) | Lượt vẽ |
|---|---|---|---:|---:|---:|---:|
| 3B.5 | Cao | Bật | 46,9 | 33,5 | 21,31 | 40 |
| 3B.5 | Cao | Tắt | 60,0 | 17,1 | 13,11 | 38 |
| 4D gần | Cao | Bật | 44,7 | 33,5 | 25,10 | 51 |
| 4D gần | Cao | Tắt | 49,0 | 33,5 | 13,06 | 49 |
| 4D gần | Vừa | 4 rig | 58,8 | 17,1 | 6,42 | 79 |
| 4D gần | Vừa | 2 rig và 2 quân nghỉ tĩnh | 60,0 | 17,1 | 6,19 | 49 |
| 4D rộng | Cao | Bật | 43,8 | 33,6 | 23,25 | 51 |
| 4D rộng | Cao | Tắt | 59,0 | 17,1 | 11,70 | 49 |
| 4D rộng | Vừa | 4 rig | 60,0 | 17,0 | 5,71 | 79 |
| 4D rộng | Vừa | 2 rig và 2 quân nghỉ tĩnh | 60,0 | 17,0 | 5,35 | 49 |

Ở góc gần 4D, GPU p95 giảm gần một nửa nhưng p95 toàn khung vẫn 33,5 ms, vượt 33,3 ms. Chưa đủ căn cứ quy phần thời gian còn lại cho CPU, đồng bộ màn hình hoặc một thành phần khác. Góc rộng đạt p95 17,1 ms khi tắt.

Ảnh và dữ liệu 4D ở `artifacts/king-4d/step0-repeat`, 3B.5 ở `artifacts/queen-runtime/step0-isolated/measurements.json`. Lượt 4D trước đó trong `step0-isolated` có một phần trùng thời gian kiểm tra Python. Cao bật/tắt ở góc gần được 33,1/55,4 FPS và góc rộng 44,6/58,6. Lượt có Blender chạy trong `step0-final` được 37,2/54,4 và 38,3/58,6. Giữ các lượt để thấy biến thiên. Loại lượt ban đầu chọn sai chế độ. Không bảo đảm 60 FPS trên mọi máy.

Ở mức Vừa, hai quân phía xa trong chế độ Nghỉ dùng bề mặt gộp ở khung 0, bỏ animation nghỉ, skin động và chi tiết vật liệu riêng. Hai quân phía gần giữ cùng chuyển động. So với bốn rig, cùng 473.420 tam giác, giảm 30 lượt vẽ, tương đương 38%. Đây là hai chế độ cho phép đối chiếu, chưa có tự đổi mức chi tiết theo khoảng cách hoặc đánh thức rig theo luật chơi. 28 quân còn lại dùng mẫu thay thế. Mức Cao tắt hậu xử lý mặc định ở cả hai trang, có thể bật lại để kiểm tra răng cưa.

## Phạm vi kiểm tra

- Chạy theo [README](../../README.md). Ruff kiểm tra và xác nhận định dạng 102 tệp. Python 25 ca, Node 8 ca. Kiểm tra diff và liên kết nội bộ. Xem `python-final.log` và `queen-check.log`.
- Đã dựng sạch Vua 4A–4D từ hai đầu vào, kiểm GLB, chạy Chrome cho 10 đoạn, xem `king.log`. Sau khi gom phần chuẩn bị thư mục đã kiểm thử lại việc sao chép cho cả hai quân. Không lặp lại toàn bộ 4F trên nhiều cấu hình.
- Hậu dựng lại catalog, 3A, 3B và bản xuất, `--check-sync`, `--check-studies`, `queen:check` qua cả build, Node, Chrome, khóa 20k, tay nắm, đi, xoay và nâng ngai. Dùng lại các cảnh 3C–3E đã kiểm đồng bộ. Không dựng sạch toàn bộ 3F từ đầu. Không đổi SHA phê duyệt để vượt kiểm tra.
- Bản thử chạy qua máy chủ HTTP tạm của Playwright. Mở lại bằng `npm.cmd --prefix web-preview run clips`. Phải có ba GLB đầu vào 5C–5D. Lệnh khởi chạy máy chủ nền bằng Start-Process bị duyệt tự động từ chối với lý do “blocked by policy”. Không để máy chủ nền chạy sau kiểm tra.
