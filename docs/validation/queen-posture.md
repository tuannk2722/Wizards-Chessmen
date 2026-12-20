# Hậu · Đứng lên và ngồi xuống 3B

Ngày 20/12/2026, chủ dự án chốt hình thể [Hậu 3A](queen-motion.md) và mở 3B trên cùng mẫu. Dựng lại từ nguồn 04, ghép ngai theo [ADR-016](../decisions/016-throne.md) và thực hiện [ADR-017](../decisions/017-queen-posture.md). Giữ nguyên ngai và vị trí hai điểm cầm. Cảnh ngồi độc lập đã đồng bộ với đầu và cuối 3B theo ADR-013 cập nhật. Kết quả lần này nằm trong `validation/latest/queen-posture`.

## Cách xem

Mở `index.html` trong Chrome. Nếu chưa có tệp, chạy [quy trình 3B](../../README.md). Thêm phần sau vào cuối địa chỉ hoặc dùng thanh thời gian. Trong Blender, mở `motion.blend`, dùng Timeline và ẩn `COL_Clothing` để xem cơ thể.

| Địa chỉ | Khung đầu | Nội dung |
|---|---:|---|
| `#posture` | 0 | Phát trọn hai chiều ở góc 45°. Có thể đổi tốc độ sang 0,25×. |
| `#seat`, `#stand` | 0, 92 | So dáng ngồi và đứng cùng góc. |
| `#lap`, `#rail` | 0 | Bám theo cổ tay phải ở đùi và cổ tay trái ở tay vịn. |
| `#feet` | 55 | Ẩn trang phục, nhìn hai bàn chân ngang sàn khi bước. |
| `#return` | 142 | Nhìn nghiêng bên phải khi hạ người. |
| `#body`, `#below`, `#cuff` | 0 | Xem cơ thể, bên dưới gấu và lòng ống tay. |

## Đối chiếu hình thể và chuyển động

- **Mẫu trước và sau** — So các ảnh Cycles `frame-0-45.png`, `frame-35-90.png`, `frame-92-90.png` và lượt phát của bản cũ trước khi thay. Ở mẫu mới, khăn phủ sát đỉnh vai, hai mép vạt lật ra khỏi thân váy. Ống tay thu gọn, có thành trong và cổ tay đi qua miệng ống. Dáng đứng lấy theo Front đã duyệt. Bộ ảnh tham chiếu không mô tả đủ các khung chuyển tư thế trên ngai.
- **Blender 5.3.0** — Mở lại cảnh 3B. Xem khung 0 chính diện, ±90°, 45°, sau lưng, dưới đáy, cận chính diện và ±75°. Nhìn từ dưới lên thấy hai đế giày tách nhau bên trong gấu. Khi ẩn áo ở 0 và 70 thấy hông, đùi, gối, cẳng chân và hai chân lần lượt làm trụ. Ở bản thử đầu bàn tay xoay sai và mặt trong hông, gối gập chồng. Đã chỉnh hướng bàn tay và nếp gập quanh khớp.
- **Điểm tì** — Ở 0, 190 và 196 các đầu ngón phải đặt trên vải phủ đùi. Lòng bàn tay vẫn hơi cong. Mép dưới ống tay trái tì lên tay vịn, các ngón buông qua mép. Cho phép ép cục bộ tại các điểm này, ngón cái trái lướt sát vạt ngoài, vải dưới hông tì lên mặt ghế. Giữ tiếp giáp ở cổ, khăn, vai, nách và mép tà để không lộ khe ráp.
- **Diễn tiến** — Ở 19 góc chéo, tay phải đã nhấc khỏi đùi. Ở 33 và 44 góc nghiêng, thân cúi, tay đưa ra trước và hông rời mặt ghế. Ở 54 chính diện và 63 nghiêng, vạt sau thu qua mép đế. Ở 92 nhìn trước, bên trái và sau, tay trở về dáng buông và có khoảng trống giữa gấu với ngai. Ở 116 góc chéo, 137 và 154 nghiêng, Hậu lùi, gập gối và hạ hông. Ở 162 chính diện và 177 chéo, tay trái về sát tay vịn trước khi ngón phải trở lại đùi. Ở 196 góc 45° dáng trở về như đầu lượt.
- **Chrome 159** — Xem `seated.png`, `clothed.png`, `unclothed.png`, `mobile.png` và `playback.png` ở góc phải. Xem thêm bản GLB nhúng phát trên Chrome ở góc trái 90° và chéo 45°, 1× và 0,25×. Các mốc xem chậm gồm 6, 20, 32, 46, 55, 70, 90, 116, 139, 153, 166 và 186. Khi xem 1× có mốc chênh một khung. Không thấy gối lộ ra mặt váy, vạt sau móc vào đế hay ngai dịch chuyển. Xem cận ở `#lap` khung 0, 11, 14, 181, 184 và `#rail` khung 0, 18, 21, 174, 177. Thấy đầu ngón rời mặt vải trước khi viền ống tay rời ghế. Khi trở lại, mép ống tay tì trước và đầu ngón mới hạ xuống.
- Đã mở từng địa chỉ trong bảng bằng Chrome. Góc `#feet` ở 55, 70, 114 và 134 cho thấy hai chân đổi lượt trụ. Góc `#below` thấy hai đế giày và mặt trong của váy. Góc `#cuff` thấy khoảng trống giữa cổ tay và lòng ống. Khi ẩn áo ở `#body`, khung 0 chính diện có vài vệt sáng tối nhỏ ở nếp gập sát hông trên Chrome. Không thấy chúng ở góc mặc áo.

