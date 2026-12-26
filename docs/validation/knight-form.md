# Mã cho M2 · Duyệt hình thể tĩnh

Ngày 26/12/2026, từ `main` tại `b2ed63e`. Chủ dự án mở riêng bản duyệt hình thể Mã. Codex dựng và tự kiểm. Chủ dự án duyệt hình thể tĩnh r6b ngày 26/12/2026. Chưa có đánh giá độc lập hoặc nghiệm thu toàn bộ M2.

## Chốt hình thể Mã

Giữ nguyên 106 tệp bản duyệt trong `artifacts/knight/r6b/r3/`. SHA-256 của danh sách `artifacts/knight/r6b/approved.json` là `a9943aec38cf150b5fd2fa7567144bda975b1c39a2f11e7ff1fed7c112063d9d`. Giữ ảnh đối chứng tại `source/`. Các đường dẫn bản thử và bản cũ phía dưới ghi lại quá trình dựng trước khi dọn.

Đã chuyển 2.268 tệp thử và trung gian (1.421.244.383 byte) vào Thùng rác, gồm các bản cũ, bản sao thử danh mục và công cụ tạm. Sau dọn, 106/106 tệp khớp SHA-256. Blender mở lại cảnh và Chrome tải trang ngoại tuyến với 42 góc xem. Ruff đạt.

## Mở trên máy có dữ liệu

