# Vua 4A · Kiểm toán và dựng lại hình thể

**Cập nhật 22/12/2026** · Chủ dự án yêu cầu thay riêng ngai Vua trong lượt chỉnh 4C. Bảng và ảnh ngai bên dưới áp dụng cho đợt 4A trước khi thay. Xem [hình học, mã băm và kiểm tra mới](king-motion.md) và [ADR-026](../decisions/026-king-seat.md). Hình thể Vua đứng, kiếm và bao giữ nguyên.

Ngày 21/12/2026 · Nhánh `feat/king-4a` từ `16fdf1d` · **Chủ dự án đã duyệt hình thể lượt 6 và mở 4B.** Bản chốt tại `152e048`.

## Phạm vi và trách nhiệm

Chủ dự án yêu cầu dựng lại các bộ phận của Vua, tham khảo cách làm Hậu 3F. Căn cứ *tài liệu 2.md* §IV và VIII (SHA-256 `b048ebf6449f9a7993eb8450bfdbe111e16478950aa025d7f02c7ab20e1e0911`), *tài liệu.md* §2, 4–6, 11 và *tài liệu thêm.md* §3, 4.2, 10, 14, 17. Xem [đặc tả](../SPEC.md), [nền](foundation.md), [quyết định 4A](../decisions/023-king-form.md), [đối chứng 3F](queen-sync.md) và [lệnh dựng](../../README.md).

Codex thực hiện kiểm toán, dựng hình, tích hợp và tự kiểm tra. Hai tác vụ hỗ trợ cùng nhóm thực hiện phần đạo cụ và trình xem. Chưa có đánh giá độc lập. Dùng nguồn cục bộ, không mua tài sản hay gọi dịch vụ dựng hình tính phí. Không sửa M3B, dữ liệu khóa Hậu hoặc thư mục game-ready.

## 4A.1 · Nguồn và tư thế

Kiểm tra mã băm qua `master()` trước khi đọc. Các đường dẫn dưới đây tính từ `assets/masters/m3b/`. Đơn vị mm, Blender Z hướng lên. Ảnh nguồn khung 1 và `audit.json` ở `artifacts/king-4a-review/`.

| Cảnh | Lưới | Tam giác | Ghi nhận |
|---|---:|---:|---|
| `rest-masters/king_body.blend` | 4 | 1.548.563 | 61,568 × 26,300 × 111,013. Thân, tà và hai ống tay |
| `rest-masters/king_cloak.blend` | 5 | 3.048.113 | 62,222 × 31,629 × 111,013. Thêm áo choàng |
| `rest-masters/king_sword.blend` | 1 | 1.046.764 | Kiếm rời, điểm thấp nhất Z khoảng −4,6 |
| `posed-targets/king_sheathed.blend` | 2 | 2.153.832 | Chỉ có kiếm và bao |
| `posed-targets/king.blend` | 8 | 6.699.733 | Cụm Vua ngồi, cầm kiếm trong bao |
| `centered/king.blend` | 8 | 6.699.733 | Cụm ngồi dịch khoảng (0,819, 9,666, 0), kích thước 44,257 × 47,004 × 95,247 |

