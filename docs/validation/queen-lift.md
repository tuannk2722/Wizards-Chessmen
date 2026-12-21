# Hậu 3E · Nâng, xoay và đặt ngai

Ngày 20/12/2026, nhánh `feat/queen-sit-stand`, nền `069aac2`. Chủ dự án duyệt 3D và mở [3E](../decisions/021-queen-lift.md). Codex dựng chuyển động, tích hợp, kiểm tra và tự rà soát. Một agent phụ trách trình xem và hồi quy 3D. Chủ dự án đã duyệt kết quả 3E. Chưa có đánh giá mỹ thuật độc lập. Công cụ cục bộ, không tốn credit dịch vụ.

Khi dựng lại, đối chiếu cả [khóa 3F](queen-sync.md).

## Cách xem

Chạy theo [README](../../README.md). Hai cảnh `20-lift.blend` và `Master-lift.blend` trong `validation/latest/queen-lift` giữ action `AN_Queen_Carry` và `AN_Throne_Carry`. Giới hạn thời gian Blender ở 0–240 cho LiftLeft hoặc 241–481 cho LiftRight. Trình xem tính từ 0 ở mỗi bài. Nhấn **Phát** ở góc chéo bên hông để thấy khoảng cách từ đế ngai xuống sàn. Chọn **Hai tay**, **Từ trên**, bỏ lưới và dùng 0,25× để kiểm tra lúc đổi từ nắm sang nhả.

| Khung cục bộ | Cần xem |
|---|---|
| 0–39 | Cúi nhìn, đưa tay qua mép. Ngón cái ở phía Hậu |
| 39–58 | Gập từng ngón qua mặt trước và chùng gối |
| 58–86 | Giữ thế nắm, nhấc sau 62, mở khuỷu ra hai phía |
| 86–158 | Đổi chân trụ, xoay 90°, giữ ngai cách sàn |
| 158–182 | Gối đón tải, đặt xuống ở 178, hai tay còn giữ |
| 183–240 | Mở ngón, rút qua mép, buông tay. Ngai đứng yên |

## Đối chiếu trực quan

Dùng `chess-task`, `blender-director`, `rigging`, `animation`, `qa-review`, `threejs-game-director` và `threejs-qa-release`. Bám lệnh CLI và bộ kiểm tra ảnh của dự án. Tất cả tên ảnh dưới đây tính từ thư mục kiểm tra tương ứng.

- Trước khi dựng, đối chiếu ba ảnh bàn tay ôm lưng ghế với `queen-grip/b-20-1051-0-34.png`, hai góc 55° và −65°, góc ngón cái −98° và toàn thân 45°, 90°. Đối chiếu `queen-gait/b-20-158-45-full.png`, góc 90° và khung 248 chính diện. Giữ chiều ngón cái đối diện bốn ngón, độ xòe và cao độ đầu ngón của 3C. Đổi từ vung tay tự do sang tay bám vật.
- Blender Workbench, ảnh `b-<mức>-<khung>-<góc>-<chế độ>.png`. So toàn thân 0°, 45°, 90°, −90°, 180° ở 60, 120, 361, 419 cả hai bản. Khi nhìn theo hướng mặt ghế, lưng ngai che đầu gối. Nhìn ngang mới thấy đế rời sàn và tà không bị kéo đi theo. So `before-hem.png` với `b-20-60-90-hem.png` và cùng góc toàn thân. Đã bỏ phần nhấc gấu thừa lúc hông hạ.
- Khi để đầu chịu cả góc cúi, 20k có tự giao mép khăn ở 326 khung. So `before-20-60--90-full.png`, `b-20-60--90-full.png` và cận má. Chia ¾ góc cúi cho cổ, giữ hướng nhìn xuống và đường viền má. Hai tay vẫn ôm mép tại 60 và 120. Ảnh `hands` từ 38,75 tới 218 gồm lúc qua mép, nhấc, hạ và mở ngón. Góc `L`, `R` cho thấy ngón cái ôm mặt sau và cổ tay không xoay ngược khi đổi hướng. Ẩn ngai ở góc `cuff` để thấy lòng ống. Góc `bottom` thấy đủ hai đế giày dưới gấu. Trong Blender xem khung và khung lẻ, không phát liên tục.
- Kiểm tra `arms` khi ẩn áo và ngai tại 74, 86, 120, 158, 168 và các khung tương ứng cộng 241. Phép thử đầu coi mọi tự giao trên 55 mm trong dáng gốc là lỗi. Kiểm tra cả hai mặt ở 91 khung 20k cho thấy sáu vị trí tâm tam giác ở nếp nách trước, cao 62–64 mm, khi bắp tay ép sát thân để đỡ vật. Không thấy xuyên ra ngoài áo. Chỉ cho phép nếp này ở 74–168, ghi riêng `axillaFrames` trên 20k. Vẫn kiểm tra ngoài vùng này. Nếp khuỷu, kẽ ngón khép, đệm ngón ép mép và các đường ráp vai, khăn, thân, hai tà đã có ở Front vẫn có giao mặt.
- Chrome, so ảnh trước và sau `firstSide.png` với `finalSide.png` tại 60, `firstHands.png` với `finalHands.png` tại 120 và `firstBase.png` với `finalBase.png` tại 178. Xem cả hai mức, hai hướng ở `c-*.png`, `left-*.png`, `right-*.png`. Xem thêm `detail-<mức>Cuff.png`, `Hem.png`, `Axilla.png`, `Thumb.png`, `Release.png` và `Set.png` khi tắt lưới. Các ảnh trước sửa và ảnh bổ sung là bằng chứng riêng của lần này. Lệnh dựng lại tạo ảnh chuẩn Blender và Chrome.
- Xem 16 dải `play-*.png` trích từ phát thật cả hai chiều, cả hai mức, cả hai bài. 1× chạy hết bài, 0,25× xem cận tay 44–76 và 198–166. Ngai đi cùng tay qua đổi trụ, dừng trước khi ngón rời mép. Bản 20k còn thấy cạnh ở kẽ ngón và khuỷu khi phóng lớn, Master mềm hơn. Lưới sàn có thể che cận cảnh từ dưới, dùng tùy chọn tắt lưới.

