# 5D · Nối động tác trên Hậu và Vua

Ngày 22/12/2026, áp dụng [ADR-030](../decisions/030-motion-comparison.md), [3B](../decisions/017-queen-posture.md), [3D](../decisions/020-queen-gait.md) và [4C](../decisions/025-king-motion.md). Codex dựng và tự kiểm tra. Chủ dự án đã duyệt 5D cùng toàn bộ 5A–5E. Không dùng dịch vụ trả phí.

## Cách xem

Mở `artifacts/stage5/join/index.html` bằng Chrome, chọn quân và nhấn **Phát**. Bấm tên từng pha để tua đến mốc. Chọn **Cận chân** và bỏ **Trang phục** để nhìn chuyển trụ. Có thể kéo xoay và phóng to. Chọn **Ngược** để kiểm tra khi phát lại. Tệp `queen.blend` và `king.blend` cùng thư mục chứa action chỉnh sửa được ở mức 20k. Các bản thử chỉ phục vụ QA.

| Khung ở 30 Hz | Pha | Đích |
|---|---|---|
| 0–92 | Đứng lên | Giữ ngai tại chỗ, hai tay nhả, hai chân về trụ |
| 92–212 | Đi thẳng | Tiến thêm 60 mm sau khi rời ghế |
| 212–301 | Xoay trái | Thêm 90° tại chỗ |
| 301–316 | Dừng | Giữ nguyên điểm đến 0,5 giây |

## Tái tạo

Từ thư mục gốc, cần các đầu vào và môi trường 4F trong [README](../../README.md). Các lệnh ghi lại bản thử trong `artifacts/stage5/join`. Dừng khi có lỗi.

~~~powershell
foreach ($name in 'queen','king') {
    $n = if ($name -eq 'queen') { 3 } else { 2 }
    blender -b -t $n --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/join_motion.py -- $name
    if ($LASTEXITCODE) { throw $name }
    blender -b -t 2 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/join_review.py -- $name
    if ($LASTEXITCODE) { throw $name }
}
node web-preview/scripts/join.mjs
if ($LASTEXITCODE) { throw 'join.mjs' }
node web-preview/tests/join.mjs
~~~

[Trình dựng](../../blender/tools/join_motion.py) dùng điều khiển từ model Hậu Front và rig Vua 4B. Với Hậu, phân phối tiến thân khi đứng dậy sang `CTRL_Root`, bù ngược phần đó trên `CTRL_Pelvis` và `CTRL_SkirtHem`. Giữ nguyên tư thế thế giới của chân, thân và gấu. Với Vua, tạo lại cảnh 4D từ tài sản gốc trong `base/20`, kiểm tra khóa GLB, thay action trên bản sao và bỏ kiếm, bao khỏi bài. Cộng vị trí Root cuối pha vào mỗi đoạn tiếp theo. Các pha gặp nhau khi đã dừng và hai chân chống đất. Bài này không kiểm chứng chuyển hướng giữa bước hoặc trộn hai clip lúc chơi.

Chỉ công cụ đối chiếu dùng GLB đã khóa ở `validation/latest`. Tham chiếu Hậu theo `20-seat` 0–92, `20-gait` 1–120, 122–210. Vua theo `king-4d/20` 437–529, 635–754, 756–844. Giữ mẫu cuối ở đoạn dừng. Khi so hình bỏ phần tịnh tiến bằng cách bám nhân vật. Ở đối chứng đi, xoay, không có ngai bên cạnh. Trong trang xem 5D luôn giữ ngai tại vị trí ban đầu.

## Số đo

Blender 5.3.0 `02f0899d78e3`, Node 24.22.3, Chrome 159.0.8154.108. Đã lưu, mở lại và nhập lại cả hai GLB. Đối chiếu biên các lớp ở 317 khung nguyên với sai số cho phép 0,005 mm. glTF Validator báo 0 lỗi, 0 cảnh báo. Xem `queen.json`, `king.json` để tra biên, mã băm, đường Root và sai lệch đế tại các điểm nối.

