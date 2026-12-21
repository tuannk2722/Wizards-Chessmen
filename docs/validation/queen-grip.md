# Hậu 3C · Bàn tay và tương tác

Ngày 20/12/2026, nhánh `feat/queen-sit-stand`, nền `069aac2`. Chủ dự án đã duyệt kết quả [3C](../decisions/019-queen-grip.md) sau lượt chỉnh ba vật nhỏ và mở [3D](queen-gait.md). Codex dựng, kiểm thử và tự rà soát. Chưa có đánh giá độc lập. Dùng công cụ cục bộ, không phát sinh credit dịch vụ. Mở bằng [lệnh trong README](../../README.md). Đầu ra cục bộ ở `validation/latest/queen-grip`.

Khi dựng lại, đối chiếu cả [khóa 3F](queen-sync.md).

## Cách xem

Chọn **Ngai cố định**, kéo thanh đến 25, 39, 60, 88, 103 và bật Phát. Thử hai chiều ở 1× và 0,25×. Chọn **Tay trái** hoặc **Tay phải** để máy quay theo gốc ngón giữa. Chọn góc **Ngón cái** để theo đốt thứ hai, mặc định là tay trái. Riêng Ball, Box, Rod với **Tay trái**, góc này bám đốt cuối. Chọn **Từ trên** để nhìn dọc trụ và kiểm tra lòng tay. Tắt **Trang phục** khi xem cổ tay. Đổi mô hình để đối chiếu cùng góc đặt sẵn và khung. Kéo chuột xoay tự do. Các số khung trên web tính từ đầu mỗi bài.

| Bài | Khung Blender, 30 fps | Điểm kiểm tra |
|---|---:|---|
| Hands | 0–264 | Hai tay qua mười thế, mỗi thế cách 24 khung |
| Ball | 265–385 | Kẹp cầu bằng ngón cái và trỏ |
| Box | 386–506 | Kẹp hai mặt đối diện bằng đệm cái và trỏ |
| Rod | 507–627 | Tì lòng tay, cuốn bốn ngón và đối ngón cái |
| Handle | 628–748 | Mở đủ lòng tay cho trụ lớn |
| Block | 749–869 | Hai tay ép hai bên khối |
| Rim | 870–990 | Nắm mép phẳng |
| Throne | 991–1111 | Nhìn xuống, đưa hai tay tới, khép ngón, nghiêng thân, nhả và về nghỉ |

Trong Blender, xem `Master-grip.blend` và `20-grip.blend`, action `AN_Queen_Hands`. Marker từ 24 đến 240 lần lượt là Relaxed, Open, Fist, Pinch, Precision, Cylinder, Power, Edge, Support và TwoHand. Hai tay cùng diễn thế tự do. Vật nhỏ thử ở tay trái, khối và ngai thử ở cả hai tay. Các vật thử hình học lơ lửng ở độ cao định trước để cô lập bài nắm. Khi tay đã khép, vật dịch lên 3 mm và ra trước 1 mm rồi trở lại. Ngai thật đứng yên. Thân nghiêng nhẹ mô phỏng tì tay, chưa giải lực hay dịch trọng tâm toàn thân.

## Đối chiếu trực quan

- Đối chứng đầu vào là `queen-runtime/b-master-arm-0-0.png`, `b-master-arm-107-90.png` và `c-20-arm-107-0.png`. Bài 3A cũ thử biên độ và độ khép chung, chưa xác định hai mặt tiếp xúc. Vị trí nắm mới lấy theo đường trục ngón Front và ngai hiện hành.
- Blender Workbench, ảnh `b-{20,Master}-<khung>-<góc>-<cỡ>.png`. Xem trước và sau tại 72, 325, 567, 809, 1051. Vòng đầu trụ nằm ngang và ngón cái lộ qua phía trước ngai. Sau khi sửa trục và đối ngón, bốn đầu ngón vòng qua mặt trước, ngón cái ra sau, cẳng tay đỡ xoắn khi úp tay. Ở 1051, góc 55° và −65° thấy được phần ngón khác nhau. Góc 90° ẩn áo cho thấy cổ tay đầy hơn. Từ dưới gấu thấy hai bàn chân và lòng váy. Khung 1016, 1023, 1030, 1038, 1079, 1087, 1092 cho thấy tay tiếp cận từ trên rồi nhả. Xem thêm hai phía mốc 1030 và 1070 cách ¼ khung. Không phát video liên tục trong Blender.
- Chrome, ảnh `c-<mức>-<bài>.png`, `full-<mức>-<góc>.png`, `bare-<mức>.png`, `right-<mức>.png`. So chính diện, ±90°, 45°, sau, dưới đáy và cận tay. Xem đoạn giữ và nhả ở tốc độ thường và chậm qua các khung trích trong lúc phát thuận, ngược. Trên máy thử từng thấy tam giác kéo dài khỏi mặt và ngón ở lần vẽ đầu dù GLB hợp lệ. Trình xem 3C dùng mảng ma trận xương trong vertex shader khi đủ uniform. Đã thêm hồi quy vẽ lại cùng khung 25, 60 và 88. Chưa thử GPU có giới hạn uniform thấp phải dùng đường texture mặc định.
### Chỉnh lại thế cầm theo ba ảnh lưng ghế