- Đứng. Đối chiếu `rest-full`, `body-full`, `body-bare` ở 0°, 45°, 90°, 135°, 180°, 225°, 270°, 315°. Xem mặt trước, đỉnh đầu 45°, lưng áo choàng, đáy 0°, dưới gấu 20°, thân và chân trước sau, hông 40°, gối 85°, giày 40°, cánh tay ±20°, nách ±40°, ống tay khi mặc và tách riêng ±66°, mu và lòng bàn tay ±90° và ∓65°. Vai, nếp ngực, đai, tóc, râu và vương miện dính vào `king_body.figure` gồm 430.297 đỉnh, 860.590 tam giác, một khối kín. Ẩn ba lớp vẫn thấy áo. Tay có ngón và móng riêng về hình dáng. Hông nối liên tục tới giày.
- Cả hai cảnh đứng có 73 mốc trùng nhau, gồm mốc từng ngón. Vị trí gối, cổ chân theo các bộ mốc không hoàn toàn nhất quán, ví dụ X cổ chân trái 9,1 và 5,2. Chưa dùng mốc để đặt xương. Bán kính khi xoay dáng dang tay có áo choàng là 31,552, vượt nửa ô 60 mm khoảng 1,552. Đây là tư thế làm mẫu.
- Ngồi. Xem `target-full` 0° và 315°, `seat-full` đủ tám hướng, `seat-bare` bốn hướng, đùi 25°, tay nắm −35°, ngón cái −125°, lòng tay 40°, tay vịn 35°, điểm tì 90°, hông 15°, lưng 135° và đáy 0°. Tay phải ôm chuôi, ngón trái áp áo trên đùi, tay áo tì tay vịn, choàng ép vào ghế. Có chấm tối sau lưng và nếp hẹp ở hông cần đối chiếu khi tạo dáng sau này. Đỉnh cụm là bao kiếm, phần người cao khoảng 92,23. Bán kính ngoài cùng thuộc ngai 29,634, còn 0,366 tới biên quay. Kiếm ở 26,348.
- Kiếm. Xem `sword-full` và `pair-full` 0°, 90°, 180°, chắn tay 35° và nhìn từ dưới miệng bao. Ba tia tại X −17,265, −16,265 và −15,265, Y −25,114 gặp thành trong ở Z thế giới khoảng 88,635, 90,348 và 88,635. Miệng ở gần Z 58. Không thấy mặt bịt ngang miệng. Không có nguồn riêng cho dáng đứng cầm kiếm.
- Hai tay áo và tà có lần lượt 1.265, 1.457 và 3.789 cạnh biên. Với áo choàng, 153.962 cạnh biên tạo 76.981 cặp trùng vị trí. Ngai có 180.832 cạnh tương ứng 90.416 cặp. Phân biệt đường tách UV và mép cần dựng lót. Kiếm và bao nguồn thiếu UV.

## 4A.2 · Phân loại và phương án đã duyệt

| Phân loại | Vùng và cách xử lý |
|---|---|
| Giữ nguyên | Tư thế, tỷ lệ, thần thái, nét chạm, dáng ngón, lòng bàn tay và thế đặt giày. Dùng phần chân và bàn tay phù hợp từ nguồn |
| Chỉnh sửa | Chiếu lại nét mặt và nếp áo theo tiết diện. Làm dịu nếp tự giao, nối đường trùng của choàng và ngai. Giữ hoa văn bao ở hai mặt rộng |
| Tách | Thân, vương miện, tóc cùng râu, áo thân, đai, ống trái, ống phải, tà và choàng. Kiếm, bao và ngai có ba cảnh độc lập |
| Dựng lại | Thân từ hông qua vai tới cổ và đầu, cánh tay qua khuỷu đến cổ tay. Nối ở cao độ hông 61,5 và tay 59,5. Dựng viền trong vương miện, lưng tóc và râu, cổ áo, lỗ tra tay, đai và lót |
| Loại khỏi bản sản xuất | Phần áo, đai và chỏm tay áo liền thân đã thay, đỉnh tách trùng đã xác minh. Giữ nguyên ở nguồn lưu trữ |

## 4A.3 · Mô hình bàn giao để duyệt

Mở `assets/characters/king/model.blend` trong Blender. Ẩn `COL_Clothing`, sau đó tắt `Crown` và `HairBeard` để xem riêng `Body`. Trong Chrome mở trực tiếp `validation/latest/king-4a/index.html`. Chọn **Phân màu từng lớp** để xem ranh giới. **Đặt lại** khôi phục đủ lớp và chính diện. Chuyển sang từng đạo cụ bằng danh sách mô hình.

| Tệp GLB cùng thư mục trang xem | Kích thước X × Y × Z cục bộ (mm) | Tam giác |
|---|---|---:|
| `king.glb` | 61,568 × 31,588 × 111,013 | 1.391.926 |
| `sword.glb` | 10,257 × 2,942 × 49,842 | 83.740 |
| `scabbard.glb` | 6,210 × 2,550 × 37,080 | 335.544 |
| `king_throne.glb` | 42,622 × 33,333 × 68,501 | 315.000 |

