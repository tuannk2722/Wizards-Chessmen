# 5C · Hậu ngồi chống má

> Sau 5E · [Đối chiếu tiếp xúc 5C và kiểm tra xuất lại GLB 20k](step0.md). Giữ nguyên kết quả lịch sử bên dưới.

Ngày 22/12/2026. Bản thử sửa lần ba theo [ADR-030](../decisions/030-motion-comparison.md) và *tài liệu thêm.md* §18. Chủ dự án yêu cầu sửa hướng tay ở ảnh 1, tham khảo ảnh 2–3 và thêm dáng Lewis hai bên. Codex dựng và tự kiểm tra. Chủ dự án đã duyệt bản sửa lần ba cùng toàn bộ 5A–5E. Chưa phát hành game-ready.

## Kết quả hiện tại sau khi chỉnh cằm

Chủ dự án yêu cầu xử lý chỗ áo che cằm ở cả hai kiểu chống má. Codex thực hiện và tự kiểm tra ngày 22/12/2026. Phạm vi 5C, không thay đổi nguồn, rig, trọng số, trang phục hay nhịp hành động. Chưa có đánh giá độc lập. Các số đo của lần hai bên dưới là đối chứng.

- Ảnh 1 cho thấy cằm bị ép sát đường viền áo khi Hậu nghiêng người tì khuỷu. Ảnh 2 cho thấy phần cằm dưới môi gần như mất khi ngồi kiểu Lewis. Nhìn ngang và ẩn khăn cho thấy cằm và cổ áo cùng chịu ảnh hưởng của xương đầu và cổ. Cúi đầu quá nhiều so với cổ làm cằm ngắn lại. Rà giao mặt đơn thuần bỏ sót tình huống này.
- Giảm góc cúi cục bộ của đầu từ 18° xuống 7° ở kiểu tay vịn và từ 16° xuống 5° ở Lewis. Điều chỉnh cổ tương ứng từ −13° về −9° và −10°. Hạ đích cổ tay theo trục khuôn mặt 1,02 mm và 0,40 mm. Cân lại vai và hướng khuỷu ở kiểu tay vịn để giữ tải khi đầu ngẩng lên. Giữ nguyên độ nghiêng thân, đường nâng tay và độ cong ngón của lần hai.
- Đo chiều cao phần cằm ở giữa mặt theo phương đứng từ dải dưới môi đến mép dưới cằm. Đây là số đo hình chiếu trên mô hình, không phải khoảng hở cằm với áo. Kiểm tra tất cả 12 mẫu mỗi đoạn trên Master và 28 mẫu trên 20k. Ngưỡng 1,5 mm phân biệt cả bốn trường hợp cũ với phần cằm còn thấy rõ trong bản sửa. Lấy riêng phần trước cằm để kiểm tra giao với áo. Phần cổ bên trong áo vẫn được tính trong báo cáo đầy đủ. Chiều cao nhỏ nhất ở cả hai mức là 1,77 mm. Không thấy áo cắt qua mặt trước của cằm ở các mẫu đã kiểm tra.

| Đoạn ở 90 | Cằm Master trước → sau (mm) | Cằm 20k trước → sau (mm) | Lòng tay tì má, Master / 20k | Khuỷu có tựa, Master / 20k |
|---|---:|---:|---:|---:|
| Palm_L | 1,08 → 2,04 | 1,42 → 2,42 | 48 / 7 | 74 / 16 |
| Palm_R | 1,08 → 2,05 | 0,96 → 1,87 | 60 / 14 | 69 / 26 |
| Lewis_L | 0,73 → 1,78 | 0,80 → 1,84 | 91 / 16 | 470 / 67 |
| Lewis_R | 0,73 → 1,78 | 0,77 → 1,80 | 129 / 17 | 585 / 94 |