- Ảnh vẽ cho thấy ngón trỏ đến út gập qua mép, hướng xuống gần song song nhưng đầu ngón kết thúc ở cao độ khác nhau. Ảnh nghiêng cho thấy ngón cái tì mặt đối diện và kẽ cái–trỏ ôm lấy cạnh. Ảnh hai tay đặt trên đệm cho thấy khi tựa nhẹ các ngón xòe rộng hơn. Dùng độ xòe này khi tiếp cận và nhả, khép bớt khi nắm mép ngai.
- Ở bản trước, độ xoay của hai đốt sau ngón cái phụ thuộc góc gốc. Khi xoay cổ tay qua mép, vùng gốc ngón cái bị kéo bè và các ngón khác nghiêng chéo. Đã căn lại hướng cổ tay, tách góc ba khớp ngón cái và chỉnh từng đốt của bốn ngón ôm mép. Đồng thời hiệu chỉnh các thế nắm vật thử.
- Trong Blender, đối chiếu 1016, 1030, 1051 trước và sau. Xem thêm lúc khép ở 1041, giữ ở 1070, mở ở 1079 và rút ở 1089. Ảnh `b-20-1051-0-34.png` cho thấy hướng bốn ngón rõ hơn. Hai góc ±98° theo ngón cái cho thấy phần thịt ở gốc liền với lòng bàn tay, đệm cái ở mặt phía Hậu, không vắt qua mép trước. Khi mở, các đầu ngón rời mặt trước rồi cổ tay rút về.
- Trong Chrome, so `c-20-Throne.png` với `c-Master-Throne.png` từ 25 đến 98, kiểm tra hai tay qua `thumb-<mức>-<bên>.png` ở 60 và xem lại tay phải ở 77 từ trước, chéo và phía ngón cái. Đã bỏ mặt cắt gần ở góc ngón cái vì cắt qua tay đối diện. Xem các khung 21, 31, 40, 50, 60, 80, 92, 103 khi phát 20k ở 1× và 0,25× theo cả hai chiều. Còn thấy cạnh đa giác và vệt nhỏ ở kẽ ngón trên 20k, đặc biệt ở góc chéo tay phải. Master có đường cong mềm hơn. Chưa xác định lực tì từng đệm ngón.

### Kích thước trong 1.112 khung mỗi bản

Đo trên cảnh Blender đã tính biến dạng. Sai lệch chiều dài lớn nhất của 36 đoạn xương từ cánh tay đến từng đốt là 0,00000810 mm. Sai lệch tỉ lệ vật so với 1 bằng 0. Không thay kích thước vật để vừa tay.

`sizes.frames` theo dõi cùng hai dải đỉnh trên mỗi ngón, theo thuộc tính Digit và Arc trong các khoảng 0,54–0,66 và 0,72–0,84. Chỉ số cỡ bằng hai lần bán kính bình phương trung bình lấy căn quanh tâm dải, chia cho giá trị khi nghỉ. Chỉ số này chịu ảnh hưởng của độ gập và mật độ lưới. Không suy ra đường kính chính xác hoặc thể tích từ đó. Bảng so sánh dải gần gốc hơn ở khung 1051, tức 60 trên web.

| Bản | Ngón cái trái trước → sau | Ngón cái phải trước → sau | Tỉ số chiều dài cạnh vùng gốc, phân vị 95 trước → sau |
|---|---:|---:|---:|
| 20k | +16,40% → −0,17% | +19,02% → +1,40% | 2,9086 → 1,2152 |
| Master | +24,70% → −0,71% | +24,70% → −0,71% | 4,3561 → 1,1232 |