## Kết quả kỹ thuật

Blender 5.3.0, Chrome 159.0.8154.108, Node 24.22.3. SHA-256 model `4037c673d16efdeb69eb9e32e9e697dc6351e9ef7e471c7fecf8faed668d0ac8`, ngai `d31c85a006d7d79827a5476e1cd7a9eb91344351a78a22a3d6a4c14bc7fa4010`. Giữ khóa 3B.5.

| GLB | Tam giác gồm ngai | Byte | SHA-256 |
|---|---:|---:|---|
| 20-lift | 27.048 | 3.873.308 | `15e7ffe278d700e41d6a5a68efffb819b32d28ac0d807a77104cb0bcc2cf6fd7` |
| Master-lift | 704.796 | 24.577.148 | `4bbc74f2e46213d6b2c46408068b891ba5a3d022f13bbd9b9c98a188fb3b2b49` |

- Nhập lại 482 khung mỗi bản, so biên tám lớp và ma trận bốn node ngai. GLB trùng 188 kênh thời gian và giá trị, 62 xương biến dạng. glTF Validator không báo lỗi hay cảnh báo. Kiểm tra đế, tay, kích thước và giao với ngai từng khung. Quét tự giao và giao giữa các lớp toàn thân ở 482 khung 20k và 26 tư thế Master. Không phát hiện tự giao ở khăn và các lớp vải đã quét sau sửa.
- Ở 86–158 đế cách sàn khoảng 8,90–9,44 mm. Hai tay cùng chạm trong 58–182. Giao cuối với ngai ở 212 trên 20k, 213 trên Master. Không thấy vải chạm ngai. Sai số cổ tay so với đích dưới 0,002 mm. Độ trượt đế giày khi đặt phẳng dưới 0,000011 mm.
- Sai lệch chiều dài xương tay dưới 0,00001 mm, sai lệch tỉ lệ ngai dưới 0,000001. Dải da ngón cái theo `SizeAudit` đổi tối đa 1,41% trên 20k và 0,72% trên Master. Bốn ngón còn lại có dải đổi tối đa 8,54% và 0,72%. Đây là biến dạng cục bộ trên da khi gập.
- Chrome so vị trí và hướng ngai, 32 khớp tay và hai đế với dữ liệu Blender. Độ lệch khớp trong hệ ngai so với lúc khóa dưới 0,0013 mm trên khung nguyên, tối đa 0,0101 mm khi kiểm tra bổ sung cách ¼ khung. Xem `browser.json` cho thử nghiệm khung nguyên và nhịp phát. Có thử tải lỗi, phục hồi, đổi mức, màn hình 390 × 844, ẩn lớp, nhảy mốc và vẽ lại. 10 lượt vẽ gồm lưới sàn. Khoảng khung p95 khi thử 20k là 18,6–23 ms trên máy phát triển, có chạy đồng thời kiểm tra khác. Chưa đo toàn bàn trên thiết bị yếu.
- Chạy lệnh 3E theo README, `--check-sync`, Ruff, 5 bài Python, build web, 3 bài Node, `smoke`, `support:smoke`, `motion:smoke`, `posture:smoke`, `runtime:check`, `grip:smoke`, `gait:smoke` và `lift:smoke`. Vite vẫn cảnh báo kích thước gói chính. Mở lại các liên kết 8773 trong Chrome. Không chỉnh nguồn hoặc chuyển sang game-ready.

Giữ hai bản xuất có mã băm ở trên làm đối chứng cho các bài sau. Đây là diễn xuất bằng keyframe. Chưa xác định lực tại từng đệm ngón hay mô phỏng động lực học của ngai.
