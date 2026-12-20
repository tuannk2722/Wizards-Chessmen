# Hậu 3D · Đi và xoay tại chỗ

Ngày 20/12/2026, nhánh `feat/queen-sit-stand`, nền `069aac2`. Chủ dự án đã duyệt 3C. Codex dựng và tự kiểm tra bài mới theo [ADR-020](../decisions/020-queen-gait.md). Một agent phụ trách trình xem và kiểm tra hồi quy 3C. Chủ dự án đã duyệt 3D. Chưa có đánh giá độc lập. Dùng máy và công cụ cục bộ, không dùng credit dịch vụ.

Khi dựng lại, đối chiếu cả [khóa 3F](queen-sync.md).

## Cách xem

Chạy [lệnh trong README](../../README.md). Trong `validation/latest/queen-gait`, hai cảnh `20-gait.blend` và `Master-gait.blend` giữ action `AN_Queen_Locomotion`. Ba bài riêng ở 30 fps. Các khung trên web được tính từ 0 trong từng bài.

| Bài | Khung Blender | Nên xem trên web |
|---|---|---|
| Walk | 0–120 | 18, 33, 39, 46, 60, 88, 109. Đi 60 mm, thu chân rồi dừng |
| TurnLeft | 121–210 | 13, 21, 37, 53, 69, 89. Chân trái mở trước, quay trái 90° |
| TurnRight | 211–300 | 13, 21, 37, 53, 69, 89. Chân phải mở trước, quay phải 90° |

Nhấn **Phát**. Tắt **Trang phục**, chọn **Hông và chân**, nhìn ngang để thấy nhấc gót và bàn chân lăn về mũi. Bật áo, nhìn từ dưới để kiểm tra lòng váy và hai đế. Máy quay theo gốc di chuyển. Lưới 10 mm không đi cùng nhân vật. Phát ngược chỉ dùng để xem lại cùng đường đi.

## So sánh trực tiếp

- Trước khi dựng, xem bước rời ngai ở `queen-posture/frame-55-45.png`, `body-55.png`, `cloth-55.png`, `body-72.png` và trích đoạn `Queen_ThroneSweep_Preview.mp4` cũ. Bài 3B bước ngắn khi đứng lên, đế ngang và gấu che gần hết chân. Video cho thấy đường bao khi xoay nhưng chân bị tà che. Không dùng dữ liệu bước hoặc vị trí ngai cũ để điều khiển bài mới.
- Blender Workbench, ảnh `b-<mức>-<khung>-<góc>-<vùng>.png`. So toàn thân ở 0°, 45°, ±90° và 180° tại 0, 39, 60, 120, 158, 210, 248 và 300. Kiểm tra cơ thể khi ẩn trang phục, lòng ống tay và dưới đáy. Khi nhấc chân, thấy hai đế ở hai cao độ, chân trụ giữ hướng trong lúc chân kia bước. Ống tay vẫn có khoảng trống quanh cổ tay. Ở góc nghiêng, gấu che chân gần như hoàn toàn khi mặc áo.
- So các khung chân và dưới gấu ở 32–60 cách 3,5 khung, 142–174 và 232–264 cách 4 khung. Lần đầu 20k có 19 khung giao gối với váy ở bước đi. So lại 18, 33, 60 trước và sau trên Chrome và góc nghiêng 60 trong Blender. Đã giảm độ nhấc ở hai đầu hành trình, tính độ đưa vải theo đầu gối tiến xa nhất và điều chỉnh trục lăn giày. Vải cong ra ở tầm gối rồi hạ khi chân qua trụ.
- Trong lượt xoay phải, 20k từng có 40 khung tự giao ở nếp khăn bên má phải, khoảng 75–78 mm. Chia bớt góc quay sớm của đầu cho vai. Xem lại Blender ở 223, 227, 233, 240, 260, 272 và Chrome góc −90° ở khung cục bộ 16, 22, 49. Mép khăn vẫn đi cùng má, đầu và vai đổi hướng trước chân. Kiểm tra tự giao trên 20k không còn báo ở khăn. Bài kiểm tra web bắt lại trường hợp này.
- Chrome, xoay trái khung 35, nhìn chéo sát gấu. Khi tắt normal map thì hai vệt tối mảnh biến mất cùng chi tiết chạm. Trình xem 3D giữ chi tiết bằng cách khôi phục thành phần Z hướng ra ngoài từ hai kênh RG cho Skirt như với Body. Vẫn thấy chênh sắc nhẹ khi phóng lớn. Giữ nguyên atlas và vật liệu của GLB.

## Phạm vi kiểm tra

`gait_queen.py` dựng từ model có SHA-256 `4037c673d16efdeb69eb9e32e9e697dc6351e9ef7e471c7fecf8faed668d0ac8`. Giữ dấu Front, kiểm tra từng lớp 20k và SHA-256 ảnh pháp tuyến theo khóa 3B.5. Chạy Blender 5.3.0, Node 24.22.3, Three.js 0.187.0 và Chrome 159.0.8154.108 trên Windows.