Hai cột cuối đếm cặp tam giác. Ở 82, 90 và 105, cả hai bên đều giữ tiếp xúc lòng tay với má và điểm tựa khuỷu đúng kiểu. Tại 125 tay đã cách má trên 6,9 mm. Dữ liệu trong `artifacts/stage5/cheek/blender/{Master,20}-contacts.json` và `chin/live*.log`. 20k có ít mẫu da hơn nên phép đo hình chiếu lệch giữa hai bên nhiều hơn Master.

### Bằng chứng lần ba

- Đường dẫn dưới `artifacts/stage5`. Trong Blender 5.3, so `chin/before/blender` với `cheek/blender` ở khung 90, toàn thân và cận, từ trước, ±90°, chéo 45° và sau. Ảnh `*-chin.png` ở 48, 65, 78,5, 90, 111,5, 120 và 135 cho thấy đường cong dưới môi liền khi khuỷu chịu tải và nhả. Góc chéo đối diện tay cho thấy cằm nhô ra trước cổ áo. Ẩn khăn và áo để xem tay, vai, thân và chân. Khi mặc lại, kiểm tra từ đáy, dưới gấu và nhìn vào cổ tay áo. Viền và khoảng rỗng còn thấy. Blender xem khung tĩnh và khung lẻ, chưa phát liên tục.
- Chrome 159.0.8154.113, so `compare/run-1797931804766` với `compare/run-1797933599449`. Cùng góc trước ở 90 như hai ảnh phản hồi, thấy rõ cằm và bóng dưới hàm khi nghiêng cũng như lúc ngồi thẳng. Kiểm tra toàn thân, mặt, hai bên, góc chéo, sau và khi ẩn lớp. Phát cả hai chiều ở 1× và 0,25× qua pha tì và nhả, xem `chin/motion.log`. Biên các lớp lệch dưới 0,000298 mm so với Blender ở mẫu kiểm tra. Không có lỗi trong `browser.json`. Xem `chin/change.png` và `chin/four-poses.png`.
- Đã chạy Ruff, 22 ca Python, 6 ca Node, `--check-sync`, `--check-studies`, dựng lại hai cảnh, GLB và chạy các lệnh 5C bên dưới. Bộ xuất Blender cảnh báo chọn armature theo tên. Đã kiểm tra lại khi nhập GLB, đối chiếu hai mức và chạy glTF Validator không có lỗi hoặc cảnh báo. Không chạy lại toàn bộ 4F hoặc thử điện thoại thật. Thời gian dựng và kiểm tra lại GLB từ `chin/build*.log` là 139,33 giây cho Master và 35,33 giây cho 20k. Không dùng dịch vụ trả phí.

### Giới hạn còn lại

- Ở 20k, lần đo đầu báo một đến hai cặp tam giác chạm khăn tại gốc ngón cái. Tam giác lớn ở đây thuộc cả vùng lòng tay lẫn gốc ngón cái. Đã xem khi ẩn và hiện khăn, kiểm tra tọa độ nghỉ và trọng số ở `chin/boundary.log` và `chin/weights.py`. Cho phép phần gốc ngón cái khép sát khăn khi đỡ má nếu cả ba đỉnh thuộc vùng ngón cái và có đỉnh chịu ảnh hưởng của đốt đầu. Vẫn báo lỗi ở vùng khác và ghi riêng số cặp `thumbBaseVeil`. Không tạo khe hở ở chỗ tì để xóa số giao.
- Vẫn có nếp dồn ở eo khi tì tay vịn, váy tự giao 3.634 / 279 cặp bên trái và 3.757 / 252 bên phải. Ống tay chống má ở Lewis còn 68 / 8 và 92 / 8 cặp tự giao. Thân có 1.428–1.750 cặp trên Master và 262–323 cặp trên 20k gồm cả tay tì mặt. Số cặp không đo độ xuyên. Khi bỏ khăn vẫn thấy chỗ nối áo ở vai. Chủ dự án duyệt mỹ thuật.

## Đối chiếu và quyết định tạo dáng

