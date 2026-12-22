# 5A–5E · Đối chiếu Rig 05 và quy trình hiện hành

> Sau 5E · [Thử tải clip 5C–5D riêng, trộn lúc đang đi và điều khiển vật gắn tay](step0.md). Giữ nguyên kết quả lịch sử bên dưới.

Ngày 22/12/2026, nhánh `feat/stage-5-motion` từ `9b84d42`. Chủ dự án yêu cầu thực hiện liền các phần có thể gộp. Theo [ADR-030](../decisions/030-motion-comparison.md), Codex phân tích, dựng và tự kiểm tra. Hai phần 5C và 5D có người thực hiện riêng trong nhóm Codex, có kiểm tra chéo các đầu ra. Chủ dự án đã duyệt toàn bộ 5A–5E, gồm lần sửa cằm ở 5C và bài nối trên hai nhân vật ở 5D. Chưa có đánh giá mỹ thuật độc lập. Không sử dụng dịch vụ tính phí.

## Đóng giai đoạn 5

Mốc Git `stage-5-stable` chốt mã dựng, trình xem, kiểm thử và biên bản. Các tệp trong bảng nằm dưới `artifacts/stage5` trên máy làm việc và được giữ ngoài Git. Mã băm xác định đúng bản đã duyệt ngày 22/12/2026. Khi mở trang so sánh cần giữ các gói JS theo `compare/inventory.json`. Dựng lại theo README có thể thay đổi mã băm BLEND. Chưa phát hành game-ready và chưa mở giai đoạn 6.

| Tệp | SHA-256 |
|---|---|
| `cheek/20.blend` | `10477ed152245c9e07c822e190cd3afd03b000d34583fd286b9177ecff428fd2` |
| `cheek/20.glb` | `f623143fd03870163d7f76895eb9124952e3ef14b33f442af49feae1aea0df23` |
| `cheek/Master.blend` | `217a93e40bab57b6606df7299a96e5bcba7f9f885c62d91060193dce3390b068` |
| `cheek/Master.glb` | `d3653f481d2f7ae0927d27b1cf3963a587c5f41739b6a0ba09d5e509489dad01` |
| `join/queen.blend` | `be2cdc03115824667bf4735eb3d0f5543e7b7c5b90af40e0909eb56dc5a8c22d` |
| `join/queen.glb` | `db32968409ce315382872cff7685b68b654c5903f6872cffe7e82c0bbcd85c02` |
| `join/king.blend` | `d9fe57b6e4f8f10efd8acb63d98fa1f38e35ddbe330c1423fee4b1d054880b9a` |
| `join/king.glb` | `ef328e454b93b5dfe72df0388582067da872568eea2a1f578c9dcec6f106b7d6` |
| `compare/index.html` | `c3c2313cfcfc55ac282ef9b74c611c772a6ed30fd53a5b511bc31027643e94f7` |
| `join/index.html` | `044cdc5e4cf7d69cb93983b2ef6e310504a5c545032964bbe00eed1830ae657b` |

Giữ các giới hạn đã ghi trong [5C](queen-cheek.md) và [5D](motion-join.md), gồm nếp tự giao khi tì, tiếp xúc mép khăn, phạm vi ghép ở điểm dừng và kiểm tra trên Chrome máy tính. Các nhận xét chưa duyệt trong nhật ký cũ mô tả thời điểm trước khi chốt.

Khi đóng mốc, Ruff kiểm tra mã đạt. Sáu tệp Python mới đạt kiểm tra định dạng. 25 tệp cũ khác định dạng Ruff, giữ nguyên để tránh thay đổi ngoài phạm vi. Đã chạy 22 ca Python, 6 ca Node và kiểm tra cú pháp JavaScript. Chrome 159.0.8154.113 chạy 24 lượt phát mỗi trang, không ghi nhận lỗi trong `compare/run-1797934249866/browser.json` và `join/web-1797934215079/result.json`. Dùng lại kiểm chứng Blender của bản đã duyệt.

## 5A · Đầu vào và phương pháp

Xem [lệnh thực hiện](../../README.md). Mã nguồn và hai BLEND sản xuất mỗi quân theo [4F](king-closure.md). Đối chứng lịch sử ở `assets/originals/rig05/queen.blend` và `queen.glb`, đối chiếu SHA-256 theo [bảng nguồn](../../assets/sources/queen.json). Dùng mô tả khung của `docs/validation/Queen-attack.md` trong kho lưu trữ tại `ab5e07a`. Rig 05 chỉ làm mẫu so sánh. Dữ liệu 3B.5, 3C–3E và Vua 4D kiểm tra theo khóa Git. Dấu của lượt dựng 5C đã được đối chiếu với các tệp bàn giao. Không đưa GLB, lưới, tọa độ khớp hay kết quả kiểm thử cũ vào quá trình tạo chuyển động mới.

