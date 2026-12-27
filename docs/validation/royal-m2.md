# Hậu và Vua · Bản thử vật liệu M2

Ngày 27/12/2026, chủ dự án mở riêng VIS-03 trên nền `3e06f17`, sau đó duyệt **Hậu r2** và yêu cầu [áp dụng Hậu M2](queen-m2.md). Sau đó chủ dự án yêu cầu [chốt Vua M2](king-m2.md) với hai tay khép khi đứng. Phần dưới ghi lại kết quả tại thời điểm thử riêng. Codex dựng và tự kiểm, có agent hỗ trợ trang xem. Giữ [Hậu 3F](queen-sync.md), [Vua 4D](king-runtime.md), [bản thử 1K](step0.md) và [Mã M2](knight-runtime.md). Chưa tích hợp game.

## Vua r2 sau chỉnh tay · 27/12/2026

Theo yêu cầu tiếp theo và `plan.md` của chủ dự án, Codex sửa trực tiếp bản thử trên nền `769bd39`. Mở `artifacts/royal-m2/r2/index.html` bằng Chrome, chọn **Vua**. Xem `king/compare.png` để so trước (trái) và sau (phải) ở F0 và Walk F46. Nút **So với bản 20k** cho hai lưới chạy cùng chuyển động mới. Bản chốt đã thay bản thử tại cùng đường dẫn. Phần dưới ghi kết quả trước lần sửa tư thế đứng.

| Động tác | Khung trong `king/preview.blend` | Khung cục bộ cần soi trong Chrome |
|---|---|---|
| Walk | 0–120 | 18, 25, 46, 88 |
| TurnLeft | 121–210 | 18, 45, 74 |
| TurnRight | 211–300 | 18, 45, 74 |
| Posture | 301–497 | 0, 18, 46, 98, 178, 196 |
| Handle | 498–618 | 0, 35, 60, 104, 120 |

- Chỉ bật nhánh M2 khi dựng bản thử. Lấy lại nếp từ hai tay M3B, trừ trung vị từng vòng, giới hạn phần nổi ±1,24 mm và làm mượt dọc một lần. Phom cẳng tay 3,94–4,16 mm, trục chùng ở khuỷu, nếp nén xiên phía trước, nếp dọc và gờ 0,38/0,31 mm. Giữ đầu vai và lớp lót 0,24 mm. Lưới 32 × 36 có hai mặt nối mép, mỗi tay 4.608 tam giác. Tổng 54.442, tăng 5.056. P99 từ mẫu bề mặt mới đến lưới giảm dưới 0,096 mm trên cả hai tay.
- Ở rig này dấu khép là `s * góc`. Khép 9,5°, gập nền 19°, lấy pha vung trễ 3 khung ở cẳng tay và 5 ở bàn tay, co nhẹ cả năm ngón, điều khiển Fall và Cap theo góc. Tại Walk F25, tọa độ X hai cổ tay từ +26,98/−26,89 mm ở F0 về +22,19/−22,31 mm. Giữ lời giải chân, tư thế tì và cách nắm kiếm. Dùng các trường biến dạng choàng hiện có.
- Chạy một lượt UV, patina và đóng gói theo lệnh phía dưới. `tailored.blend` là nguồn chiếu, `actions.blend` giữ chuyển động trên rig gốc, `stage.glb` mang chuyển động và đạo cụ. `model.glb` có 9 lớp, 63 xương, Ivory/Crimson, normal 2K, 8.615.192 byte, SHA-256 `5b17f90cb95e60ff613262a7ba632b371180642d15a71caeb7d8121b7bef55b4`. SAT qua, không có tâm texel lấy trùng. Validator mô hình 0 lỗi, 0 cảnh báo. Blender nhập lại đúng số tam giác và so 16 mẫu ma trận xương cùng morph với cảnh chuyển động, sai khác lớn nhất 0.
- Kiểm BVH lưới biến dạng ở 619 khung (`king/contacts.json`, `king/contacts.log`). Không thấy ống tay tự xuyên hoặc chạm Robe. Có giao ở đường ráp Body/Tunic và chỗ choàng phủ vai. Ống phải ép vào đai ở 99/121 khung Handle, tách khi nâng. Kiểm mẫu với đạo cụ thấy vải tì tay vịn lúc ngồi và nhả khi đứng, không thấy ống tay cắt kiếm hay bao. Ảnh Cycles `king/blender/` gồm chính diện, chéo, hai bên, sau, `cuff`, `lining`, `swing`, `turn-l/r`, `rest/release/return`, `grip/lift/lower`. Ảnh Chrome `chrome/king-*` có cả các lớp ẩn. Thấy gờ cổ tay và lòng ống, bàn tay cong khi bước, không thấy đai lộ qua ống ở các góc đã soi. Nếp khuỷu bị che một phần dưới choàng.
- Ruff, 28 bài Python và 8 bài Node qua. Chrome 159 thử phát thuận nghịch 1× và 0,25×, hai phe và các lớp. Chưa xem liên tục từng khung ở mọi tốc độ trong Blender, chưa đo độ sâu ép vải, chưa kiểm tải trên bàn. Xử lý nội bộ trên máy, 0 credit. Chưa duyệt mỹ thuật hoặc đưa vào game.