- `KingRoot` có `Body` 441.392 tam giác, `Crown` 80.690 và `HairBeard` 222.432. Tóc và râu là hai vỏ kín trong cùng một đối tượng theo đầu. Cơ thể một khối liên thông, ngón liền bàn tay, giày liền chân. Tia từ dưới hai đế xác nhận chạm sàn trong 0,03 mm.
- Sáu lưới áo gồm `Tunic` 66.944, `Belt` 28.704, `Sleeve_L` và `Sleeve_R` mỗi bên 45.248, `Robe` 101.376, `Cloak` 359.892 tam giác. Lót cách ngoài theo bán kính thiết kế 0,19 mm tại tà, 0,24 mm tại áo thân và tay. Đây là độ lệch dựng, chưa đo độ dày nhỏ nhất theo pháp tuyến. Tia xuyên khoang và ảnh từ dưới cho thấy hai ống và gấu mở. Mép nối mặt ngoài với lót.
- Ba cảnh `assets/props/{sword,scabbard,king_throne}/model.blend` có gốc riêng ở chuôi, miệng bao và đáy ngai. Kiểm tra `Grip_Handle`, `Guard`, `Grip_Scabbard`, `Rim`, `Grip_L/R`, `Seat`, `Rail_L/R` trong 0,01 mm từ mặt lưới. Tia dọc trục bao đi được ít nhất 36 mm. Khi trả kiếm và bao về phép đặt ngồi M3B, không phát hiện giao tam giác giữa chúng. Chưa thử rút kiếm hoặc gắn tay.

### Tiếp xúc ở dáng đứng

Không thấy cạnh biên hở, cạnh chung quá hai mặt, đỉnh hay cạnh rời. Kiểm tra BVH không phát hiện tự giao giữa các tam giác không chung đỉnh trên chín lưới và ba đạo cụ. Các lớp vẫn chồng nhau có chủ đích. Bảng ghi số cặp tam giác giao nhau, trái trước phải sau. Khoảng Z là giới hạn kiểm tra theo tâm tam giác của lớp đang xét trong `blender/characters/king/contacts.py`.

| Hai lớp | Cặp | Z cho phép (mm) | Vùng và lý do |
|---|---:|---|---|
| Vương miện / thân | 3.571 | 101–105 | Vành ôm đầu |
| Tóc râu / thân | 6.510 | 83–104 | Mai, gáy, mép râu bám mặt và cằm |
| Tóc râu / vương miện | 2.391 | 101–104 | Tóc luồn dưới vành |
| Áo thân / thân | 706 | 76–91 | Cổ và nách ôm thân |
| Áo thân / tóc râu | 5.922 | 81–91 | Râu tì ngực, tóc phủ cổ áo |
| Đai / áo thân | 3.024 | 68–71 | Đầu nếp áo ép dưới đai |
| Tà / đai | 3.446 | 66–68 | Mép trên giấu trong đai |
| Ống tay / thân | 415 và 431 | 77–86 | Chỏm vai, nách khép |
| Ống tay / áo thân | 1.742 và 1.739 | 75–89 | Đường tra tay |
| Choàng / ống tay | 1632 và 1524 | 65–87 | Choàng tì vai và mặt ngoài hai tay áo |

Lệnh dựng dừng khi có tự giao nêu trên, cặp lớp ngoài danh sách hoặc vượt khoảng Z. Giới hạn theo chiều cao chưa phân biệt mọi điểm trong cùng một dải. Phải xem ảnh khi thay đổi các vùng này.

### Đối chiếu hình ảnh

Các lượt tĩnh ở khung 1. Ảnh Blender ở `artifacts/king-rN/`, Chrome ở `artifacts/king-4a-web/rN/`. Thay N bằng số lượt. Dùng các góc đứng của 4A.1, thêm `body-skin` tám hướng, `body-Tunic-25` và `body-Belt-25`. Chrome xem toàn thân và cơ thể riêng tám hướng, dưới đáy, gấu, hai cổ tay, lòng ống rời, đầu, mặt, ngực, lưng, hông, gối, giày, nách, mu và lòng bàn tay. Mỗi đạo cụ có tám hướng, trên, dưới và cận chuôi, miệng hoặc ghế.