[Đọc GLB](../../web-preview/scripts/compare.mjs) bằng Node 24.22.3 và glTF Validator. Tính từng vùng dữ liệu nhị phân duy nhất trong mỗi nhóm, kể cả chỉ mục và giá trị thưa (`sparse`). [Đọc BLEND](../../blender/tools/compare_queen.py) bằng Blender 5.3.0 `02f0899d78e3`. Đường dẫn dưới đây tính từ `artifacts/stage5`. Xem `compare/inventory.json` cho SHA-256 và số đo từng tệp. Xem `compare/blender.json` cho 7 mốc xương theo từng khung của năm cảnh, quy đổi sang mm theo trục GLB.

| Bài | Tam giác nhân vật | Xương | Kênh | Byte GLB | Byte morph | Byte mẫu chuyển động |
|---|---:|---:|---:|---:|---:|---:|
| Rig 05 | 43.047 | 20 | 79 | 30.161.004 | 23.928.908 | 333.440 |
| Đi và xoay Master | 697.896 | 62 | 186 | 23.316.908 | 0 | 739.256 |
| Đi và xoay 20k | 20.148 | 62 | 186 | 2.613.152 | 0 | 739.256 |
| Nâng ngai Master | 697.896 | 62 | 188 | 24.577.148 | 0 | 1.197.288 |
| Nâng ngai 20k | 20.148 | 62 | 188 | 3.873.308 | 0 | 1.197.288 |
| Ngồi và đứng 20k | 20.148 | 62 | 192 | 3.430.112 | 278.988 | 469.648 |
| Vua 4D 20k | 20.000 | 63 | 191 | 2.373.180 | 300.156 | 1.075.688 |

Tam giác tính riêng phần có skin. Dung lượng tính cả tệp, gồm đạo cụ và ảnh nếu có. Cột morph tính dữ liệu hình học, cột mẫu tính thời gian và giá trị các kênh. Phép đếm trước đây 16.353.732 byte của Rig 05 bỏ sót dữ liệu thưa. Cả 142 morph của Rig 05 chiếm khoảng 79,3% tệp sau khi tính đủ. Các bài đi, cầm và nâng mới giữ kênh giống nhau giữa Master và 20k. Dữ liệu xương vẫn có chi phí. Không lấy tỉ số kích thước hai GLB khác thời lượng, lưới, ảnh và hành động để suy ra mức tiết kiệm.

## 5B · Xem đồng thời trong Chrome

Mở `compare/index.html`. Các khung trên giao diện là khung Blender. Chọn **Nhịp gốc** để xem tốc độ hoặc **Cùng pha** để kiểm tra tư thế. Có thể đổi góc, ẩn từng nhóm, chọn cận tay, dưới gấu và lòng ống tay. Tắt **Theo hướng thân** để xem hướng thế giới. Hai bên thay đổi tỷ lệ thời gian tuyến tính trong mỗi pha, chưa ghép từng sự kiện chạm gót. Ngai của Rig 05 bị ẩn mặc định trong ba bài đầu để nhìn chân.

| Pha | Rig 05, 24 Hz | Master và 20k, 30 Hz |
|---|---:|---:|
| Đứng ban đầu | 1 | 0 của 3D |
| Bốn bước | 33–73 | 39–95 của 3D |
| Đổi hướng | 151–221 | 121–210 của 3D |
| Với tay | 151–229 | 0–39 của 3E |
| Khép ngón | 229–237 | 39–58 của 3E |
| Giữ | 237–241 | 58–62 của 3E |
| Nâng | 241–260 | 62–86 của 3E |
| Vung và thu | 261–297 | Chưa có đối chứng |

Đo quãng đường Root bằng tổng độ dài từng đoạn giữa hai khung. Bốn bước của Rig 05 đi vòng khoảng 33,005 mm trong 1,667 giây. Bài 3D đi thẳng 40 mm trong 1,867 giây trên cả hai mức lưới. Biên độ cao độ khớp cổ chân trái và phải lần lượt 2,184 và 2,194 mm ở Rig 05, khoảng 3,233 mm ở cả hai chân bản mới. Số này bao gồm lăn gót và nhấc chân, không phải độ trượt đế. Đoạn đổi hướng cũ vừa bước vừa với, đoạn mới xoay tại chỗ. Không quy chênh lệch do thiết kế quỹ đạo cho chất lượng riêng của rig.