## Xem r2 trước khi chỉnh tay Vua

Mở `artifacts/royal-m2/r2/index.html` bằng Chrome. Trang nhúng mô hình, ảnh và clip, dùng được ngoại tuyến. Bắt đầu ở Hậu chống má phải F90. Bật **So với bản 20k** để xem 6C bên trái và r2 bên phải, cùng khung, góc và ánh sáng. Chọn **Ivory** hoặc **Crimson** và bật tắt **Normal map M2**. Đổi sang **Vua** để soi râu, đai, lưng áo, hoặc **Mã** để đối chiếu trực tiếp với bản 48k đã duyệt.

- Trong mỗi thư mục `queen/` và `king/` có `preview.blend` giữ Action 6C, `model.glb` có skin, morph và hai vật liệu, `textures/` có ba PNG. GLB dùng clip rời [6C](stage-6c.md). Trang xem nạp lại đúng 16 clip Hậu và Walk của Vua.
- Chỉ đổi bề mặt nhân vật. Ngai Hậu trong trang xem lấy từ bản đối chứng 6C, giữ màu gốc kể cả khi chọn Crimson. Góc **Lưng áo** ẩn ngai. Vua dùng bài đi 6C không mang đạo cụ. Các đạo cụ không nằm trong hai GLB mới.
- Bằng chứng nằm cùng lượt, gồm `chrome/`, `{queen,king}/blender/`, `uv.json`, `preview.json` và `validator.json` của từng quân. Các tệp lớn nằm ngoài Git.

## Kết quả kỹ thuật

| Quân | Tam giác đối chứng → r2 | Lớp | Xương biến dạng | Byte GLB r2 | Diện tích lấy mẫu trực tiếp | Độ nhám G |
|---|---:|---:|---:|---:|---:|---:|
| Hậu Front | 20.148 → 47.522 | 8 | 62 | 6.229.872 | 36,89% | 148–225/255 |
| Vua | 20.000 → 49.386 | 9 | 63 | 8.055.012 | 29,13% | 143–228/255 |

Dùng model Front và rig 4B, kiểm hình thể trước khi giảm lưới trong tư thế gắn xương. Tái dùng cách lấy mẫu hai mặt vải, trọng số tối đa bốn xương và các hàm tạo biến dạng theo tư thế. Ưu tiên thêm tam giác cho mặt, ngón, vương miện, khăn và râu. Không sửa Master, trường trọng số hay đường cong theo clip. Khoảng cách p99 từ mẫu đỉnh Master đến cùng lớp bản giảm ở tư thế gắn xương là 0,0105 mm trên Body Hậu, 0,0376 mm trên Body Vua và 0,0303 mm trên HairBeard. Sai số lớn hơn trên váy hai mặt của Hậu (0,3764 mm) và Robe của Vua (0,2849 mm). Đây là phép đo một chiều trên mẫu.

Gọi trực tiếp [atlas.py](../../blender/characters/knight/atlas.py), [knight_patina.py](../../blender/tools/knight_patina.py) và hàm tạo vật liệu, biến thể của [runtime_knight.py](../../blender/tools/runtime_knight.py). Mỗi quân dùng chung một atlas, normal tiếp tuyến 2K, màu sRGB và nhám tuyến tính 1K. Chiếu từng lớp, giảm ảnh hưởng mặt ngược, kiểm SAT từng lớp và toàn atlas. Không phát hiện chồng diện tích. Váy Hậu có một tâm texel được lấy hai lần. Giữ khoảng cách đảo UV và cách điền vùng trống của Mã. Vân khoáng ba chiều theo tọa độ nghỉ, gờ sáng hơn và ít nhám, hõm sẫm hơn. Metallic bằng 0. Crimson dùng hệ số tuyến tính của Mã qua `KHR_materials_variants`. Cả sáu ảnh nhúng khớp PNG sau giải mã, so riêng kênh G của ảnh nhám.

| Tệp | SHA-256 |
|---|---|
| `queen/model.glb` | `35c4b92c3edc8fe820bf2d891963a222073c2b93e3f4f38a88e27e7ba8bb5057` |
| `king/model.glb` | `47cc2f175a42e69558c3fe2a16ba663fe7c0d02d7663b950e86e9f987f924b85` |

## Tự kiểm và giới hạn

