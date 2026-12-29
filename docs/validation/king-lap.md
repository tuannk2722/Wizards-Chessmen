# Vua ngồi cầm kiếm · Đã chốt r11

Ngày 29/12/2026, nền `871046b`. Chủ dự án đã duyệt thế cầm r9 và độ rũ áo choàng r11, chốt [Master và M2](../../assets/characters/king/lap.json) theo [ADR-055](../decisions/055-king-lap.md). Codex dựng và tự kiểm phần tĩnh của ANIM-03, ASSET-03, ASSET-07, VIS-02 và VIS-06. [Đồng bộ trong ván F](scale-f.md) có biên bản riêng.

| Bản | So cùng góc | Cảnh chỉnh được | Xem ngoại tuyến | Hình học tĩnh | Đo |
|---|---|---|---|---|---|
| Master | [r9 và r11](../../artifacts/king-lap/r11/master/compare.png) | [Blender](../../artifacts/king-lap/r11/master/king.blend) | [Chrome](../../artifacts/king-lap/r11/master/index.html) | [GLB](../../artifacts/king-lap/r11/master/king.glb) | [Kết quả](../../artifacts/king-lap/r11/master/checks.json) |
| M2 | [r9 và r11](../../artifacts/king-lap/r11/m2/compare.png) | [Blender](../../artifacts/king-lap/r11/m2/king.blend) | [Chrome](../../artifacts/king-lap/r11/m2/index.html) | [GLB](../../artifacts/king-lap/r11/m2/king.glb) | [Kết quả](../../artifacts/king-lap/r11/m2/checks.json) |

Trong Chrome, chọn **Choàng hai vai**, **Choàng bên phải** hoặc **Choàng bên trái** rồi bật phân màu và thử tắt lớp Áo choàng. Các góc còn lại gồm **Kiếm trên đùi**, **Tay phải · Chuôi**, **Tay trái · Bao** hoặc **Dưới hai tay**. Để xem rãnh ép, tắt Kiếm và Bao kiếm rồi chọn **Vải trên gối**. **Đặt lại** phục hồi cả 12 lớp.

## Hai vạt choàng · r9 → r11

Chủ dự án xác nhận thế cầm kiếm r9 đã ổn và khoanh hai chỗ vạt áo xiên vào ống tay. Ở [góc trước r9](../../artifacts/king-lap/shoulders/r9-master/front.png), đường viền vồng lên dưới hàng khuy. Nhìn nghiêng [phải](../../artifacts/king-lap/shoulders/r9-master/R.png) và [trái](../../artifacts/king-lap/shoulders/r9-master/L.png) thấy các lớp lót mất hút giữa bắp tay. Trong [mặt cắt M2](../../artifacts/king-lap/shoulders/r9-m2/cuts.png), vạt xanh lam đã ngoặt vào ống xanh lá ở cao độ 44–46 mm trong rig, trước khi xuống mặt tay vịn 37,8 mm.