- Workbench trong `compare`. Xem đứng 1/0, đi 81/60, tới mép 228/38, giữ 240/60, nâng 255/86. So trước, chéo 45°, hai bên và sau khi đi và giữ. Góc ngang ở 81 bị ngai che một phần gấu. Ở 240, Rig 05 có vùng gấp gãy quanh bắp tay và ống tay võng rộng. Tại 60 của 3E, đường từ vai đến khuỷu liền hơn, thấy lòng ống, bốn ngón vòng qua mép và ngón cái ở mặt gần người. Vạt áo và nếp khăn trên Master rõ hơn lưới 20k khi xem không có pháp tuyến. Ở 255, ngai cũ đã nghiêng nhiều để lấy đà, trong khi 86 của 3E giữ đế gần ngang.
- Chrome 159.0.8154.108. Tại 53/67 ở năm góc, gấu che phần lớn bàn chân khi mặc đồ. Khi ẩn lớp, thấy hai chân bản mới đổi trụ. Rig 05 có thân và phần áo liền nên không thể ẩn tương đương. Ở 239/60 nhìn ngang, lòng bàn tay bám phần đỉnh ở hai bản mới, mép và ngón trên 20k còn cạnh khi phóng lớn. Nhìn sau thấy nếp khăn theo vai và khuỷu, lưng che phần ngón. Góc dưới cho thấy hai đế giày bản mới. Khi đồng bộ pha, đoạn với tay của Rig 05 còn bước quanh ghế, không thể coi hai đường tiếp cận là một.

## 5C và 5D · Kiểm chứng hành động mới

- [Hậu ngồi chống má](queen-cheek.md). Chủ dự án chỉ ra bản một bên chống bằng đầu ngón còn quay ngược bàn tay. Đã thay 5C bằng hai kiểu, mỗi kiểu có cả trái và phải, 6 giây mỗi bên. Kiểu thứ nhất tì khuỷu trên tay vịn, kiểu Lewis dùng tay kia đỡ khuỷu trước bụng. Sau phản hồi lần hai, đã sửa đường xoay tay trái, khép ngón cái và đưa điểm tì ra má ngoài. Lượt thứ ba chỉnh cổ và đầu để cằm còn rõ trên viền áo, hạ tay nhẹ theo khuôn mặt và đặt lại khuỷu. Đo lại hướng lòng bàn tay, tiếp xúc má và điểm tựa riêng ở cả hai mức lưới. Tệp 20k có 4.688.940 byte, trong đó 1.728.912 byte mẫu chuyển động. Xem ảnh trước và sau, ngoại lệ khi tì và lỗi tự giao trong biên bản 5C.
- [Nối đứng, đi và xoay](motion-join.md). Hai GLB 20k dài 317 mẫu, bước 60 mm được cộng sau quãng rời ngai. Ngai đứng yên, chân và hướng đã ổn định trước khi vào pha sau. Lệch đế lớn nhất trong các cửa sổ đo 0,001621 mm. Chrome thử 24 lượt qua điểm nối 92, 212, 301 ở hai chiều và hai tốc độ. Đã xem thêm ảnh đối chiếu ở `blender-join.png` và `chrome-join.png`. Giới hạn ở sàn trống và mối nối từ tư thế dừng.

## 5E · Kết luận theo tám câu hỏi

| Câu hỏi | Kết quả và hướng xử lý |
|---|---|
| Hình thể và chuyển động có thuyết phục hơn Rig 05? | Vai, cổ tay và mép ống liền hơn ở những góc đã so. Ngón có khớp riêng. Chưa đủ căn cứ xếp hạng độ tự nhiên của hai dáng đi khác quỹ đạo hoặc lực vung. |
| Phần nào cần xem lại? | Chủ dự án xem cận lòng bàn tay và má hai bên, nếp khăn, điểm khuỷu chịu tải và nhịp đứng sang đi. Ghi riêng phần tự giao cục bộ. |
| Cần chỉnh tay bao nhiêu? | Bài 5C qua hai lượt dựng bản cũ và ba lượt xuất bốn biến thể, gồm sửa đường nâng, góc cổ tay, vùng tì gần tai và đường viền cằm. Đã tách thời gian máy theo công đoạn. Thiếu thời gian lao động đối chứng nên chưa thể kết luận tỷ lệ tiết kiệm so với Rig 05. |
| Có ghép được không? | Đã ghép tại điểm dừng mà vẫn bảo toàn quãng tiến và hướng. Chưa chứng minh đổi hướng giữa bước, nhả vật trong khi đi hoặc ghép tùy ý ở trình duyệt. |
| Có dùng lại cho Vua không? | Áp dụng cùng nguyên tắc trên Vua với mốc Root riêng. Chưa chuyển bài chống má sang Vua. |
| Dung lượng thực tế? | 5C 20k khoảng 4,69 MB. 5D Hậu 3,75 MB và Vua 1,30 MB cả mô hình. Chưa chốt cách đóng gói clip rời. |
| Giữ gì trong Python? | Tiếp tục dùng để dựng và khóa nguồn, giải điểm tì, tạo bài đối chứng, bake, đo hình học và kiểm tra hồi quy. |
| Cần thử nguồn chuyển động nào? | Sau khi duyệt, dùng cùng bài đi và đứng lên để so keyframe, thư viện qua retarget, mocap video và hỗ trợ vật lý. Giữ cùng góc, cự ly, quy tắc tiếp xúc, ghi riêng phút thao tác và vòng sửa. Chưa chọn công cụ hoặc mở giai đoạn này. |