Từ `artifacts/knight/r3/` mở `index.html` trong Chrome để xoay, phóng to, ẩn hiện từng lớp. Mở `knight.blend` trong Blender để xem lưới đầy đủ. Dùng [lệnh tái dựng](../../README.md#knight) với tên lượt mới. Các tệp trong thư mục lượt nằm ngoài Git.

## Nguồn và phạm vi

- [SPEC](../SPEC.md), [kiểm toán M3B](audit.md), [ADR-011](../decisions/011-foundation.md), [ADR-028](../decisions/028-shared-pipeline.md), [ADR-031](../decisions/031-technical-qa.md), [ADR-032](../decisions/032-animation-workflow.md). Đối chiếu *tài liệu thêm.md* §4.5 và *tài liệu.md* §4.5, 6, 11 theo SHA trong [hồ sơ nền](foundation.md).
- Chủ dự án cung cấp M3B. Dùng nội bộ tại máy, không phát sinh phí hoặc credit, chưa xác minh quyền phát hành. Kiểm `m3b/centered/knight.blend` qua `master()` với SHA-256 `96177fd6fe0df7c7ec85498e84529405fd4544ab741d77b667026fd2eb7ae27c`. Kiểm kích thước theo `lineup/manifest.json`, tên theo `parts.json`. Dáng kỵ sĩ ngồi trên ngựa là mẫu kiểm ô. Không dùng cảnh đứng để suy ra kích thước trên bàn.
- [Cấu hình v2](../../assets/characters/knight/character.json) chia 12 lưới vào năm nhóm dưới `KnightRoot`. Giữ tách người và ngựa, hai ống tay, giáp eo và vạt hông, yên, hai bàn đạp, hai dây, giáo và khiên. Dùng màu ngà đồng nhất để xem hình khối. Giữ bốn bộ UV của kỵ sĩ trong BLEND. GLB xem hình dùng hình học và pháp tuyến, không kèm UV hoặc ảnh.
- Phần kiểm của VIS-01, VIS-06, DEMO-04, ASSET-03, ASSET-07, NFR-05, T-19 chỉ áp dụng cho Mã tĩnh. Chưa làm vật liệu sản xuất, rig, thay đổi tư thế, vỡ, hồi phục Hậu hay ghép cảnh d6e5. Giữ nguyên Hậu 3F, Vua 4D, r8, r12 và combat2. Đã đối chiếu 1.005 tệp trong danh sách khóa 6E trước khi sửa.

## Từ nguồn tới bản duyệt

Lượt r1 đã căn biến đổi vào lưới, giữ gốc tại tâm ô. Cảnh đầy đủ cho thấy khe nhỏ ở hông và yên, dưới hai giày, tay và cán giáo, tay và quai khiên. Kiểm tra hình học chặn bản giảm lưới ở vạt áo có ba cạnh rời. Không dùng r1 làm đầu vào.

Lượt r2 dựng lại từ M3B. Nâng cục bộ đệm yên tối đa 0,36 mm, giảm dần tới mép và mặt dưới. Nâng hai bàn đạp 0,10 mm, đưa giáo về trước 0,09 mm và xoay khiên quanh trục Y qua điểm ngoài cùng khoảng −0,29°. Chỉnh hướng pháp tuyến theo thể tích có dấu của khung và dây. Giữ nguyên cơ thể, tư thế, nếp áo và ngựa. Chỉ loại cạnh và đỉnh không có mặt sau khi giảm các lớp vải trên bản xem. Mức giảm lưới dành cho soi cận, chưa phải ngân sách game.

Lượt r2 có đủ năm điểm tựa của kỵ sĩ và hai đầu dây dưới. Ở cả BLEND và GLB chưa có mặt tiếp xúc giữa yên và ngựa, hai đầu dây trên và yên. Lượt r3 hạ yên 0,05 mm, đưa về phía cổ ngựa 0,025 mm. Đầu trên mỗi dây vào trong 0,18 mm và về sau 0,08 mm, giảm dần về 0 ở phần dưới. Tăng mức giữ chi tiết yên của bản xem từ 85 nghìn lên 140 nghìn tam giác để giữ nét chạm và đường sống yên khi soi gần.

## Cách đọc phép kiểm

- `audit.json` ghi kích thước mm theo thứ tự ngang, sâu, cao, lưới từng phần, nguồn và SHA-256. `contacts` là khoảng cách nhỏ nhất lấy mẫu từ đỉnh đến mặt. Trên dây có ít đỉnh, mẫu này có thể cách mặt khung dù hai phần giao nhau giữa các đỉnh.
- `blender/contacts.json` kiểm giao mặt thực trên từng cặp sau khi mở lại. Hộp bao ghi tâm mặt của phần thứ nhất trong hệ Mã. Cần phân biệt điểm tì, phần lồng trong khớp và xuyên lộ. Với dáng tĩnh này, cho phép ép nhẹ giữa ngón và vật cầm, đế giày và mặt đỡ, hông và đệm, yên và lưng ngựa. Đầu dây phải ăn vào ngàm. Số cặp mặt không đo độ lún hay diện tích chịu lực.
- `validator.json` đối chiếu cấu trúc và kích thước thực sau khi nạp Three.js. `chrome/checks.json` lưu dấu tệp, ảnh, lớp hiện và lỗi. Trang nhúng GLB, không tải tài sản qua mạng.

## Chụp gối, bắp chân và bàn đạp · r6b đã duyệt

Ngày 26/12/2026, chủ dự án chỉ ra chụp gối r5 nằm dưới nếp gập trong ảnh nghiêng phân màu và cung cấp ảnh bàn đạp vòm ôm giày. Chỉnh `knight_rider.figure` ở vùng gối và cẳng chân, dựng lại `frameL` và `frameR`. Giữ nguyên thân trên, giày, hai dây và các phần khác. Dùng ảnh nội bộ để so hình thể. Chi phí 0.

Mở `artifacts/knight/r3/index.html` trong Chrome. Bật **Phân màu từng lớp**, chọn **Gối và bàn đạp · Trên ngựa** để đối chiếu ảnh lỗi rồi **Vòm bàn đạp · Chéo** để xem chỗ đặt chân. Các góc **Vòm bàn đạp · Trước**, **Vòm bàn đạp · Sau** và **Riêng bàn đạp và dây** cho thấy khoảng hở và chỗ lắp dây. Đã lưu bản trước tại `artifacts/knight/fit/before-r6b/`.

### Thay đổi hình thể

- [Giáp chân](../../blender/characters/knight/greaves.py) nối lên phần đùi ở phía trên nếp gập. Tâm thiết kế của chụp từ 37,58 lên 39,32 mm. Xoay chụp ra ngoài theo hướng đùi mở, đưa đai và chốt lên cùng, hạ viền phía khoeo. Dịch phần nở nhất của bắp chân lên, đi nét lượn mềm về mắt cá, giữ sống trước ống chân.
- [Hai bàn đạp](../../blender/characters/knight/stirrups.py) dùng một đường cong liên tục từ mặt đỡ qua hai bên tới đỉnh vòm, có bề dày, gờ bo và ngàm liền để lắp đầu dây. Lượt thử r6 làm chiều ngang cả quân hẹp 0,26 mm. Lượt r6b mở mép ngoài của bệ theo bề ngang gốc, giữ lòng vòm ôm giày. Giữ phép kiểm kích thước và khóa nguồn.
- Trong `fit-detail.jpg`, cột trái là trước và cột phải là sau. Cả hai bản dùng cùng góc nhìn và màu lớp trong Chrome. `compare.jpg` có ba cột gồm Blender trước, Blender sau, Chrome sau. Ảnh gốc của từng góc nằm trong `blender/` và `chrome/`.

### Kiểm tra r6b


| Bản | Tam giác | SHA-256 |
|---|---:|---|
| `knight.blend` | 5.751.649 | `fc503a8cd870f47fd06b5d27a90767b033c42c9bfffbe3cc383e9e72efe5641c` |
| `knight.glb` | 1.137.261 | `b32c7306e3edda8e4ad1fa2b3679d666affa405ebc2e7335513a844200238392` |
| `index.html` | Cùng GLB | `30a22d2f2f131404833a39ce05c5308dd8e03b45f0d5099615bf94aaabba3ca0` |

- Kích thước toàn quân khớp r5, GLB rộng 39,9684 mm, sâu 54,9991 mm, cao 87,0224 mm. Sai lệch tọa độ góc tam giác khi nhập lại 0 mm. So dấu chín lưới không sửa, đồng thời đối chiếu tọa độ các mặt kỵ sĩ nằm trọn phía trên mặt cắt. Trong GLB, 119.242 tam giác dưới 26,61 mm giữ nguyên. Xem `unchanged-blend.json`, `unchanged-glb.json` và `fit.json`.
- Đo trực tiếp hai chân trên GLB. Điểm nhô về trước nhất của chụp gối từ Z 38,17 lên 39,49 mm. Ở Z 31 mm, bắp chân thu từ 2,80 còn 2,61 mm. Ở Z 34,95 mm, bề ngang tăng từ 3,60 lên 3,72 mm.
- `blender/legs.json` ghi khoảng cách từ giày tới lòng bàn đạp theo ba tia ở mặt cắt Y −6,36152 mm. Tia đứng qua tâm bàn đạp đo khoảng hở từ mu tới đỉnh vòm. Hai tia ngang đo ở Z 25,35 mm. Đây là số đo tại mặt cắt đã chọn. Kiểm riêng giao mặt trên toàn vùng chân tới chỗ ráp đùi. Khoảng hở trên mu giày cả hai bên từ 1,55 còn 0,55 mm. Hai bên hông giày từ 0,56 và 0,78 còn 0,26 và 0,48 mm, đổi bên theo chân.
- Kỵ sĩ và hai khung kín, không có cạnh rời. Mỗi khung có 10.416 mặt tứ giác. Trong 497.213 tam giác vùng chân ở BLEND và 491.706 ở GLB, không phát hiện tự giao giữa các tam giác không chung đỉnh. Khung chỉ chạm giày ở mặt đỡ dưới đế, mỗi bên 326 cặp mặt ở BLEND và 364 ở GLB. Hai đầu dây dưới lồng vào ngàm. Giữ 10/10 điểm tựa. Kiểm 66 cặp lưới GLB, có giao mặt ở 14 cặp trong `pairs.json`.
- Dựng từ M3B theo bốn lệnh README với `$take = 'r6b'`. Đã chạy Ruff, 28 bài Python, 8 bài Node và kiểm cú pháp JavaScript. GLB 25.046.992 byte, Validator báo 0 lỗi và 0 cảnh báo. Mở lại BLEND trong Blender 5.3 và trang ngoại tuyến trong Chrome 159 tại đường dẫn r3 sau khi thay. Không thay phần dùng chung, không chạy lại 3F/4D.
- Xem 42 góc mỗi bản ở tư thế ngồi tĩnh, gồm toàn quân chính diện, hai bên, chéo, sau, đáy, ẩn và lắp lại các lớp. So `profile` và `bend` thấy đỉnh chụp phủ nếp gập, khoeo còn lõm, viền và chốt bo mềm. Ở góc ngang chỉ thấy cạnh hẹp của khung. Trong `instep`, `arch`, `step` và `rear` thấy vòm thu dần lên mu, đế tì lên bệ, gót nhô về sau. Hai bảng `blender-views.jpg` và `chrome-views.jpg` lưu toàn bộ góc kiểm. Giữ độ dày của tượng chạm. Chưa xác nhận khớp tuyệt đối với ảnh, chưa kiểm chuyển động. Chủ dự án đã duyệt mỹ thuật ở tư thế tĩnh.

## Giáp gối, cẳng chân và bàn chân · Lưu đối chiếu r5

Ngày 26/12/2026, chủ dự án yêu cầu sửa dáng thô ở bắp chân và bàn chân, cho phép chỉnh `knight_rider.figure` và thay trực tiếp bản duyệt. Dựng lại từ M3B với `$take = 'r5'`. Sau kiểm tra, dùng đường dẫn đang có `artifacts/knight/r3/`. Bản ngay trước lượt sửa chân được lưu tại `artifacts/knight/legs/before-r5/`. Giữ nguyên nguồn, bản khóa, tư thế ngồi và phạm vi Mã tĩnh. Chủ dự án quyết định mỹ thuật.

### Cách xem

- Trong Chrome, chọn **Hai chân · Ẩn bàn đạp** để thấy dáng ngồi, **Giáp chân · Trái** và **Giáp chân · Phải** để so đường cong. Chọn **Chân trái** hoặc **Chân phải** để lắp lại bàn đạp. **Đặt lại** hiện cả quân.
- `compare.jpg` gồm ba cột Blender trước sửa, Blender sau sửa và Chrome sau sửa. Xem từ trên xuống theo thứ tự chính diện, nghiêng, sau, chụp gối, mu chân và mặt đế. Hai bảng `blender-views.jpg` và `chrome-views.jpg` cho xem toàn bộ góc kiểm.

### Chi tiết từ năm ảnh mẫu

Dùng lại năm ảnh tại `Downloads/knight` liệt kê bên dưới. Chi phí 0, xử lý cục bộ. [Mã dựng chân](../../blender/characters/knight/greaves.py) dùng cùng đường cong cho hai độ phân giải, nối trực tiếp vào đùi ở mặt cắt nghiêng trên gối. Giữ UV cũ phía trên, đặt UV chân trên ô kế bên để tránh chồng. Màu ngà dùng duyệt hình thể, không sao chép bề mặt thép hay hoa văn vật liệu.

| Hướng mẫu | Chi tiết trên mô hình và ảnh kiểm |
|---|---|
| Chính diện | Chụp gối lồi, mép kép, đầu dưới thu nhọn, sống dọc ống chân. Đầu gối hướng hơi ra ngoài theo đùi. Xem `leg.png`, `knee.png`, `legs.png`. |
| Hai bên | Lưng bắp chân nở phía trên, lượn về cổ chân thon. Đai gối nối nút tròn bên hông, gấu giáp hạ xuống hai mắt cá. Bốn đường gập cong ôm mu giày, mũi bo, đường ráp gót và gót thấp. Xem `greave.png`, `opposite.png`, `boot.png`, `heel.png`. |
| Sau | Chốt trên đai, đường khoét cong dưới khoeo, đường dọc sau ống chân và cung viền sau gót. Xem `calf.png`. |
| Dưới | Đế có gờ kín, đầu tròn, eo thắt và đường ngang phân gót. So `outsole.png` khi ẩn bàn đạp với `sole.png` khi lắp lại. |

Tỉ lệ ảnh đứng được chuyển sang tư thế ngồi với bàn đạp cố định. Các nếp gập và đường chạm nổi liền trong lưới kỵ sĩ, chưa tách để chuyển động độc lập. Không xác nhận khớp ảnh 100% hoặc sẵn sàng cho rig.

### Kiểm tra r5

| Bản | Tam giác | SHA-256 |
|---|---:|---|
| `knight.blend` | 5.684.309 | `b6ca8235f55e84333fa1c97096167364889c9e79fbf468a1ac480b9715ead3a2` |
| `knight.glb` | 1.068.079 | `4dbfd6902190b334620e5a26f44fbb40a2abda231fa654a5d8068bb7d70c1a30` |
| `index.html` | Cùng GLB | `df836279cd1a9b3cf94e4d799a7c429eaf453c6d79c4a27828f39ca60fb69bcd` |

- Tại Z 28,9 mm, bề ngang cổ chân trái trên GLB từ 3,95 còn 2,18 mm. Ở Z 33,3 mm, bắp chân rộng 3,80 mm. Bỏ điểm gãy cũ ở Z 30,9 mm. Sau các bản thử đã xử lý giao mặt ở gót, gợn hai bên giày và đường ngang trên chụp gối.
- So với r4, kích thước toàn quân không đổi. Kiểm dấu 11 lưới còn lại ở cả hai bản, lưu `unchanged-blend.json`, `unchanged-glb.json`. Đối chiếu riêng tọa độ góc các tam giác nằm trọn phía trên mặt cắt, cách mặt cắt hơn 0,001 mm. Kết quả khớp ở cả hai bản.
- Lưới kỵ sĩ không có cạnh hay đỉnh rời, cạnh nhiều mặt hay biên hở. Hai tay áo riêng vẫn giữ biên gốc. `blender/legs.json` kiểm 465.131 tam giác ở BLEND và 460.937 ở GLB có ít nhất một đỉnh thấp hơn 40,5 mm. Không phát hiện tự giao giữa các tam giác không chung đỉnh. Chân chỉ chạm hai mặt bàn đạp. Mỗi bên có 394 cặp mặt tại đế, tâm mặt phía giày cao 24,56–24,61 mm. Đây là điểm ép đỡ bàn chân. Giữ 10/10 tiếp xúc cũ. Kiểm thêm 66 cặp GLB trong `pairs.json`.
- Xem 35 góc mỗi bản trong Blender Workbench và Chrome ở khung tĩnh, gồm cả kiểm lớp và tư thế ngồi trên ngựa. Bàn đạp che một phần các đường gập khi lắp. Khi soi cận, gờ chạm ở mép giày và chốt gối mềm hơn mẫu thép. Vài vệt sáng nhỏ còn thấy sát đường nối ở khoeo. Chưa duyệt mỹ thuật. GLB 23.626.584 byte dành cho xem cận, chưa tối ưu cho game.
- Cùng môi trường r3. Chạy bốn lệnh README, Ruff, 28 bài Python, 8 bài Node và kiểm cú pháp ba tệp JavaScript. Sai lệch góc tam giác khi nhập lại bằng 0 mm, Validator báo 0 lỗi và 0 cảnh báo. Chrome kiểm lớp, tải lại, di động, tương tác, lỗi GLB và phục hồi. Không chạy lại 3F/4D.

## Giáp eo và vạt hông · Lưu đối chiếu r4

Theo yêu cầu ngày 26/12/2026, thay riêng `knight_rider.fabric`. Dựng lượt `r4` bằng bốn lệnh trong README rồi thay toàn bộ bản duyệt tại đường dẫn cũ `artifacts/knight/r3/`. Bản trước khi thay ở `artifacts/knight/armor/before-r3/`. Giữ nguyên nguồn M3B và các lượt lịch sử. Có thể xem `compare.jpg` theo ba cột từ trái sang phải gồm Blender trước sửa, Blender sau sửa và Chrome sau sửa. Năm hàng lần lượt là trước, trái, phải, sau và dưới.

### Đối chiếu ảnh và tư thế

Đọc năm ảnh chủ dự án cung cấp trong `Downloads/knight` trên máy. Dùng bố cục và đường bao. Giữ màu ngà của bản duyệt, không đưa ảnh, vật liệu kim loại, đinh tán hay mép thép mỏng vào tài sản. Không dùng dịch vụ ngoài, chi phí 0.

| Ảnh | Chi tiết áp dụng cho dáng ngồi |
|---|---|
| Kỵ sĩ giáp bạc chính diện-1 | Bám sát chân đai, hai cung ngắn ở giữa. Thu gấu lên hai bên để mở hẳn trước đùi và gối. |
| Hiệp sĩ bạc nhìn nghiêng nền xám-2 và Chân dung nghiêng phải phản chiếu-4 | Đường gấu chéo, góc thấp về sau. Hai tấm rời ôm mặt ngoài đùi, có viền tròn, sống tỏa từ đai và ba gờ chạm cong. |
| Hiệp sĩ giáp nhìn từ dưới-3 | Giữ khoảng mở giữa hai chân, dựng mặt trong và thành mép kín quanh mỗi vạt. |
| Mặt sau hiệp sĩ giáp bạc | Xẻ giữa, nâng hai nửa đuôi vạt theo gờ sau yên. Gấu eo liền vòng che chỗ thót phía trong khe xẻ. |

Ảnh mẫu là dáng đứng. Hướng rủ và độ dài hai vạt theo đùi đang dang và yên cố định nên đường bao không trùng tuyệt đối với ảnh. Mũ, vai và yên là mốc chọn nét chạm. [Mã dựng](../../blender/characters/knight/armor.py) dùng ba khối kín trong một lưới có UV và ba nhóm chọn `Waist`, `Tasset_L`, `Tasset_R`. Độ dày nền thiết kế 0,78 mm theo hướng đùn, bo về 0,42 mm ở mép, có thay đổi cục bộ tại gờ và rãnh. Không tạo rig.

### Kiểm tra bản thay thế

| Bản | Tam giác | Ngang × sâu × cao (mm) | SHA-256 |
|---|---:|---|---|
| `knight.blend` | 5.415.187 | 39,9697 × 54,9990 × 87,0238 | `d30a8e3977b028e4bfe4de2d2ba6bff2e639fbd2c7b0a56b017bde0823d80a29` |
| `knight.glb` | 627.279 | 39,9684 × 54,9991 × 87,0224 | `c2cea613a184a7af586dfa842b5aade309cc9e7fa3eabef466554c1697712794` |
| `index.html` | Cùng GLB | 18.048.173 byte | `5373fdb1e9ea617dc941f4321f81f38434dbb5b076bcee6684a84bb5154135f5` |

- Đối chiếu 11 lưới với r3 trước sửa. BLEND khớp biến đổi, quan hệ cha, tọa độ, pháp tuyến, cạnh, mặt, UV, nhóm và chỉ số vật liệu. GLB khớp từng byte vị trí, pháp tuyến và chỉ số. Lưu dấu từng lưới ở `unchanged-blend.json` và `unchanged-glb.json`.
- `audit.json` và `blender/armor.json` ghi riêng giáp mới có 47.172 đỉnh, 47.168 tứ giác, 94.336 tam giác khi xuất. Cả hai bản có 3 thành phần kín, 0 biên hở, 0 cạnh hay đỉnh rời, không phát hiện giao giữa các tam giác không chung đỉnh. Hai tay áo giữ biên gốc. Sai số góc tam giác sau nhập lại 0 mm. Validator báo 0 lỗi và 0 cảnh báo.
- Kiểm 66 cặp lưới GLB, lưu 14 cặp có giao mặt ở `pairs.json`. Còn đủ 10 chỗ tựa cũ trong BLEND và GLB, hai đường ráp tay áo, giáp tiếp xúc với thân dưới đai và hai đầu vạt ép nhẹ lên sườn yên ở cao độ 36,24–37,02 mm. Không có giao với ngựa hoặc chóp sau yên. Không đo độ ép cực đại.
- Mở lại BLEND và trang ngoại tuyến sau khi thay. Đã xem 26 góc mỗi bản ở khung tĩnh, gồm toàn thân, cận hai bên, trước, sau, đáy và chéo. So `hip.png` với `bare.png` thấy phần eo thót đã được che. Ở `waist.png` thấy hai đùi, mảng nhọn giữa hai đùi thuộc thân gốc. Ở `under.png`, `armor.png`, `lining.png` thấy rõ bề dày và mặt trong. Góc chơi có khiên che một phần vạt trái. Bóng cánh tay ở Chrome làm gờ bên phải khó nhìn hơn Blender. Chưa kiểm chuyển động hoặc vật liệu thành phẩm.
- Cùng môi trường với r3. Chrome kiểm 26 góc và lớp, tương tác, màn hình hẹp, tải lại, lỗi dữ liệu nhúng và mở lại. Ruff, 28 bài Python, 8 bài Node và kiểm cú pháp ba tệp JavaScript đều qua. Chưa chạy lại 3F/4D, không thay mã dùng chung.

## Kết quả r3 trước khi thay giáp · Lưu đối chiếu

| Bản | Tam giác | Ngang × sâu × cao (mm) | Dư khi xoay (mm) | SHA-256 |
|---|---:|---|---:|---|
| `knight.blend` | 5.583.482 | 39,9697 × 54,9990 × 87,0238 | 2,3113 | `554fbfe1cd9205f0e50da301b08f8253831c2a6d44b633d133406040b257f1c2` |
| `knight.glb` | 564.943 | 39,9684 × 54,9991 × 87,0224 | 2,3093 | `0e6457ee76dabd0980b3a18b9657c353098b8c826e89ca15a3e189a2fcb4221b` |
| `index.html` | Cùng GLB | 16.567.322 byte | | `ffae62d7ca5f2ba07588cd8b73d22ff6898eafabb0b8f46efb51a22c3a66cc29` |

- Mở lại BLEND, xuất ở bản sao trong bộ nhớ, nhập lại GLB. Sai số lớn nhất tại góc tam giác so với lưới đã giảm là 0 mm. Tâm XY và đáy Z của cả hai bản trong 0,001 mm. Validator 2.0.0-dev.3.10 báo 0 lỗi, 0 cảnh báo.
- Cả hai bản có giao mặt tại 10/10 cặp kiểm. Tâm mặt phía kỵ sĩ ở vùng hông cao 40,67–41,91 mm, hai chân 24,55–24,60 mm, tay phải nắm giáo 50,54–55,08 mm, tay trái nắm quai 52,54–54,41 mm. Yên tì lưng ngựa, hai đầu mỗi dây lồng vào khung và yên. Kiểm bổ sung 66 cặp khác lưới trên GLB nhập lại bằng `artifacts/knight/pairs.py`, lưu `pairs.json`. Ngoài 10 cặp trên chỉ có đường ráp vạt tại đai và hai đường tra tay áo với thân. Chưa đo xuyên cực đại từng mặt hoặc tự giao toàn lưới.
- Xem ảnh Blender Workbench từ CLI và ảnh Chrome ở tư thế nghỉ khung 1. Hai bảng `blender-views.jpg`, `chrome-views.jpg` gồm 0°, 45°, 90°, 180°, 270°, 315°, góc chơi, đáy, riêng kỵ sĩ, nắm giáo, ẩn khiên, sau yên, hai giày, riêng bộ yên, quai khiên, dưới giày và hông ẩn vạt. Bảng `compare.jpg` từ trái sang phải là Blender r1, r2, r3 và Chrome r3. Các bảng ảnh ghép cục bộ bằng FFmpeg, lệnh README dựng từng ảnh.
- Nhận ra dáng mũ, giáo, bờm và hình thoi trên khiên. Góc trái khiên che bàn tay, góc nhìn từ trên vào quai cho thấy ngón ôm quai. Ở hai bên, giày nằm trên mặt ngang bàn đạp. Góc dưới thấy đủ bốn móng và khoảng giữa các chân. Không thấy xuyên lộ lớn tại những vùng đã xem. Nét nhỏ ở viền yên và trên khiên mềm hơn trong Chrome. Giữ biên hở có sẵn của ba lớp vải. Chưa kiểm chuyển động, chưa đánh giá màu và độ bóng thành phẩm.
- Windows, Blender 5.3.0 (02f0899d78e3), Python 3.14.2, Node 24.22.3, npm 11.19.1, Three.js 0.187.0, Chrome 159.0.8154.113. Chạy bốn lệnh ở README với `$take = 'r3'`. Chrome kiểm 18 góc, lớp, phân màu, kéo xoay, zoom, đặt lại, màn hình hẹp, tải lại, lỗi GLB nhúng và mở lại bản đúng. Không có yêu cầu mạng hoặc lỗi ở trang thật. Thử từ chối đường dẫn `..` và bắt lại lỗi tựa yên r2.
- `python -m ruff check blender`, `python -m unittest discover -s blender/tests` (28 ca), `npm.cmd --prefix web-preview test` (8 ca) và `node --check` cho ba tệp mới đều qua. Bản sao thử ở `artifacts/knight/catalog-test/web-preview` chạy `npm.cmd run build` và `npm.cmd run smoke` cho danh mục Hậu hiện có, ba tư thế và sáu góc, phục hồi 404. Vite báo gói JavaScript danh mục 653,27 kB. Không thay mã chung hoặc bản xuất Hậu, Vua. Không chạy lại toàn bộ 3F/4D.