- Ảnh 1 cho thấy bàn tay mở ra ngoài, ngón chạm gần cằm. Mở lại cảnh cũ ở khung 90 cho thấy phần lòng tay không chạm má. Tích vô hướng giữa pháp tuyến lòng bàn tay và hướng từ cổ tay tới gốc xương đầu là −0,167. Khoảng cách nhỏ nhất từ một đỉnh bất kỳ của tay tới mặt vẫn chỉ 0,00085 mm trên Master. Phép đo khoảng cách này từng bỏ lọt lỗi hướng tay.
- Ở ảnh 2, đầu nghiêng vào bàn tay, mép tay áo sát cổ tay, các ngón hơi thu. Ở ảnh 3 nhìn thấy rõ mu tay, phần thịt dưới các ngón áp má, các ngón đi dọc gò má. Kiểu **Lòng bàn tay** dùng dáng mở của ảnh 3 và trọng lượng đầu nghiêng của ảnh 2. Khuỷu tì lên tay vịn qua ống áo. Tay kia đặt trên đùi. Không mô phỏng biến dạng da mặt của người thật trên quân cờ chạm.
- Mở bằng Blender bản `D:\Wizard's Chess 3d\a_queen_from_the_lewis_chessmen.glb` do chủ dự án chỉ định. SHA-256 `1519c5c94de8d4a53726e5b9b426b7352198b098fb4a7713befa33610c758826`. Tượng có năm phần lưới. Chỉ đổi tỷ lệ trong bộ nhớ để quan sát. Ảnh `artifacts/stage5/palm/le{0,90,180,270}.png` gồm chính diện ở 90°. Cận `det35`, `det60`, `det90`, `det120`, `up`, `down` cho thấy trục đầu gần thẳng, tay phải đỡ một bên mặt, cổ tay dưới gò má, cẳng tay gần dọc và tay trái bắc ngang thân dưới khuỷu. Bề mặt chạm mòn, khó đọc riêng từng đốt. Kiểu **Lewis** giữ bố cục hai cánh tay đó, điều chỉnh độ mở ngón theo bàn tay Front. Tay phải đỡ má là chiều gốc của tượng. Tư thế nhấc và hạ tay do Codex dựng vì GLB là tượng tĩnh.
- Các lượt thử `palm/a*.png`, `p60.png`, `l60.png`, `le8c.png`, `le9c.png` cho thấy khuỷu còn hở, ngón chồng gần mũi hoặc tay kia lẫn ống tay. Đổi góc vai, hướng cổ tay, độ duỗi từng đốt và vị trí tay đỡ khuỷu. So chuỗi `seqLewis_R*.png` với `v10Lewis_R*.png` rồi nâng đường đưa tay trái từ tay vịn ra trước bụng. Giữ tư thế đầu bất đối xứng của 3B khi đổi bên. Không sao chép lưới hay chuyển xương từ tượng sang Hậu.

## Tệp và cách xem

Trong Chrome mở `artifacts/stage5/compare/index.html`, chọn **Chống má · 5C** và **Khung 90 · Đỡ má**. Đổi kiểu hoặc tay giữ nguyên khung cục bộ. Chọn **Má và tay**, **Bàn tay đỡ má**, **Khuỷu tay** hoặc **Tay còn lại**. Thử thêm `?phase=cheek&clip=Lewis_R` để chọn ngay bên phải. Trái và phải theo Hậu, ngược với phía người xem khi nhìn chính diện.

| Đoạn | Khung trong action | Tay đỡ má | Điểm tựa khuỷu |
|---|---:|---|---|
| Palm_L | 0–180 | Trái | Tay vịn trái |
| Palm_R | 181–361 | Phải | Tay vịn phải |
| Lewis_L | 362–542 | Trái | Bàn tay phải |
| Lewis_R | 543–723 | Phải | Bàn tay trái |