| Lượt | Quan sát và xử lý |
|---|---|
| 1 so với nguồn | Bậc ở viền tay, đường râu sát hàm, vai nhô qua choàng. Tóc râu có 508 cặp tự giao, choàng 11 và vùng giày 1. Loại ảnh Chrome `body-*` lượt này vì hộp chọn nhóm chưa tắt hết lớp |
| 2 so với 1 | Sửa mép tay, đầu và kiểm tra trực tiếp lớp hiện trong Chrome. Còn một cặp tự giao ở choàng và lộ da vai khi ẩn choàng |
| 3 so với 2 | Chỉnh lỗ tra tay, mép đai và dưới ria. Còn bốn cặp tự giao ở mặt trong râu |
| 4 so với 3 | Làm dịu vùng râu cục bộ. Không còn cặp tự giao theo phép đo. Xem lại mặt trước, dưới tay, gấu và vai cả khi ẩn choàng |
| 5 so với 4 | Cố định thứ tự mặt vành vương miện khi dựng lại. Đối chiếu toàn thân và cận cảnh trong `artifacts/king-4a-01/r5-bl.png` và `r5-web.png` |

Đối chiếu kiếm và ngai ở `artifacts/king-props-02/grid-sword.png` và `grid-king_throne.png`. Cạnh kiếm mảnh nhìn ngang, chắn tay và chuôi giữ dáng. Nét chạm bên và sau ngai còn rõ, vệt sáng ngang và vết sứt sát chân đế vẫn hiện như nguồn. Bao lượt 02 có răng cưa rõ ở dây trang trí. Lượt 03 giữ mẫu dày trên hai mặt rộng. Xem `artifacts/king-props-03/scabbard--15-9-new.png`, `scabbard-0-0-new.png` và `scabbard-45-18.5-new.png`. Vẫn thấy bậc nhỏ trên đường cong khi phóng lớn.

### Kiểm thử và khả năng dựng lại

Windows, Blender 5.3.0 `02f0899d78e3`, Python 3.14.2, Node 24.22.3, Three.js 0.187.0, Vite 7.3.8, Chrome 159.0.8154.108. Chạy các lệnh 4A trong README với tên lượt kiểm toán `king-4a-review`, kết xuất `king-r5` và Chrome `r5`. Nhật ký tại `artifacts/king-4a-01/`.

- Blender đọc 6 cảnh, kết xuất 81 ảnh nguồn và 60 ảnh mô hình cuối. Nhập lại bốn GLB, sai lệch tọa độ góc tam giác lớn nhất 0 mm theo `validation/latest/king-4a/export.json`. Ngai giữ UV. Chưa tạo UV hay bake mới cho nhân vật, kiếm và bao.
- glTF Validator 2.0.0-dev.3.10 ghi 0 lỗi, 0 cảnh báo trong `validator.json`. Chín thông tin về điểm gắn rỗng và một về UV ngai chưa dùng. Chrome kiểm tra mã băm nhúng, kích thước, 76 ảnh, giao diện 926 × 790 và 390 × 844, xoay, ẩn hiện, phân màu, đặt lại, đổi đạo cụ và phục hồi sau lỗi tải giả lập. Không có yêu cầu mạng hoặc lỗi ngoài dự kiến trong `artifacts/king-4a-web/r5/browser.json`. Chưa thử thiết bị cảm ứng thật.
- Dựng riêng chỉ từ mã Blender, cấu hình Git, chỉ mục nguồn và hai BLEND trong ADR-023. Lượt đầu ở `artifacts/king-clean-01` có cùng vị trí và tập tam giác nhưng khác thứ tự mặt và sáu thành phần pháp tuyến của vành vương miện. Sau khi sắp thứ tự, cả bốn GLB ở `artifacts/king-clean-02` và bản bàn giao trùng SHA-256. Không dùng đầu ra QA để dựng. Bảng dưới cập nhật mã Vua theo lượt 6 và giữ ba mã đạo cụ của lượt 5.

| GLB | SHA-256 |
|---|---|
| Vua | `7d538b11b3915caf33cff9a1d0455cf596ac5c40749093bce2d71786c7bd3e07` |
| Kiếm | `f3046746b190351b4dd22e05d85f9a92864739fd63ac51700c870fd1f2aa64e4` |
| Bao | `c55bc338971f17c14ef9ad3352f9abfd63d75e28c18a936914674b58bdfa0191` |
| Ngai | `b59c0e320c56dd02ce4e038afdece13ee933f2d0402bf406d38ea308920737a8` |

