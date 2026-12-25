# 6C · Thư viện chuyển động humanoid

Ngày 23/12/2026, nền `b212204` trên main. Chủ dự án mở [6C](../STAGE-6.md) sau 6B. Codex thực hiện và tự kiểm.

**Nghiệm thu ngày 26/12/2026.** Chủ dự án duyệt bản r2 và yêu cầu chốt, dọn dữ liệu tạm. Đóng 6C với 16 clip Hậu Front và bài đi 60 mm trên Vua ở Master và 20k, theo các điều kiện nối và giới hạn bên dưới. Chưa mở 6D–6E, đổi rig, game-ready hay phát hành.

## Mở bản r2

- [Lệnh dựng](../../README.md#library6c). Mở `artifacts/6c/r2/index.html` bằng Chrome. Chọn quân, lưới và bài. Đồng hồ và menu mốc tính từ 0 ở mỗi clip. Chọn **Hai tay** khi kiểm ngai. Với **Chân trụ**, chọn **Ẩn vải** để thấy đế Hậu.
- Master nằm ở `assets/characters/queen/animation.blend` và `assets/characters/king/animation.blend`. Bản 20k và bằng chứng ở `artifacts/6c/r2/{queen,king}/{20,Master}/`. Mở BLEND bằng Blender 5.3.0. Dùng **Preview Range** theo bảng, có tính cả hai đầu. Hậu mở ở B02. Vua mở ở Walk.
- Dữ liệu clip rời 20k ở `assets/animations/humanoid/{queen,king}/`. Cùng thư mục với `model.glb` là `manifest.json` và các nhóm có clip thật. Dùng lại cách đóng gói Three.js của [Bước 0](step0.md). Tệp lớn và kết quả sinh nằm ngoài Git. Chưa chốt hợp đồng phát hành.
- Giữ Action controller `AN_Queen_Library`, Action ngai `AN_Throne_Library`, `AN_King_Library` và khóa vải Vua. Hậu có bốn asset ngón phải Seat, Cheek, Walk và Grip. Chỉnh bằng controller, không chạy bảng đổi IK/FK Euler của 6B trong cảnh có đích cổ tay quaternion 3E. Sửa đường ngai cần giải lại hai tay.

## Các đoạn và điều kiện nối

Đơn vị Blender là mét, hướng trước −Y, lên +Z. `rootMmDeg` ghi XYZ theo mm và góc quanh Z theo độ ở hai đầu. Root giữ quyền dịch và xoay nhân vật. Không cộng thêm dịch của Pelvis hoặc nhân lần nữa quãng đường 60 mm. `throneInRootStart` và `throneInRootEnd` là ma trận ngai trong hệ Root, theo hàng, tịnh tiến bằng mét. Mốc gồm tên, khung cục bộ và giây. Dùng 30 Hz cho bộ này. [ADR-033](../decisions/033-queen-motion-selection.md) chỉ chốt tần số của A01 và B02.

| Nhóm và clip Hậu | Khung | Điều kiện và diễn xuất |
|---|---:|---|
| Interaction · SeatedCheek | 0–180 | Seated → Seated. B02 chống má phải, tay trái đỡ khuỷu, giữ 82–105 rồi nhả |
| Posture · Sit | 180–210 | Seated, lặp một giây, hai tay tựa |
| Posture · StandUp | 210–302 | Seated → Stand. A01 đứng lên, Root tiến 23 mm, ngai ở lại |
| Locomotion · Walk | 302–422 | Stand → Stand. A01 tiến thêm 60 mm, bảy lần đổi trụ |
| Posture · SitDown | 423–527 | Stand → Seated. Ngai cùng hướng, gốc ngai cách Root 23 mm về sau. Theo nhịp lùi và hạ chậm của 3B |
| Posture · Stand | 528–558 | Stand, lặp một giây, tay thả |
| Posture · Look | 558–630 | Stand → Stand. Nhìn sang trái rồi trở lại, đầu dẫn 8°, cổ theo 4° sau bốn khung |
| Locomotion · TurnLeft, TurnRight | 631–720, 721–810 | Hai bài Stand → Stand độc lập tại chỗ, +90° và −90° |
| Hands · Reach | 811–850 | AtRail → Touch. Đứng sau tựa, gốc ngai cùng hướng ở Y = −40 mm tương đối, đưa cả hai tay qua mép |
| Hands · Grip | 850–869 | Touch → Grip. Ngón cái phía Hậu, bốn ngón khép qua tựa |
| Hands · Hold | 1293–1323 | Grip, giữ một giây ở thế đã khóa trước nâng, đế còn chạm sàn, cho phép lặp |
| Interaction · LiftLeft, LiftRight | 869–993, 1110–1234 | Grip → Landed. Ngai dẫn hai tay. Mốc cục bộ 4 nhấc, 28 mang, 100 hạ, 120 đặt đế. Xoay cùng tải ±90° |
| Hands · ReleaseLeft, ReleaseRight | 993–1051, 1234–1292 | Landed → AtRail. Giữ hướng vừa xoay. Mở ngón, tách khỏi mép rồi thu tay |

**Cách kiểm nối.** Cùng quân và lưới, trùng trạng thái ra/vào, căn Root, giữ nguyên ngai cố định trong thế giới khi đi hoặc xoay tự do. Chỉ ngồi khi vị trí và hướng ngai khớp. Không nối thẳng cuối Walk với SitDown. AtRail đòi hỏi đứng đúng phía tựa. Khi nắm cần trùng cả biến đổi ngai và pha tay. Hold là tư thế trước nâng, không thay Landed. Thả đúng bên vừa xoay. Ba tư thế lặp là giữ tĩnh có chủ ý. Các đoạn khác dừng ở cuối.

Trong Blender xem liền 0–422, 528–630 hoặc từng lượt 3E ở 811–1051 và 1052–1292. Hai lượt 3E có chung động tác vào 0–58 nên thư viện chỉ lưu một cặp Reach và Grip. Không phát qua các vết cắt đặt lại. Trang duyệt cho phép chọn từng đoạn. Ghép động, bù hướng khi đổi giữa bước và gắn nhả trong game thuộc 6D.

**Vua.** Locomotion · Walk 0–120. Cùng nhịp, quãng đường và marker trụ với Hậu. Dùng lại `stride.phase`, `foot` và giải bước theo rig 4C. Lấy độ cao từ đế cong của chính Vua, khoảng ngang mỗi bên 5,22 mm thay cho 6 mm của Hậu. Bù rủ áo và choàng bằng các kênh của Vua, giữ 63 xương thay vì 62. Không kèm kiếm, bao hoặc ngai. Chỉ so bài đi tự do.

## Kiểm chứng ngày 23 và 26/12/2026

Windows, Blender 5.3.0, Python 3.14.2, Node 24.22.3, Three.js 0.187.0, Chrome 159.0.8154.113, Playwright Core 1.65.2 và FFmpeg cục bộ. Hai tài liệu gốc trong Downloads khớp SHA của [hồ sơ nền](foundation.md). Áp dụng phần 6 và giai đoạn D của *tài liệu.md*, phần 10–11 của *tài liệu thêm.md* theo [ADR-032](../decisions/032-animation-workflow.md). Dùng nguồn nội bộ của dự án, không gửi ra ngoài, không dùng credit hay mua công cụ.

Chạy [quy trình README](../../README.md#library6c) với `r2`, `--author` cho hai Master và bước đóng gói. Dựng từ model Hậu Front, ngai chuẩn, rig và đạo cụ Vua theo khóa. Không đọc kết quả 6B hay 3E để sinh clip. Hai lượt làm việc khoảng 01:58–02:12 ngày 23 và 06:04–06:10 ngày 26 theo giờ máy, có gián đoạn và tiến trình chồng nhau. Không quy thời gian gián đoạn thành lao động. Chủ dự án chưa phải chỉnh xương. Chưa đo công duyệt.

| Bằng chứng r2 | Hậu 20k | Hậu Master | Vua 20k | Vua Master |
|---|---:|---:|---:|---:|
| Clip | 16 | 16 | 1 | 1 |
| Byte model và tổng clip nén, chưa tính trang và manifest | 5.357.332 | 37.064.676 | 965.930 | 70.778.339 |
| Chênh đỉnh lớn nhất ở hai đầu cùng tư thế sau căn Root, mm | 0,0000284 | 0,0000306 | 0,0000206 | 0,0000220 |
| Dịch đế lớn nhất giữa pha trụ trong Blender, mm | 0,069244 | 0,069049 | 0,049352 | 0,049037 |
| Cùng phép thử trong Chrome, mm | 0,004692 | 0,004688 | 0,003744 | 0,003742 |

Số đo làm tròn lên. Trong bảy bước, lấy mẫu mỗi ¼ khung ở 4–10 khung sau từng mốc 11 + 14i của Walk. So đế cùng bên trong thế giới, không suy rộng sang lăn gót. Blender nội suy controller, Chrome nội suy xương đã bake. Sai số nối tính trên lưới trong hệ Root, bỏ ngai ở trạng thái Stand khi quân đã rời ngai. Điều kiện vị trí ngai vẫn phải được thỏa riêng. Không kết luận về trộn giữa bước.

**Đầu ra.** Từng bộ trong `r2` có `result.json` và `manifest.json` ghi SHA-256 cảnh, GLB và clip. Mở lại bốn cảnh, đúng Action, slot, mốc theo tên và khung, không thiếu ảnh tệp. Các mốc Support_L và Support_R lặp theo chân trụ, tra cả thời gian. Hai SHA-256 của cảnh Master như sau.

| Cảnh | SHA-256 |
|---|---|
| Hậu | `ae5d3344bd95e2930d3dd3a1d78b58751369ef433a24c8f94846f3887bdfa21c` |
| Vua | `08343689b39bb8d83c594a56eda908fba9c32ba191e8c7768ac93c9fa6b679b7` |

**ASSET-04, ANIM-01.** Blender nhập lại GLB và đối chiếu hộp bao từng lớp từng khung, thêm trọng số morph Hậu. Validator báo 0 lỗi và 0 cảnh báo cho bốn GLB có chuyển động và bốn model tách. Đọc lại gzip và so từng kênh ở từng khung nguyên, lệch thành phần tối đa 5,97 × 10⁻⁸. Kiểm riêng mã băm hai model và 17 clip trên đĩa dưới `assets/animations/humanoid`. Trang ngoại tuyến nhúng cùng dữ liệu theo quân và mức lưới.

**ANIM-04, 06, 08 và T-02.** Hai quân đều tiến 60 mm. Hậu xoay tại chỗ và xoay có tải đủ ±90°. Hai cổ tay lệch đích dưới 0,00195 mm trong Blender ở khung nguyên. So với Grip từng bên ở ¼ khung trong Chrome, độ dịch dưới 0,01003 mm. Đế ngai lên tối đa 9,440 mm. Kiểm tiếp xúc da với mép và vùng ngoài hai tay từng khung khi nâng, kiểm thêm các lớp ở mốc chính. Tiếp xúc cuối ở 212 trên 20k và 213 trên Master theo đồng hồ 3E, cả hai hướng. Đã tách ở 214. Chưa thử đường chéo, 2–7 ô hoặc ghép runtime.

**Chrome.** Lượt web đầu gián đoạn. Lượt đủ `r2/web-1798239998659/` có `result.json`, 98 ảnh và video `queen_20-Walk.mp4`, `queen_20-LiftLeft.mp4`. Đã mở và kiểm hình trích từ cả hai video. 34 trường hợp, 2.790 mẫu khung nguyên tính cả hai đầu, độ lệch lớn nhất của các mốc xương và Grip dưới 0,000058 mm. 32 lượt phát quanh Walk, SeatedCheek và LiftLeft ở ±1× và ±0,25×. Không lỗi trang hoặc cảnh báo gắn track. Đã thử thêm tải lại, lặp Hold qua cuối, từng bước ±1 khung và ẩn khăn ở 960 × 720.

**ANIM-07, 11, T-03, 12, 15.** Đã kiểm tua theo từng marker, đồng hồ, tạm dừng, thiếu gói Vua qua HTTP 404, chặn phát rồi đổi quân và tải lại thành công. Chưa thử phát sự kiện đúng một lần, Impact, bỏ qua theo luật, ẩn tab giữa nước, dự phòng khi thiếu clip trong ván hoặc đồng bộ lịch sử. Không kết luận đạt GAME-06 hay M2/M3.

## Tự xem và sửa

- Mở cảnh riêng bằng Blender, ảnh trong `review/` và `ui/` từng bộ. Các log `artifacts/6c/ui-*.log` ghi phát thuận và ngược ở 1×, 0,25× quanh 105, 302, 586, 869, 989 và 1011 của Hậu, 46 của Vua. So chính diện, hai bên, sau, chéo và góc chơi với Chrome. Khi tải máy cao có bỏ khung trong Blender. Xem ảnh lấy mẫu và nhật ký, không quan sát liên tục mọi clip ở mọi góc.
- **A01 và B02.** So sáu mốc xương mọi khung nguyên với bốn bản 6B r3, sai lệch bằng 0. Ảnh Blender `walk.png`, `feet.png`, `cheek.png`, `unveiled.png` của hai mức trùng RGB với ảnh 6B tương ứng ở 138 và 90. Ở 37 và 69 của StandUp, ngai che chân từ sau, góc bên cho thấy hông rời ghế. So SitDown 50 và 90 khi hạ và tựa lại. Ở Walk 46 ẩn vải thấy chân dưới gấu. Master có nhiều nếp dọc hơn. Vua có đế lộ dưới áo, đuôi choàng theo bước.
- **Tay và mặt.** So 48, 65, 78,5, 90, 111,5, 120, 135 ở B02. Lòng tay phải áp má, cằm còn thấy, tay trái đỡ khuỷu. Ẩn khăn thấy đường nối vai với ống tay như 6B, khăn che khi mặc đủ. Giữ các vùng ép tay áo, khăn, váy với ngai của bài đã duyệt. Look ở 24–42 có đầu và cổ dẫn lệch nhịp, không phát hiện khăn tự giao ở các khung nguyên. Không sửa thân hoặc trang phục.
- **Ngai.** So 35, 39, 48, 58, 74, 101, 120, 155, 178, 182, 200, 214, 240 của hai lượt 3E. Ngón ôm qua mép, khuỷu khép khi đón tải, đế đặt xuống trước khi rút ngón. Cho phép tì cục bộ ở đệm ngón và nếp khuỷu theo [3E](queen-lift.md). Không thấy xuyên lộ mới ở các góc đã xem. Số cặp giao không cho biết độ sâu.
- **Phản biện mã.** Một agent rà độc lập phát hiện phép kiểm r1 đòi xoay thêm khi thả, điều kiện vị trí ngai còn thiếu và rủi ro dùng công cụ Euler với tay quaternion. Đã sửa và thêm hồi quy hướng thả. Một agent khác viết bài Chrome, phát hiện cần giữ cả hai khóa STEP của Vua. Đã sửa khâu tách, thử lại và chuyển nhãn khỏi hình cận. Chưa có duyệt mỹ thuật độc lập.

**Hồi quy.** Ruff, 28 kiểm thử Python, `rig_queen.py -- --check-sync`, `--check-studies` và `npm.cmd --prefix web-preview run queen:check` qua các bước đến hết hai hướng nâng ở cả hai lưới. Vite còn cảnh báo kích thước gói. Xem `artifacts/6c/--check-*.log`, `queen-check.log`, `regression6b.log`, `author.log`, `verify2.log` và `web2.log`. Bốn bài 6B chạy lại trên bản sao dưới `artifacts/6b/qa6c`. Đóng gói lại hai model và mười clip Bước 0 trong thư mục riêng, khớp cả 12 SHA. Chưa đo hiệu năng game.

## Dọn sau nghiệm thu ngày 26/12/2026

Sau khi chốt ở `9706f4b`, đã chuyển 214 tệp tạm (466.407.086 byte) vào Thùng rác. Gồm bản thử probe và r1, bản sao hồi quy 6B và Bước 0, dữ liệu dựng trung gian, lượt Chrome bị gián đoạn, hai ảnh mẫu và các tệp lỗi rỗng. Danh sách đường dẫn, dung lượng và SHA-256 nằm trong `artifacts/6c/cleanup.json`.

Giữ nguồn, bản khóa, thư viện, cảnh r2, trang duyệt, ảnh, video và nhật ký kiểm tra. Đối chiếu `before-close.log` và `after-close.log` trong `artifacts/6c/`. Blender mở đủ bốn cảnh, không thiếu phụ thuộc, các marker và mã băm khớp. Chrome mở lại trang ngoại tuyến, tải và vẽ một khung cho cả 34 tổ hợp clip và mức lưới, không ghi nhận lỗi JavaScript.