Mỗi đoạn 6 giây ở 30 Hz, giữ yên 82–105. Mỗi mức có một action `AN_Queen_SeatedCheek` với 724 mẫu, 24,1 giây tính cả ba bước giữa các đoạn. Trang xem giới hạn phát theo đoạn. [Điều khiển](../../blender/characters/queen/cheek.py) dùng rig Front, nếp gấp và độ ép sẵn có của 3B. Đặt tay theo hệ trục đầu, giải hai đoạn tay theo vai và hướng khuỷu. Điều khiển xoay cẳng tay, cổ tay và các ngón riêng. Không sửa nguồn, xương, trọng số, khóa hay thêm biến dạng theo clip.

Từ gốc kho, Blender 5.3.0 `02f0899d78e3`, sau khi có model Hậu và ngai đã duyệt. [Dựng](../../blender/tools/cheek_queen.py) từ nguồn trong `assets`. [Kiểm tra](../../blender/tools/cheek_review.py) mở lại cảnh. Lệnh ghi đè bản thử cùng tên trong `artifacts/stage5/cheek` và trang so sánh. Xem [README](../../README.md) để dựng cả 5A–5E.

~~~powershell
blender -b -t 4 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/cheek_queen.py -- 20 Master
blender -b -t 4 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/cheek_review.py -- 20 Master
node web-preview/scripts/compare.mjs --cheek
node web-preview/tests/compare.mjs --cheek-only
~~~

## Sửa lần hai theo ba ảnh phản hồi

- Ảnh 1 cho thấy ngón cái mở sang bên và các ngón tách khỏi má. Ảnh 2 cho thấy cổ tay đổ ra ngoài, đầu nghiêng theo và lòng tay còn hở. Ảnh 3 cho thấy ngón út bên Lewis nằm sát mũi. Trên Front, khăn che vùng tai. Lấy gò má ngoài sát mép khăn làm đích cho cả hai kiểu. Giữ mũi và miệng thoáng, khép ba đốt ngón cái và uốn từng ngón theo độ cong của má. Không dịch lưới mặt.
- Tay trái xuất phát trên tay vịn, tay phải trên đùi. Nội suy trực tiếp từ hai hướng ban đầu tới hướng đích đã cho hai đường xoay khác nhau. Ở 45, thành phần pháp tuyến lòng tay hướng ra ngoài bên trái là +0,918 và +0,943. Sau sửa còn −0,978 và −0,958. Cả hai bên dùng chung một hướng trung gian quay vào trong, chia chuyển động với cẳng tay. Giữ đường nâng tách khỏi mặt trước khi vào điểm tì và nhả trước khi hạ tay.
- Kiểu tay vịn hạ và dịch thân trên về hông chịu tải bằng điều khiển Spine và Chest. Giữ chậu, chân và ngai, không kéo dài tay. Trục ngực bớt nghiêng nhưng do hạ vai, đường nối từ chậu tới cổ nghiêng thêm từ 18,5° lên 25,2°. Kiểu Lewis giữ gần thẳng người và bàn tay kia vòng dưới khuỷu. Xem đối chiếu trong `artifacts/stage5/side/proof-final.log`.

| Thông số lúc giữ, trước → sau | Tay vịn | Lewis |
|---|---:|---:|
| Góc bàn tay so với phương đứng khi nhìn chính diện | 50,2° → 16,8° | 16,2° → 2,4° |
| Góc bàn tay trong không gian | 52,1° → 21,7° | 16,5° → 10,6° |
| Góc gập giữa cẳng tay và trục bàn tay | 62,6° → 25,5° | 28,4° → 27,9° |
| Khoảng cách ngang từ giữa hai gốc ngón trỏ và út tới trục mặt | 3,74 → 4,55 mm | 3,74 → 4,55 mm |

## Kiểm tra lần hai trước khi chỉnh cằm