Đã chạy `python -m ruff check blender`, `python -m unittest discover -s blender/tests -v` (10/10), `rig_queen.py -- --check-sync`, `rig_queen.py -- --check-studies` với Blender CLI theo README và `npm.cmd --prefix web-preview run queen:check`. Tất cả thành công, gồm 5 kiểm thử web và các bài 3F. Xem `ruff.log`, `tests.log`, `queen-sync.log`, `queen-studies.log` và `queen-check.log`. Không dựng lại toàn bộ Hậu.

## Lượt 6 · Chỉnh độ rủ của áo choàng

Chủ dự án yêu cầu sửa trực tiếp bản 4A để hai bên choàng ôm cánh tay hơn. Codex thực hiện và tự kiểm tra trên nhánh hiện tại. Dùng cùng nguồn M3B và dáng đứng của lượt 5. Hạ viền từ chỗ cài áo theo dốc vai, thu hai cánh choàng ở bắp tay và giảm dần tác động xuống lưng. Dịch mặt ngoài và lót cùng nhau. Giữ độc lập với ống tay để có thể nhả vải khi tạo dáng sau này.

Bản thử thu quá sâu làm lộ ống tay qua viền. Bản thử tiếp theo còn 46 cặp tam giác tự giao ở nếp cuộn. Cả hai đều bị loại. Bản cuối chỉnh độ cong sau khi xử lý lưới chạm rồi làm dịu cục bộ. Kiểm tra riêng cho mỗi tay giới hạn tâm tam giác giao ở phía tương ứng, trị tuyệt đối của X từ 12 đến 27 mm, Y từ −1,5 đến 7 mm và Z từ 65 đến 87 mm. Mặt trong choàng ép tay áo có chủ đích. Không ghép chung lưới.

Tại Y 3 và Z 74 mm, khoảng cách ngang từ trục giữa tới mặt ngoài choàng giảm từ 29,59 và 29,58 về 24,85 mm ở cả hai bên. Vải tì dọc bắp tay và còn độ mở phía sau khuỷu. Hai đường viền đi xuống theo tay, chưa thấy tay áo xuyên ra ngoài ở các góc đã xem. Ảnh trước và sau khung 1 tại `artifacts/king-drape/compare.png`, `web.png` và `blender.png`. Xem chính diện, hai bên, chéo dưới 45°, sau vai và cận hai nách. Đối chiếu thêm 60 ảnh Blender và 76 góc Chrome của lượt 6 với lượt 5 theo quy trình trên, gồm dưới gấu, trong ống và khi tắt từng lớp.

Chạy lại các lệnh dựng, xuất và xem 4A với `king-r6` và `r6`, Ruff và 11 kiểm thử Python đều đạt. Không phát hiện tự giao theo phép đo trên. Tọa độ GLB chỉ đổi trên Cloak, ba GLB đạo cụ giữ nguyên mã băm. Dựng riêng Vua từ M3B trong `artifacts/king-drape-clean2` cho cùng SHA-256 với bản ghi đè. Chưa thử khi gập tay. Không thay phần dùng chung và không chạy lại bộ chuyển động Hậu ở lượt 6.

## Phạm vi đã duyệt và giới hạn

Đối chiếu `rest-full-0.png`, `rest-face-0.png` và `body-bare-0.png` cùng tên giữa nguồn và lượt 6. Phần vai choàng đã thu gọn. Răng giữa vương miện, tư thế bàn tay và chân giữ dáng M3B. Có đường chuyển rõ hơn ở má và dưới ria, nếp tóc và ngực mềm hơn, viền cổ tay tròn hơn. Khi ẩn choàng còn thấy đường ráp nhỏ ở vai. Chưa thấy đầu vai xuyên ra ngoài choàng ở các góc đã xem. Dưới gấu thấy cả hai đế, khoảng rỗng quanh chân và hai lớp vải. Cổ tay và gối có hình khối đơn giản. Khi ẩn tóc râu thấy rõ ranh giới vùng chạm mặt trên đầu.

Chủ dự án đã duyệt bản đứng với các khác biệt trên. Chưa gắn xương, chưa thử biến dạng, tiếp xúc động hay tạo dáng ngồi mới. Vùng ngón và chân còn lưới tam giác dày cần kiểm tra khi mở rig. Các bản sao dựng sạch trong artifacts còn trên máy do lệnh dọn bị chặn. Mã nguồn và biên bản nằm trong Git. BLEND, GLB, trang xem và ảnh là đầu ra cục bộ có thể dựng lại.