- Lượt đầu Blender từ chối đọc lại nguồn Hậu đang mở, đã lưu bản giảm riêng trước khi chiếu. Áo choàng Vua ở 8.100 tam giác bị triệt tiêu tiếp tuyến. Tăng lên 9.000 và đánh dấu cạnh sắc theo góc 1,22 radian trên các lớp giảm bằng Decimate của Vua. Khi nhập lại GLB, tắt hình đại diện xương do Blender tự tạo để đếm đúng lớp.
- Blender mở lại hai BLEND và hai GLB. So ma trận xương biến dạng và giá trị morph với Master 6C ở 16 khung Hậu và 6 khung Vua, sai khác lớn nhất bằng 0 ở các mẫu. Xem danh sách trong `blender/checks.json`. Cycles so Master và r2 chính diện và cận mặt, kiểm r2 hai bên, chéo, lưng, cận Crimson ở Hậu F90 và Vua F0. Bước đi ở Hậu F348 và Vua F46.
- Hai GLB qua glTF Validator với 0 lỗi, 0 cảnh báo. Hai thông tin NODE_EMPTY của Hậu là Grip_L/R. Tên, thứ tự, cấu trúc, biến đổi xương và ma trận gắn ngược trùng bản 6C. Kiểm tên morph, đích track và SHA clip. Khi xem ảnh phát hiện Three.js dùng lại clip đầu do gói 6C bỏ UUID. Trang riêng cấp UUID lúc đọc và kiểm lại clip thực sự được phát.
- Chrome chụp 49 ảnh, thử hai phe, bật tắt pháp tuyến, đổi lớp, sáu góc, đáy, cận mặt, thân trước, lưng áo, tải lại và 390 × 844. Đã tua đầu, giữa và cuối 17 clip, kiểm Walk chạy hai chiều ở 1× và 0,25×. So Hậu chống má F48/82/90/105/120, Grip F0/13/19, LiftLeft F60, ReleaseLeft F0/32, Walk F46 và Vua Walk F18/46/88 theo khung cục bộ. Thấy tay áp má, cằm còn rõ, ngón ôm mép khi nâng rồi rời khi thả. Giữ vùng ép ở khuỷu, ống áo và vải tì ngai. Vân trên miện Hậu, hốc mắt, chòm râu và viền áo Vua rõ hơn. Ở góc đã xem chưa thấy vệt kéo dài qua lưng áo Vua như lỗi lần thử 1K.
- Cần chủ dự án xem độ nổi của gờ chéo trên váy Hậu Crimson ở F90 (`chrome/queen-front.png` và `queen-front-flat.png`). Một số mép mảnh vẫn có răng cưa khi phóng lớn. Chưa đánh giá từng khung liên tục ở cả hai tốc độ trong hai ứng dụng, chưa kiểm lại toàn bộ giao mặt, độ trượt, lem mip hoặc tải toàn bàn. Chưa chạy lại toàn bộ `queen:check` vì giữ riêng trang thử và không ghi lại bộ ảnh đối chứng.
- Đã chạy Ruff, 28/28 kiểm thử Python, 8/8 bài Node, `--check-sync`, `--check-studies`, kiểm SHA 3B.5 và 4D, kiểm khóa Mã, build Vite riêng và kiểm Chrome. Máy Windows, Blender 5.3.0, Python 3.14.2, Node 24.22.3, Three.js 0.187.0, Chrome 159.0.8154.113. Nguồn nội bộ, hai tài liệu gốc khớp [hồ sơ nền](foundation.md). Xử lý tại máy, 0 credit, chưa xác nhận quyền phân phối. Khoảng 15 phút dựng và tự kiểm theo giờ máy, chưa có giờ duyệt của chủ dự án.

## Dựng lại độc lập

Dùng [môi trường](../../README.md#setup), NumPy, SciPy, Pillow, hai Master và thư viện 6C, gói Mã r6/48 trên máy. Chạy ở gốc kho, dùng tên lượt mới. Giữ r2 đến khi chủ dự án duyệt.

~~~powershell
$take = 'review01'
foreach ($piece in 'queen','king') {
    foreach ($mode in 'uv','pack','review') {
        blender -b -t 3 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/royal_m2.py -- $take $piece $mode
        if ($LASTEXITCODE) { throw "$piece $mode" }
        if ($mode -eq 'uv') {
            python -c "import sys,pathlib;sys.path.insert(0,'blender/tools');import knight_patina;knight_patina.paint(pathlib.Path('artifacts/royal-m2/$take/$piece'))"
            if ($LASTEXITCODE) { throw "$piece patina" }
        }
    }
}
node web-preview/royal-m2/build.mjs $take
if ($LASTEXITCODE) { throw 'GLB và trang duyệt' }
node web-preview/royal-m2/check.mjs $take
if ($LASTEXITCODE) { throw 'Chrome' }
~~~

Kiểm hồi quy theo [3F](../../README.md#3f) với hai lệnh Blender chỉ đọc và `node web-preview/scripts/knight-runtime.mjs` không đối số. Không thay mặc định để quay về bản đã duyệt. Có thể tiếp tục dùng các trang 6C và Mã hiện hành độc lập với lượt này.