## Kiểm chứng kỹ thuật

- Đối chiếu dấu hình học theo [ADR-015](../decisions/015-queen-motion.md) trên bản dựng từ nguồn, hai cảnh 3A và cảnh 3B. Thử dịch một đỉnh trong bộ nhớ và xác nhận dấu thay đổi. Không ghi thay đổi thử xuống tệp.
- `motion.json` ghi đủ 197 khung từ 0 đến 196 ở 30 khung/giây. Kiểm tra vị trí ngai, đế chân theo quỹ đạo, gấu với sàn, giao tam giác ngoài vùng cho phép và tự giao. Với hai khung có toàn bộ tọa độ trùng nhau, dùng lại kiểm tra giao. Không ghi nhận lỗi ngoài vùng cho phép. Tại 92, tám lưới về dáng 3A sau tịnh tiến 23 mm về trước. Tại 196, tám lưới trở về vị trí khung 0 trong dung sai 0,001 mm.
- Theo `supports`, các đầu ngón phải, ống trái và váy lần lượt ngừng tiếp xúc ở 12, 19 và 33. Khi về, váy chạm ghế ở 159, ống trái ở 176, tay phải ở 183. Đây là các mốc giao bề mặt trong vùng đã định, không đo lực.
- Nhập lại `motion.glb` vào Blender, kiểm tra hộp bao từng lưới và trọng số của chín hiệu chỉnh trên sáu lưới ở cả 197 khung. `export.json` ghi mã băm. SHA-256 rút gọn của BLEND là `50c40d458e60` và GLB là `e8167cab9c86`. Three.js lấy mẫu cách bốn khung, so hộp bao và các trọng số. Trình kiểm tra glTF không báo lỗi hay cảnh báo. Hai ghi chú nút trống ứng với `Grip_L` và `Grip_R`. Xem `browser.json`. Hộp bao không chứng minh mọi đỉnh của bản xuất giống nhau hoặc mọi thời điểm nội suy đều sạch.
- Kiểm thử Python (5), Node (2), `motion:smoke`, `posture:smoke` và Ruff cho các tệp Python đã sửa đều đạt. Bản xem chạy cục bộ, có thể xoay, tua từng đoạn, đổi tốc độ và ẩn áo.

## Giới hạn và trạng thái

Bước ngắn giữ đế gần ngang nên hơi cứng khi ẩn áo. Tay trái tựa qua ống áo, bàn tay không nắm tay vịn. Vải và các điểm ép do rig điều khiển. Chưa mô phỏng lực chống tay, cân bằng động hoặc vải tự do. Lượt về dùng cùng đường chuyển tư thế với thời gian dài hơn và góc cúi nhỏ hơn. Phạm vi là chuyển tư thế trên sàn phẳng với ngai cố định. Chờ chủ dự án duyệt hình ảnh 3B. Chưa mở tương tác cầm ngai hay chuyển bản thử vào game-ready.