Tệp JSON cùng tên mỗi GLB lưu `feet` theo khung. Ba số mỗi bên là cao độ đế thấp nhất, độ nhấc đặt trước và sai số lớn nhất tại cổ chân hoặc điểm kiểm tra mũi giày, đơn vị mm. Nhóm đế chọn theo bên và Z dưới 1 mm khi nghỉ. Đo `flatSlipMm` trên toàn bộ nhóm so với đầu lần đặt phẳng liên tục. Khi lăn gót hoặc mũi, điểm tì dịch dọc đế nên kiểm tra riêng cao độ và hướng. Giữ ngưỡng sai số đích 0,01 mm, trượt phẳng 0,005 mm và độ lún sàn 0,015 mm.

Kiểm tra giao tam giác trên cả tám lớp ở 20k. Trên Master chỉ quét vùng thân dưới với Skirt, Fold, Drape, lấy tam giác có ít nhất một đỉnh dưới 43 mm ở dáng nghỉ. Chặn giao với Body có tâm tam giác cơ thể thấp hơn 38 mm sau biến dạng. Giữ vùng ráp cổ, vai, tay áo, khăn, vương miện và phần hai tà chồng lên váy. Đây là các đường ráp và lớp vải có sẵn ở Front. Không suy rộng sang mọi chuyển động hoặc mọi thời điểm giữa hai khung.

## Kết quả bản xuất

| GLB | Byte | SHA-256 |
|---|---:|---|
| 20-gait | 2.613.152 | `1cd60558d71324655f7257dd5a51c0e8835c68d7bf76c64cce463a4577516b8d` |
| Master-gait | 23.316.908 | `d8206e73361b5b2067dc9fd5a24f32c9ceab59dd92edcb4f0355927ec4a45bdd` |

- Nhập lại đủ 301 khung mỗi bản trong Blender, so biên tám lớp. Blender cảnh báo chọn armature theo tên khi tách cha lưới trên bản sao để xuất. glTF Validator trả 0 lỗi, 0 cảnh báo. Hai GLB trùng 186 kênh thời gian và giá trị. Không đổi dấu khóa 3B.5.
- Không còn giao gối hoặc giày với váy trong vùng kiểm tra. Độ trượt lớn nhất khi đặt đế phẳng dưới 0,000017 mm ở cả hai bản. Lúc lăn chân, bản 20k có điểm thấp nhất lún 0,0047 mm. Ở Master có lúc điểm thấp nhất của hai đế cao hơn sàn 0,026 mm. Đây là sai lệch nhỏ giữa hai lưới khi dùng cùng trục lăn. Gấu váy luôn cách sàn khoảng 0,013–0,536 mm.
- Chrome, xem `c-<mức>-<bài>.png` tại Walk 60 và hai bài xoay 45. Xem 24 dải ảnh `play-<mức>-<bài>-<tốc độ>-<chiều>.png` trích khi phát thật. Chạy toàn bài ở 1× hai chiều, xem đoạn đổi trụ ở 0,25× hai chiều quanh 53–67 khi đi và 38–51 khi quay. Chân sau nhấc gót, vượt qua chân trụ rồi tiếp đất. Khi quay, hai chân lần lượt đổi hướng và gấu theo sau. Ở góc trước, nhịp bước nhỏ dưới váy dài chủ yếu thể hiện qua chuyển động hông và tay. Bản 20k lộ cạnh ở gối khi ẩn áo. Trong Blender xem các khung và khung lẻ, không phát liên tục.
- Đối chiếu độ cao hai đế trên lưới biến dạng của Three.js với Blender suốt 301 khung mỗi bản, lệch tối đa dưới 0,000025 mm. Sai số vị trí hai bàn chân ở đích dưới 0,000008 mm. Thử tải lỗi và khôi phục, đổi mức, ẩn lớp, kiểm tra chiều rộng 390 px và vẽ lại cùng khung. Dữ liệu từng lượt ở `browser.json`. Một Hậu 20k có 20.148 tam giác, 9 lượt vẽ tính cả lưới sàn. Chưa đo lại toàn bàn hoặc thiết bị yếu.
- Chạy các lệnh dựng và xem 3D theo README. Kiểm tra `--check-sync`, Ruff, 5 bài Python, build web, 3 bài Node, `smoke`, `support:smoke`, `motion:smoke`, `posture:smoke`, `runtime:check`, `grip:smoke` và `gait:smoke`. Lượt thử trên GLB 20k trước sửa bị chặn bởi kiểm tra tự giao khăn. Lượt cuối qua cả hai bản. Đã mở lại từng liên kết tại cổng 8772 trong Chrome.

Chủ dự án đã duyệt nhịp đi và xoay, mở [3E](queen-lift.md). Ba bài vẫn thuộc phòng thử và được giữ làm đối chứng.