Khi hạ đều, viền nhọn và đâm vào cẳng tay. Bản r11 giữ điểm treo quanh cổ, cho viền rơi qua mặt ngoài bắp tay, vòng qua khuỷu rồi dồn lên tay vịn. Khuỷu trái đưa ra trước và cao hơn bên phải. [Kênh Drape](../../blender/characters/king/lap_cloak.py) tính mỗi bên theo xương khuỷu và đỉnh ống tay của chính mức lưới đó. Trong BLEND ở F0, trên Cloak đặt Drape về 0 để đối chiếu r9, về 1 để xem r11. Đây là chỉnh hình tĩnh. Khi đổi tư thế phải tính lại. Tham khảo cách xem xét [độ dày và tiếp xúc](https://www.cs.ubc.ca/~rbridson/docs/cloth2002.pdf) và [độ uốn của nếp vải](https://graphics.stanford.edu/papers/cloth2003/). Không chạy mô phỏng vải động.

| Đo ở F0 r11 | Master | M2 |
|---|---:|---:|
| Rộng × sâu × cao sau tỷ lệ E, mm | 49,67 × 46,66 × 80,29 | 49,62 × 46,67 × 80,28 |
| Độ ép lớn nhất theo mẫu trên tay vịn phải / trái, mm | 0,047 / 0,047 | 0,047 / 0,047 |
| Cặp mặt choàng giao cơ thể vùng tay | 0 | 0 |
| Cặp mặt choàng giao ống phải / trái vùng tay | 1.202 / 295 | 371 / 58 |
| Cặp mặt choàng tự giao vùng tay ở r9 → r10 → r11 | 53 → 999 → 483 | 48 → 364 → 312 |

`armrestMm` dùng tia thẳng đứng lên bề mặt ngai tại mẫu vạt thấp, 16 < |X| < 20 và −12 < Y < 3 mm. `cloakPairs` lọc theo tâm tam giác choàng có |X| > 10 và Z > 37 mm trong rig. Tự giao loại cặp chung đỉnh. Số cặp phụ thuộc mật độ lưới. R10 ép phẳng chồng nếp, r11 nghiêng cả chồng nếp theo điểm tì thấp nhất. Số cặp tự giao giảm so với r10 nhưng vẫn cao hơn r9 ở viền gập và vùng tì. Còn lớp vải chồng cục bộ với ống tay. M2 có cạnh gãy hơn ở viền và vệt nhỏ trên vai phải khi nhìn sát.

Đã mở lại cảnh và kiểm GLB trong [Blender Master](../../artifacts/king-lap/r11/master/views.png), [Chrome Master](../../artifacts/king-lap/r11/master/final/views.png), [Blender M2](../../artifacts/king-lap/r11/m2/views.png) và [Chrome M2](../../artifacts/king-lap/r11/m2/final/views.png). So F0 chính diện, ±65°, toàn thân hai bên, chéo, sau, đáy, cửa ống và [ẩn choàng](../../artifacts/king-lap/r11/master/final/sleeves.png). Không thấy ống xanh xuyên ra mặt ngoài ở vùng khoanh. Chủ dự án duyệt dáng tĩnh này. Không suy rộng sang chuyển động rời ngai.

Đối chiếu GLB [Master](../../artifacts/king-lap/r11/master/comparison.json) và [M2](../../artifacts/king-lap/r11/m2/comparison.json) với r9. Các nút, vị trí và chỉ số mặt của 11 lưới ngoài Cloak trùng khớp. Chỉ kênh tiếp tuyến không dùng của ngai khác trong 11 lưới này. Các số đo nắm kiếm, góc và rãnh ép trên đùi trùng r9. Validator cả hai bản 0 lỗi, 0 cảnh báo. Giữ nguyên nguồn 4D, clip và ván M3.3C–D r1.

## Hồ sơ thế cầm kiếm r9

### Nguồn và cách đặt

Mẫu do chủ dự án cung cấp tại `D:\Wizard's Chess 3d\a_king_from_the_lewis_chessmen.glb`, SHA-256 `5bd032a22fef99112bcdc015abd575f80591437b6fdc98341c032c96df86f0dd`. Chỉ đối chiếu cục bộ [mặt trước](../../artifacts/king-lap/ref0.png) và [nghiêng](../../artifacts/king-lap/ref90.png). Mẫu cho đường bao lưng và kiếm ngang trên gối. Các ngón khó đọc, lấy chỉ dẫn trực tiếp của chủ dự án làm chuẩn. Không nhập lưới quét vào bản dựng. Quyền phân phối mẫu chưa xác minh. Không dùng dịch vụ trả phí.

- Dùng [rig 4B](../decisions/024-king-master.md), ba đạo cụ từ [4C](../decisions/025-king-motion.md) và [Vua M2](../decisions/041-king-m2.md) đã kiểm SHA. Giữ quan hệ lắp kiếm và bao, ngai, lưng, hông và chân trụ của dáng ngồi. Mở chân đến hai cổ chân ở X ±6,25 mm trong rig, xoay mũi mỗi bên ra 5°. Các cảnh Blender giữ đơn vị gốc. GLB và số đo tiếp xúc nhân [tỷ lệ E](../decisions/054-scale.md) 95% đúng một lần.
- [Điều khiển](../../blender/characters/king/lap.py) đặt chuôi bên phải Vua, chắn gần thẳng đứng, mũi sang trái. Từ tay đến vai giải hai đoạn theo chiều dài xương. Bàn phải úp nắm chuôi sát cổ chắn, ngón cái đối diện bốn ngón. Bàn trái ngửa đỡ bao, ngón cái dọc mặt sau. Đo dọc trục từ miệng bao đến tâm nắm trái được **19,85 mm**. Chuôi cao hơn mũi **5,1°**, mũi chếch về trước **10,5°**.
- Kênh `Pressure` trên Robe tạo rãnh và hai mép vải dồn theo tiết diện, hướng và độ cao của đạo cụ. Đo khoảng hở bằng tia thẳng đứng trên hai đùi và dưới chắn, điều chỉnh theo vùng liên tục. Lót đi theo nếp bên trong. Kênh này mô tả tải tĩnh, cần tính lại khi thay đổi vị trí kiếm. Chưa mô phỏng rút kiếm, nhấc tải hoặc chuyển sang đứng.

### Kiểm chứng

So dáng cũ ở đầu Posture (F301 M2) với F0 r9. Ở r1 cổ tay trái gập, ngón bị bao che. R2–r6 sửa góc tay, khép từng đốt và giải lại chỗ tì ở cả hai mức lưới. R7–r8 kiểm nhập lại. Ở [r8 phân màu](../../artifacts/king-lap/r8/m2/chrome/layers.png) tay áo lộ trên vai trái, [lót xuyên rãnh](../../artifacts/king-lap/r8/m2/chrome/folds.png) khi ẩn kiếm. R9 đưa vạt choàng theo vai bằng Cap_L, tách lót theo pháp tuyến gốc trong vùng chịu tải. Kiểm lại [vai](../../artifacts/king-lap/r9/m2/final/layers.png) và [vải](../../artifacts/king-lap/r9/m2/final/folds.png).

| Kiểm F0, mm sau tỷ lệ | Master | M2 |
|---|---:|---:|
| Rộng × sâu × cao cả cụm | 49,33 × 46,66 × 80,29 | 49,30 × 46,67 × 80,28 |
| Độ ép theo mẫu ở 10 ngón và hai lòng tay | 0,014–0,083 | 0,009–0,086 |
| Độ ép ở chắn, bao bên phải và bao bên trái | 0,052 / 0,054 / 0,052 | 0,053 / 0,054 / 0,074 |
| Độ dịch xuống lớn nhất của kênh vải, gồm lót | 1,19 | 1,33 |
| Cặp mặt tự giao vùng tay / vải trên gối | 0 / 0 | 0 / 0 |

Giá trị âm trong `handMm` là cực tiểu khoảng cách có dấu theo pháp tuyến gần nhất trên từng nhóm có trọng số trên 0,4. `lapMm` đo phần chồng thẳng đứng với mặt vải ngoài. Chấp nhận ép nông ở điểm đỡ, tay áo với tay vịn, nách và lớp trong khi gập. Ngưỡng 0,15 mm chỉ dùng phát hiện sai lệch của bài này. Số đo theo mẫu không chứng minh mọi điểm đều khít hoặc mô tả vật lý vải.

Đã mở lại BLEND và GLB bằng Blender 5.3.0, kiểm trang bằng Chrome 159.0.8154.113, Node 24.22.3, Three.js 0.187.0. Đã xem [Master Blender](../../artifacts/king-lap/r9/master/views.png), [Master Chrome](../../artifacts/king-lap/r9/master/final/views.png), [M2 Blender](../../artifacts/king-lap/r9/m2/views.png) và [M2 Chrome](../../artifacts/king-lap/r9/m2/final/views.png). Chính diện, hai bên, sau, chéo, cận tay, ống tay, đùi, gấu, đáy và thân khi ẩn lớp. Không thấy kiếm lơ lửng, xuyên ra ngoài tay hoặc lót trồi lên chỗ tì sau sửa. Nếp chịu lực trên M2 nhẹ hơn Master.

Ngoài vùng tì vẫn có tự giao cục bộ ở thân gập, đế giày M2 và tà gần eo. [Đối chiếu](../../artifacts/king-lap/r9/audit.log) số cặp tam giác không chung đỉnh trước và sau cho Body là 508 → 460 ở Master và 123 → 126 ở M2. Robe giữ 2.259 và 400 cặp tương ứng. Chưa xử lý toàn bộ lưới đã duyệt. Không suy ra kết quả chuyển động, hai phe, va chạm với quân kề hay nghiệm thu trong ván. Giữ [ADR-026](../decisions/026-king-seat.md) ở bản cũ, khóa 4D, các clip và ván M3.3C–D r1.

## Dựng lại

Chạy từ gốc với dữ liệu nguồn cục bộ, phụ thuộc web đã cài và tên lượt mới. Các tệp xem, ảnh và log nằm ngoài Git. Lệnh tạo cảnh và ảnh từng góc. Bảng so và tệp đối chiếu với r9 là chứng cứ riêng của lượt r11.

~~~powershell
$take = "lap-$([DateTime]::Now.Ticks)"
foreach ($level in 'master','m2') {
  blender -b -t 4 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/king_lap.py -- $take $level
  if ($LASTEXITCODE) { throw $level }
  node web-preview/scripts/king-lap.mjs $take $level
  if ($LASTEXITCODE) { throw $level }
  node web-preview/tests/king-lap.mjs $take $level final
  if ($LASTEXITCODE) { throw $level }
}
python -m unittest discover -s blender/tests -p 'test_king*.py'
python -m ruff check blender/characters/king/lap.py blender/characters/king/lap_cloak.py blender/tools/king_lap.py
~~~

Sai lệch khi nhập lại 12 lưới dưới 0,000019 mm. Khi đóng băng M2 có tiếp tuyến áo choàng dài 0, một ở r9 và hai ở r11. Bước đóng gói dựng trục trực giao cho tiếp tuyến rỗng, giữ nguyên vị trí, pháp tuyến và UV. Dùng `king.glb` sau đóng gói. Validator hai bản đều 0 lỗi, 0 cảnh báo, hai ghi chú về UV và tiếp tuyến không dùng của ngai. Kiểm độ lớn trong Chrome, ẩn lớp, đặt lại và tải ngoại tuyến không gặp lỗi. Sáu kiểm thử Python đạt. Ở r9 đã dựng lại trình xem 4A trên bản sao riêng và chạy [76 ảnh hồi quy](../../artifacts/king-lap/regression-4a/chrome/browser.json).