`thumbEdgeRatio` đo các cạnh có ít nhất một đầu thuộc ngón cái với Arc dưới 0,60. Tỉ số cho biết độ kéo cục bộ so với nghỉ. Trong toàn bộ các bài, độ lệch lớn nhất của hai dải ngón cái là 4,71% trên 20k và 4,03% trên Master. Ở các ngón còn lại, dải gần gốc ngón trỏ phải bản 20k tăng 8,54% khi giữ ngai ở 1068 và 9,96% khi nắm tay ở 74. Độ lệch lớn nhất tương ứng của nhóm bốn ngón trên Master là 0,71% trong bài ngai và 2,42% toàn bộ các bài. Giữ nguyên trọng số đã khóa. Kiểm thử tự động chặn độ lệch từ 10% ở ngón cái và kiểm tra riêng chiều dài xương, tỉ lệ vật.

### Sửa ba bài vật nhỏ theo sáu ảnh

Ba ảnh hiện trạng cho thấy đầu ngón móc hờ vào trụ, đặc biệt còn khoảng trống khi nhìn dọc trục và từ dưới. Ảnh 4 dùng hai đầu ngón đối diện qua viên nhỏ. Ảnh 5 dùng cả bàn tay ôm cầu lớn, nên chọn cách kẹp của ảnh 4 cho viên 1,8 mm. Ảnh 6 cho thấy lòng bàn tay và ngón cái đỡ trụ, bốn ngón cuộn từ phía kia. Giữ hộp 1,9 × 2,6 × 1,8 mm và trụ đường kính 2,1 mm, dài 10 mm.

- Trong Blender, so trực tiếp ở 325, 446 và 567 trước và sau với các góc 55°, −65° và dọc trục. Bản trước để hai ngón cái và trỏ tì cùng phía, hộp vướng ngón giữa, trụ cách lòng tay khoảng 0,89 mm trên 20k. Bản sửa đặt vật giữa hai đệm và khép lòng tay quanh trụ. Ảnh `b-<mức>-<khung>-180-13.png` cho thấy rõ khoảng trống đã khép. Góc −58° cho thấy ngón cái đặt đối diện bốn ngón. Lượt đầu sau chỉnh còn quét ngón cái qua cầu và hộp khi tới gần. Sau khi căn cổ tay sớm, xem lại lúc tới, kẹp, nâng, mở, rút ở các mốc 35, 39, 48, 60, 68, 88, 95 tính từ đầu bài.
- Trong Chrome, so các ảnh `c-<mức>-Ball.png`, `c-<mức>-Box.png` và `c-<mức>-Rod.png` với góc đệm ngón và từ trên. Đối chiếu toàn thân ở 0°, 45°, ±90° và 180° cùng khung 60. Xem các khung trích khi phát 20k thuận/ngược ở 1× và 0,25× trong khoảng 32–97 cho cả ba bài. Khi nhả trụ, đầu ngón rời trước khi lòng tay rút. Khi nhìn nghiêng, hộp che một phần ngón trỏ. Đổi sang góc từ trên để thấy hai mặt tì.
- Ở 20k, khi soi gần có mảng tối ở kẽ ngón. So cùng góc có và không có normal map, rồi thử dựng lại thành phần Z hướng ra ngoài từ hai kênh RG. Trình xem 3C dùng cách này cho Body để giảm vệt tối. Không thay atlas hay vật liệu GLB gốc. Phần gập ngón và đầu ngón vẫn lộ cạnh đa giác khi phóng lớn.
- `grasp` trong hai JSON ghi khoảng cách có dấu từ nhóm đỉnh có trọng số xương lớn nhất đến bề mặt lý tưởng của vật ở mỗi khung. Dùng đốt cuối để kiểm tra đệm cái và trỏ, dùng xương Hand cho vùng lòng tay. Với hộp dùng độ lệch lớn nhất theo ba trục. Giá trị âm thể hiện lún có chủ đích ở đệm tiếp xúc. Kiểm tra thêm hướng đối diện và hai mặt hộp trong 58–79. Không cho phép tay xuyên lộ, ngón giữa vướng vật nhỏ hay còn bám lúc rút. Đối chiếu riêng các đỉnh sau biến dạng bằng Three.js trong Chrome cho 22 khung mỗi bài trên hai GLB, sai lệch tối đa với dữ liệu Blender làm tròn dưới 0,00007 mm.