## Kiểm tra và giới hạn

Ở lượt đầu dựng bốn biến thể 5C, đã chạy lại Ruff, 22 ca Python, 6 ca Node, `queen:check`, `--check-sync` và `--check-studies`. Kiểm tra lại GLB, so dữ liệu chuyển động hai mức và chạy Chrome ở `compare/run-1797891954401`. Sai lệch biên tối đa tại các mẫu 5C dưới 0,000096 mm. [Biên bản 5C](queen-cheek.md) ghi rõ bằng chứng và các nếp tự giao.

Lượt ban đầu trước khi sửa hai kiểu chống má dùng lệnh ở README. Ruff, 22 ca Python, 6 ca Node, `--check-sync` và `--check-studies` đạt. glTF Validator không báo lỗi hay cảnh báo ở các tệp kiểm tra. [Phép thử Chrome](../../web-preview/tests/compare.mjs) lưu `compare/run-1797889189350/browser.json`. Mười lựa chọn, mười hai lượt phát 1× và 0,25× cả hai chiều cho bài đi, nâng và chống má, thử lỗi dữ liệu và tải lại. Ở mẫu đã so với Blender, lệch khớp tối đa dưới 0,000132 mm và lệch biên tám lớp 5C dưới 0,000049 mm. Đã kiểm tra bố cục 390 × 844 trong Chrome desktop. Chưa đo điện thoại thật. Xem các khung bằng Workbench, chưa xem phát liên tục trong Blender. Không chạy lại dựng sạch toàn bộ 4F hay benchmark toàn bàn. Tại lượt đầu chưa duyệt mỹ thuật và chưa chuyển tài sản sang game-ready.

Hồi quy theo 3F. Lệnh `queen:check` qua build, Node, trình xem nền, ngồi, vận động, tư thế và khóa 20k rồi dừng ở `tests/grip.mjs:194`. Hai lượt chạy khi đang dựng cảnh hoặc chạy kiểm tra khác ghi khung 11 và 111 ngoài khoảng mong đợi của phép đo phát lặp. Giữ nguyên ngưỡng. Chạy riêng `npm.cmd --prefix web-preview run grip:smoke` đạt trên cả 20k và Master. `gait:smoke` và `lift:smoke` cũng đạt riêng. Xem `regression.log`, `grip.log`, `grip-isolated.log`, `gait.log` và `lift.log`. Chưa chứng minh nguyên nhân của sai khác khi chạy đồng thời.

## Dọn sau khi chốt

Ngày 22/12/2026, gộp vào main và đặt tag cục bộ `stage-5-stable` tại `8e8907c`. Bỏ nhánh làm việc đã gộp. Đã dọn 113 tệp, tổng cộng 478.393.510 byte. Trong đó có 34 tệp dưới `artifacts/stage5` gồm các bản dựng 5C cũ, cảnh trung gian và tám gói JS đã được thay thế. 79 tệp còn lại là cache Python và Ruff. Giữ nguyên nguồn, khóa đối chứng, bản đã duyệt, trang xem, ảnh, nhật ký và số đo. Các đường dẫn đến bản dựng tạm trong phần lịch sử có thể không còn. Không dọn dữ liệu ngoài lượt này.

Sau khi dọn, đã xác minh lại mười mã băm trong bảng và nội dung các gói JS còn dùng. Đã mở trực tiếp cả hai trang trong Chrome, chọn được khung 90 ở bài chống má và tải được bài nối động tác. Danh sách dọn cục bộ nằm ở `artifacts/stage5/cleanup.json`.