| Phép đo | Hậu | Vua |
|---|---:|---:|
| Byte GLB | 3.745.696 | 1.304.752 |
| Vị trí tiến Root ở 0 / 92 / 212–316, mm | 0 / 23 / 83 | 29,45 / 42,45 / 102,45 |
| Đế lệch ở 92, mm | 0,000050 | 0,001621 |
| Đế lệch ở 212, mm | 0,000078 | 0,000090 |
| Đế lệch ở 301, mm | 0,000016 | 0,000016 |
| Lệch biên lớn nhất trên mẫu Chrome, mm | 0,000057 | 0,000630 |
| Lệch vị trí cổ chân lớn nhất tại các điểm nối trên Chrome, mm | 0,000032 | 0,001618 |
| Lệch lớn nhất của các khớp ngoài Root so với bài gốc trên mẫu Chrome, mm | 0,000051 | 0,000633 |

Đo các đỉnh Body thấp hơn 1 mm ở dáng nghỉ trong phạm vi ±2 khung quanh mỗi điểm nối, bước ¼ khung. Lấy mẫu giữa làm mốc. Giữ ngưỡng 0,01 mm cho thử nghiệm nối. Vận tốc tịnh tiến Root tính bằng sai phân bằng 0 tại các điểm nối. Ma trận ngai giữ nguyên trong Blender, sai lệch vị trí đo trên Chrome bằng 0. Xoay trái sai lệch dưới 0,000001 rad. Bản Hậu có bản đồ pháp tuyến nhúng, cách tối ưu kênh hai quân khác nhau. Không suy ra mức tiết kiệm dung lượng riêng của animation từ độ lớn hai tệp.

## Quan sát

- So trực tiếp ảnh trước và sau Workbench trong `blender-queen`, `blender-king` và Chrome trong `web-1797888896068`, cùng mốc và góc ở từng cặp. Ảnh mang tên `before` và `after`, khung, góc hoặc `foot`. Đã xem 24 cặp mỗi quân trong từng ứng dụng. So toàn thân ở 0, 37, 69, 92, 138, 212, 250, 301. Góc 0°, 45°, ±90°, 180° tại 92. So cận chân ẩn áo ở 90/92/94, 138, 210/212/214, 250, 299/301/303.
- Ở 37, hai quân nghiêng thân, tay rời chỗ tì. Ở 69 nhìn ngang thấy lưng rời ngai. Hậu đứng thẳng ở 92, mép khăn vẫn theo má, tay hạ hai bên. Váy che gần hết giày khi đi. Ẩn áo thấy rõ gối gập ở 138. Vua có khoảng mở dưới choàng khi khuỷu rời tay vịn. Ở 250 hai gối lệch nhau khi quay. Khi về trụ tại 301, vị trí hai đế, đường viền gấu và râu ổn định trong các cặp đã xem. Các tiếp xúc tay vịn, tay với đùi, vải với ghế ở tư thế đầu kế thừa 3B/4C. Không đổi hình thể, trọng số hoặc vùng ngoại lệ.
- Chrome thử phát qua ba điểm nối ở 1× và 0,25×, cả hai chiều cho hai quân. Xem 24 ảnh đang phát trong `playback.png`. Thử tua, ẩn áo, đổi góc, đổi quân, màn hình 390 × 844, lỗi giải mã và phục hồi. Trong Blender xem ảnh tại khung và đo cả khung lẻ. Chưa xem phát liên tục trong Blender hoặc quét mọi giao mặt giữa các khung. Chưa kết luận mỹ thuật, xử lý cản đường hoặc tính hợp lệ của một nước cờ.
- Ở lượt đầu, lưới sàn vẽ lên đế khi xem từ dưới. Đã ẩn lưới ở chế độ cận chân, chạy lại toàn bộ kiểm tra Chrome và đo thêm từng khớp so với bài gốc sau khi cộng quãng tiến. Xem `web-1797889004114/result.json` và `final-5d.png` ở lượt cuối. So lại trước và sau tại 92 chéo, 250 ngang, 92/250/301 cận chân của hai quân. Không còn vạch sàn trên đế. Bàn chân Vua vẫn có cạnh gãy nhẹ ở gót khi phóng lớn như bản đối chứng. Chưa có đánh giá độc lập.