- Xác minh hai cảnh và hai GLB. Nhập lại GLB, so khung bao và trọng số hình dạng từng lớp trên cả 724 mẫu. Ngai đứng yên. Đầu và cuối bốn đoạn trùng khung 0 và đoạn giữ đứng yên trong 0,001 mm. Sai lệch tư thế đầu so với bản trước bằng 0 ở cả hai mức. Kiểm tra đồng bộ 3B và sáu cảnh 3C–3E.
- Dùng tích có hướng giữa trục từ gốc ngón trỏ sang út và trục cổ tay tới giữa hai gốc ngón, đổi dấu theo bên. Kiểm tra hướng ra ngoài ở từng khung 23–165. Khi giữ, tích vô hướng với hướng về đầu là 0,971. Đòi hỏi lòng tay thật sự tì lên má ngoài ở phía đang đỡ, trong vùng nghỉ cách đường giữa trên 2,6 mm. Kiểm tra khoảng cách tới từng đốt cuối, hướng, vị trí và điểm tựa riêng. Ở 82 và 105, khoảng cách nhỏ nhất từng nhóm đốt cuối tới má đều dưới 0,184 mm, riêng ngón cái dưới 0,017 mm. Đây là khoảng cách đỉnh tới mặt theo nhóm gần xương, không đo lực hoặc toàn bộ diện tích tì. Phép thử trong bộ nhớ loại 28 tình huống sai mỗi mức.
- Bảng dưới lấy từ `cheek/blender/{Master,20}-contacts.json` ở 90, đếm cặp tam giác có ít nhất hai đỉnh trong vùng ở mỗi phía. Phép rà nhanh khi dựng dùng một đỉnh nên có thể cho số lớn hơn.

| Đoạn | Lòng tay với má, Master / 20k | Ngón với má | Khuỷu với tay vịn | Khuỷu với tay kia | Tay kia với đùi |
|---|---:|---:|---:|---:|---:|
| Palm_L | 49 / 11 | 792 / 92 | 76 / 17 | 0 / 0 | 485 / 72 |
| Palm_R | 57 / 15 | 736 / 111 | 66 / 10 | 0 / 0 | 460 / 68 |
| Lewis_L | 85 / 18 | 738 / 106 | 0 / 0 | 377 / 78 | 0 / 0 |
| Lewis_R | 121 / 17 | 653 / 98 | 0 / 0 | 606 / 104 | 0 / 0 |

- Quét 12 thời điểm mỗi đoạn trên Master và 28 trên 20k, có 78,5 và 111,5. Kiểm tra vùng tì ở 82, 90 và 105. Tại 125, tay cách má trên 6,95 mm. Cho phép tì cục bộ ở lòng tay và đệm ngón với mặt, ống áo với tay vịn hoặc bàn tay kia, tay còn lại với đùi, váy với ghế, nếp khuỷu và nách khi khép.
- Mép khăn phủ sát mặt, chồng nhẹ lên phía ngoài ngón cái khi bàn tay khép vào má. Đối chiếu khi hiện và ẩn khăn. Phân nhóm theo đốt xương gần nhất trong tư thế nghỉ, kiểm tra riêng giao giữa khăn và phần tay ngoài ngón cái trong tất cả các mẫu. Giữ rà soát các vùng khác trong `*-intersections.json`.
- **Giới hạn.** Lúc giữ, khăn chỉ giao vùng ngón cái của bàn tay đỡ má. Sau khi lòng tay rời má ở 111,5, Master Lewis còn 18 và 20 cặp tay với khăn, đã rời ở 120. Khi ẩn khăn nhìn ngang thấy mép nối áo ở vai. Ở 90, kiểu tay vịn có nếp gấp dồn rõ tại eo, váy tự giao trái 3.634 / 279 và phải 3.757 / 252 cặp, tăng so với bản trước. Ống tay chống má ở Lewis tự giao 448 / 46 và 420 / 46 cặp, chồng khăn ở vai. Thân có 1.211–1.392 cặp tự giao trên Master và 225–252 trên 20k, gồm cả bàn tay tì lên má. Các số này chưa cho biết độ sâu. Chưa duyệt mỹ thuật.