| Bài và vùng đo ở khung 60 | 20k, mm | Master, mm |
|---|---:|---:|
| Ball, đầu cái / trỏ | −0,064 / −0,059 | −0,081 / −0,092 |
| Box, đầu cái / trỏ | −0,065 / −0,062 | −0,068 / −0,059 |
| Rod, lòng tay | −0,063 | −0,056 |

Ngón giữa cách cầu và hộp ít nhất 0,44 mm trên hai mức trong chu kỳ. Trụ tì cả năm ngón và lòng tay suốt lúc chuyển vật. Độ lún lớn nhất trong ba bài là 0,134 mm ở ngón áp út Master trên trụ. Trong ba bài, chỉ số cỡ dải da lệch tối đa 6,60% ở 20k và 4,03% ở Master. Các phép đo này bổ sung cho quan sát, không mô phỏng lực hay vật mềm.

## Kiểm tra kỹ thuật

Blender 5.3.0, Chrome 159.0.8154.108, Three.js 0.187.0. Các bước dựng, xuất và QA theo README. Đối chiếu SHA-256 model `4037c673d16efdeb69eb9e32e9e697dc6351e9ef7e471c7fecf8faed668d0ac8`, ngai `d31c85a006d7d79827a5476e1cd7a9eb91344351a78a22a3d6a4c14bc7fa4010`. Không thay khóa 3B.5. Đã chạy kiểm tra đồng bộ, motion:smoke, posture:smoke, runtime:check, Ruff và rà soát diff.

- Bản 20k lấy mẫu giao tam giác ở 620 khung gồm cả khoảng 38–93 mỗi bài. Trong vùng được phép, đệm ngón tì vật và vải ép ở khuỷu. Trong các mẫu, chỉ Body giao vật thử. Khung đầu và cuối có tiếp xúc tính từ đầu bài là 38–92 với Ball, Box và Throne, 38–93 với Rod, Handle, Block và Rim. Các bài đều giữ tiếp xúc suốt 58–79. Chỉ số này không chứng minh từng ngón đều tì đúng lực.
- `20-grip.json` giữ toàn bộ cảnh báo, gồm tự giao Body ở 427 và Veil ở 546 khung đã lấy mẫu. Có giao giữa các lớp ngay ở dáng nghỉ. Chưa phân loại được toàn bộ các cặp tam giác bị che. Không miễn trừ toàn thân hoặc tự coi mọi giao mặt là tiếp xúc hợp lệ. Kiểm tra giao tam giác này chỉ thực hiện trên 20k.
- Các ý tưởng diễn xuất nghỉ và chiến đấu nằm ngoài lần dựng. Chưa thử bước, nâng, xoay hoặc đặt ngai, chưa đo lại bàn đủ quân với 3C và chưa phát hành.

### Kết quả xuất và trình xem

Nhập lại 1.112 khung cho mỗi mức, so biên tám lớp và ma trận vật. 193 kênh của hai GLB trùng dữ liệu thời gian và giá trị. Blender cảnh báo chọn armature bằng tên khi tách cha của lưới để xuất, cùng cảnh báo thiếu tangent trên hai trụ không có normal map. glTF Validator cho 0 lỗi, 0 cảnh báo cả hai GLB.

| GLB | Byte | SHA-256 |
|---|---:|---|
| 20-grip | 5.418.984 | 63b2fdb3ff996735cb24ef965ed1af5074ee23e21deda7a48ba9b3f745c37c6d |
| Master-grip | 26.122.812 | 9309e2d71254232d9df1d2fd344235245cd8ac1c0267a6fdae9166adc3070f37 |

Chrome qua grip:smoke, cả thử lỗi tải và khôi phục, kiểm tra tràn ngang tại 390 × 844 và kiểm tra vẽ lại. Ở 1024 × 760 với một Hậu và ngai, 9 lượt vẽ, 27.048 tam giác ở 20k và 704.796 ở Master. Khoảng thời gian giữa hai lần requestAnimationFrame ở phân vị 95 là 17,0–17,3 ms và 17,1 ms tương ứng. Lượt này có chạy tác vụ đồ họa đồng thời. Đây là nhịp của trình xem trên máy phát triển. Xem browser.json để tra từng tốc độ và chiều.