Ruff, 22 ca Python và 6 ca Node đạt. Lệnh `queen:check` dừng ở phép thử thời gian phát ngược của `grip:smoke` tại khung 100. Chạy lại riêng `grip:smoke`, `gait:smoke` và `lift:smoke` đều đạt, không đổi ngưỡng. Xem `side/regression.log`, `side/grip.log`, `side/gait.log`, `side/lift.log`. Chưa xác định nguyên nhân lần trượt đó.

## Hình ảnh và thời gian máy lần hai

- Trong `artifacts/stage5`, dùng `side/before` làm đối chứng QA trước lượt sửa này. So Blender với `cheek/blender/<đoạn>-<mức>-<khung>-<góc>-<chế độ>.png`. Ở 90 so chính diện, hai bên, chéo 45° theo bên tay và sau, cả toàn thân lẫn cận. Khung 35, 45, 48, 55 cho thấy mu tay trái quay ra ngoài khi nâng. Xem 65, 72, 78,5, 90, 111,5, 120 và 135 để đối chiếu trước, trong và sau tì. Khi nhìn ngang, khăn che một phần tay và vai. Ẩn khăn và áo thấy cánh tay nối tới bàn tay. Nhìn từ dưới thấy hai bàn chân trong gấu. Góc cao cho thấy viền và khoảng rỗng trong ống tay. Bảng `side/four-poses.png` dùng các ảnh 20k ở 90. Blender đối chiếu ảnh tĩnh và khung lẻ, chưa phát liên tục.
- Chrome 159.0.8154.113 trên máy tính. So `compare/run-1797892237906` với `compare/run-1797931804766`, xem toàn thân, mặt và tay ở 90 từ trước, sau, hai bên và chéo. Ảnh `side/change.png` đối chiếu Master cùng góc. Xem chéo các khung 35, 45, 55, 75, 82, 115, 135, xem thêm tay kia, cổ tay áo, dưới đáy, khi ẩn khăn và ống tay. Mặt bên ngón cái sát má, mu tay lộ, mũi và miệng còn thấy rõ khi nhìn trước. Ngón cái dễ khuất sau ngón trỏ khi nhìn thẳng. Biên tám lớp lệch dưới 0,000312 mm so với Blender tại các mẫu. Chưa thử trên điện thoại thật.
- Phát hai chiều 1× và 0,25× qua lúc nâng, tì, nhả và hạ tay. Xem thêm `side/motion.log`. Đo hướng xương Hand trong không gian thế giới cách mỗi nửa khung trên cả hai GLB. Mỗi lượt nâng hoặc hạ tích lũy dưới 169° thay đổi hướng, bước lớn nhất dưới 2,43°. Kiểm tra biên từng đoạn và tải lại sau lỗi dữ liệu. Không có lỗi Chrome trong báo cáo. glTF Validator không báo lỗi hoặc cảnh báo. Blender có cảnh báo chọn armature theo tên khi xuất, đã đối chiếu kết quả nhập lại và dữ liệu chuyển động hai mức.

| Mức | Chuẩn bị rig (s) | Ghi khóa (s) | Lưu, mở và đo (s) | Xuất và kiểm tra lại (s) | Byte GLB |
|---|---:|---:|---:|---:|---:|
| Master | 6,86 | 11,08 | 175,32 | 98,66 | 36.396.428 |
| 20k | 53,68 | 5,29 | 13,40 | 27,37 | 4.688.940 |

Dữ liệu `side/buildMaster.log` và `side/build20.log` ghi lượt chạy song song với các kiểm tra khác. Thời gian cho bốn đoạn, chưa gồm khởi động, tìm tư thế, xem ảnh, kết xuất và duyệt. Không có số giờ lao động đối chứng với Rig 05. Hai mức dùng chung một bộ điều khiển. Không sửa lưới sau xuất.
