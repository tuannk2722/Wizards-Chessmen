# Wizard’s Chessmen

Game cờ vua 3D cho hai người trên cùng máy. Bản chuẩn F (f-r4) có Hậu ăn Mã, Hậu ăn Tốt, Tốt ăn Hậu cùng ngai, Tốt ăn Tốt, bắt qua đường và tiếng trượt cho cả sáu loại quân.

**Bắt đầu ở [đặc tả và trạng thái](docs/SPEC.md).** Agent đọc [AGENTS.md](AGENTS.md) trước khi làm. Chủ dự án có thể xem [cách so phương pháp và nghiệm thu 6A–6E](docs/STAGE-6.md) mà không cần chỉnh rig.

**F · Đã chốt [f-r4](assets/scale-f-runtime.json)** · [Mở ván trong Chrome](artifacts/m31/f-r4/index.html) · [Kiểm máy quay, mảnh vỡ, hiệu năng và cách dựng](docs/validation/scale-runtime.md) · [Đối chiếu f-r2](docs/validation/scale-f.md). Dùng `npm.cmd --prefix web-preview run game -- <tên-lượt-mới>` để dựng ván với tỷ lệ E và Vua r11. Dùng `game:check` để kiểm các khóa cũ, f-r2, f-r4 và bằng chứng đã chốt. Chạy `node web-preview/tests/scale-f.mjs` để đo lại sáu quân trên f-r4. Dùng tên mới cho mọi lệnh ghi dữ liệu. Dùng `game:check -- <tên-lượt-mới>` để so chín tệp vừa dựng với f-r4. Các lệnh dựng lại ván cũ ứng với mã tại mốc tương ứng. Dùng `048eab1` cho f-r2 và `871046b` cho M3.3C–D r1.

**Vua ngồi cầm kiếm · Đã chốt [r11](assets/characters/king/lap.json).** [So r9 và r11](artifacts/king-lap/r11/master/compare.png) · [Mở 3D Master](artifacts/king-lap/r11/master/index.html) · [Mở 3D M2](artifacts/king-lap/r11/m2/index.html) · [Số đo và cách dựng](docs/validation/king-lap.md)

**Tỷ lệ E · Đã chốt [sáu quân](assets/scale.json).** [Mở phòng chuẩn E](artifacts/scale-review/e-approved/index.html) · [Bảng tỷ lệ](artifacts/scale-review/e-approved/balance/scale.png) · [Ngồi](artifacts/scale-review/e-approved/balance/rest-front.jpg) · [Đứng](artifacts/scale-review/e-approved/balance/stand-front.jpg) · [Biên bản](docs/validation/scale-balance.md) · [Cách thử](#scale-balance)

**Tỷ lệ D · Đã chốt [Xe d4](assets/characters/rook/scale.json).** [Phòng 3D](artifacts/scale-review/d4/index.html) · [Vai trái d3 và d4](artifacts/scale-review/d4/chrome-rook/d3-shoulder.jpg) · [Phía sau](artifacts/scale-review/d4/chrome-rook/d3-rear.jpg) · [Nhìn từ dưới](artifacts/scale-review/d4/chrome-rook/d3-bottom.jpg) · [Cổ tay phải](artifacts/scale-review/d4/chrome-rook/sword.jpg) · [Quai và tay trái](artifacts/scale-review/d4/chrome-rook/shield.jpg) · [Sáu quân](artifacts/scale-review/d4/approved/lineup.png) · [Kết quả](docs/validation/scale-rook.md) · [Cách dựng](#scale-rook)

**Tỷ lệ C · Đã chốt [Tượng c4](assets/characters/bishop/scale.json).** [So trước và sau trong Chrome](artifacts/scale-review/c4/index.html) · [So sáu quân, năm góc](artifacts/scale-review/c4/metrics/lineup.png) · [Tay và đạo cụ](artifacts/scale-review/c4/chrome-bishop/hands.jpg) · [Độ rủ trước và sau](artifacts/scale-review/c4/drape.png) · [Hai bên và sau](artifacts/scale-review/c4/drape-sides.png) · [Mép áo](artifacts/scale-review/c4/seam.png) · [Kết quả](docs/validation/scale-bishop.md) · [Cách dựng](#scale-bishop)

**Tỷ lệ A–B · Đã chốt [Mã b7](assets/characters/knight/scale.json).** [Mở phòng 3D](artifacts/scale-review/b7/index.html) · [So sáu quân](artifacts/scale-review/b7/metrics/lineup.png) · [Xem K01 ⇄ K03](artifacts/scale-review/b7/motion.mp4) · [Kiểm khóa và tạo lượt mới](#scale-review) · [Biên bản](docs/validation/scale-review.md)

**M3.3C–D · Đã chốt [r1](assets/m33cd.json).** [Mở ván](artifacts/m31/m33cd-r1/index.html) · [Cách thử hai chiều](#m33cd) · [Biên bản](docs/validation/m33cd.md)

**M3.3B · Đã chốt [r2](assets/m33b.json).** Mở [ván mới](artifacts/m31/m33b-r2/index.html) trong Chrome, tắt **Đi tức thì**. Chơi `1.e4 d5 2.exd5`. [Nghe và so âm thanh](artifacts/m33b/r1/qa5/listen/index.html) · [Video](artifacts/m33b/r1/qa5/exd5.mp4) · [Kiểm lại](#m33b) · [Biên bản](docs/validation/m33b.md)

**M3.3A · Đã chốt [Tốt r2](assets/m33a.json).** Mở `artifacts/m33a/r2/final/index.html` trong Chrome. [Thử đòn và dựng lại](#m33a) · [Biên bản duyệt và giới hạn](docs/validation/m33a.md#chot)

**M3.2 · Đã chốt [r6](assets/m32.json).** Mở `artifacts/m31/m32-r6/index.html` trong Chrome. Tắt **Đi tức thì** để xem hướng đón, góc chiến đấu, vỡ và xoay chiếu. Trang `m32.html` vẫn dùng thế b8 ăn e5, Tốt d4 ăn lại. [Cách thử và dựng](#m32) · [Kết quả](docs/validation/m32-r6.md)

**Đối chiếu M3.1 r6b, ô 70 mm.** Mở `artifacts/m31/r6b/index.html` bằng Chrome, tắt **Đi tức thì** để xem chuyển động. Cùng thư mục có `board70.glb` và video `chess70.mp4` ở 1× và 0,25×. [Điều khiển và kiểm khóa](#m31) · [Kết quả và giới hạn](docs/validation/m31-70.md)

**Đối chiếu M3.1 r5.** Giữ `artifacts/m31/r5/index.html` cùng các tệp của [bản 60 mm](docs/validation/m31.md#r5).

**M2 đã chốt · Hậu ăn Mã từ b8 đến e5.** Mở `artifacts/m2/r3/demo/index.html` trong Chrome, bấm **Phát**. Kéo chuột để xoay, cuộn để thu phóng. Cùng thư mục có `normal.mp4`, `slow.mp4` và `contact.jpg`. [Kết quả và giới hạn](docs/validation/m2.md) · [Kiểm khóa và dựng lại](#m2)

## Tìm đúng tài liệu

| Câu hỏi | Tài liệu |
|---|---|
| Làm gì, cho ai, đến mốc nào? | [SPEC](docs/SPEC.md) · [Yêu cầu theo mã](docs/REQUIREMENTS.md) |
| Quyết định nào đã chốt? | [Sổ quyết định](docs/decisions/README.md) · [Phương pháp mới](docs/decisions/032-animation-workflow.md) |
| Dùng nguồn nào, rig và khóa nào? | [Hợp đồng tài sản và hồ sơ từng mốc](docs/ASSETS.md) |
| Làm sao tạo dáng, chuyển động và xử lý tiếp xúc? | [Sản xuất animation](docs/ANIMATION.md) · [Kế hoạch 6](docs/STAGE-6.md) |
| Ghép clip với nước cờ, va chạm và hiệu ứng thế nào? | [Thiết kế game và trình diễn](docs/GAME.md) |
| Kiểm tra và bàn giao gì? | [Quy trình QA](docs/QA.md) · [Biên bản](docs/validation) · [Mẫu bàn giao](.github/pull_request_template.md) |

<a id="scale-balance"></a>
## E · Cân đối sáu quân

Mở [phòng chuẩn E](artifacts/scale-review/e-approved/index.html) bằng Chrome. Mặc định và **Đặt lại** cùng dùng [khóa E](assets/scale.json) theo [ADR-054](docs/decisions/054-scale.md). Tốt 100%, Mã b7 102%, Tượng c4 100%, Xe d4 100%, Hậu 94%, Vua 95%. **So trước / sau** giữ toàn bộ hình thể và tỷ lệ r1 ở phía đối chứng. Kéo thanh để thử trong phiên. Chọn **Đặt lại** để trở về chuẩn E và giữ nguyên góc nhìn cùng khung đang xem.

Chọn **So từng cặp**, giữ Hậu và Vua, bấm **Đứng** để đến F92 hoặc **Ngồi** để về F0. Chọn một quân hoặc cả hai rồi bấm **Phát** để xem trọn lượt 196 khung từ F0, thuận hoặc ngược, 1× hoặc ¼×. Thử F55 và F132 ở góc bên, bỏ **Hiện ngai** để xem thân. Bật lại ngai, chọn **Bàn cờ đầu ván**, đổi phe và lần lượt xem 63°, 48°, 30° và 89,99°. Vòng xoay và bảng số đo dùng tư thế nghỉ. Tầm trước F92 tính từ tâm ô khi ngồi.

Dựng từ gốc kho với đầu vào của [D](#scale-rook), thư viện M2 và hai cảnh runtime. Chọn tên thư mục mới cho mỗi lượt kiểm. Lệnh `--verify` đối chiếu b7, c4, d4 và e-approved. Giữ các thư mục này cùng ván r1. Lệnh `--from-approved` kế thừa bộ E. `metrics/result.json` ghi mẫu ở 100%, `balance/result.json` ghi số đo sau khi áp dụng chuẩn E.

```powershell
$take = 'balance-next'
node web-preview/scripts/scale-review.mjs --verify
npm.cmd --prefix web-preview run king:m2
npm.cmd --prefix web-preview run queen:m2
node web-preview/scripts/scale-review.mjs $take --from-approved
blender --background --factory-startup --disable-autoexec --python-exit-code 1 -t 8 -P blender/tools/check_scale_balance.py -- $take
node web-preview/tests/scale-metrics.mjs $take --balance
node web-preview/tests/scale-balance.mjs $take
web-preview/node_modules/.bin/tsc.cmd --noEmit --allowImportingTsExtensions --strict --skipLibCheck --moduleResolution bundler --module esnext --target es2023 web-preview/study/scale-review.ts
npm.cmd --prefix web-preview run game:check
npm.cmd --prefix web-preview run game:test
```

<a id="scale-rook"></a>
## D · Xe trong phòng tỷ lệ

Mở [phòng d4](artifacts/scale-review/d4/index.html) bằng Chrome. Trang mở ở **Xe · Tư thế nghỉ**, r1 bên trái, d4 bên phải. Giữ tỷ lệ 100%. Ẩn **Khiên**, chọn **Vai trái · ngang**, **Vai trái · sau** hoặc **Vai trái · dưới**. Ẩn thêm **Kiếm**, chọn **Tay trái · nhìn ngang** hoặc **Tay trái · nếp khuỷu**. Tắt và bật **Tay áo trái** để xem cùng góc. Bấm **Hiện đủ** để soi **Khuỷu trái · sau khiên** và **Cạnh kiếm · chính diện**. Chọn **Cổ tay phải** rồi ẩn **Khiên**. Bấm **Hiện đủ**, ẩn **Kiếm** và chọn **Tay trái · nắm khiên**. **Mặt cắt · tay trái và đai** cắt qua thân để thấy mặt trong khiên. Đổi góc để bỏ mặt cắt. Kéo để xoay, cuộn để phóng. Chọn **Sáu quân một hàng** hoặc **Bàn cờ đầu ván** để xem trong nhóm.

Dùng Node 24, phụ thuộc của `web-preview`, Chrome, Blender 5.3 và nguồn M3B để kiểm. Giữ ba thư mục `b7`, `c4`, `d4` trong `artifacts/scale-review/` cùng ảnh, số đo và hồ sơ xuất trên máy. Đối chứng dùng `artifacts/m31/m33cd-r1/models.js`. Lệnh `--verify` kiểm đến E. `--from-rook` tạo phòng mới với đúng cảnh, GLB, hồ sơ xuất và ba texture của Mã, dùng chung cho cả hai phe. Giữ ba thanh ở 100%. Mỗi lượt dùng tên mới và chạy mỗi bài kiểm một lần.

```powershell
$take = 'rook-next'
$flags = @('--background', '--factory-startup', '--disable-autoexec', '--python-exit-code', '1', '-t', '8')
node web-preview/scripts/scale-review.mjs --verify
node web-preview/scripts/scale-review.mjs $take --from-rook
blender @flags -P blender/tools/check_scale_rook.py -- $take
blender @flags -P blender/tools/check_scale_bishop.py -- $take
blender @flags -P blender/tools/check_scale_knight.py -- $take check
node web-preview/tests/scale-rook.mjs $take
node web-preview/tests/scale-metrics.mjs $take
node web-preview/tests/scale-bishop.mjs $take
node web-preview/tests/scale-review.mjs $take
npm.cmd --prefix web-preview run game:check
```

Nếu cần nghiên cứu lại cách dựng Xe, dùng tên khác với `node web-preview/scripts/scale-review.mjs $take --from-bishop`, chạy `blender @flags -P blender/tools/scale_rook.py -- $take` từ `assets/masters/m3b/centered/rook.blend` rồi ghép qua `node web-preview/scripts/scale-review.mjs $take --rook`. Bản xuất lại có thể khác d4. Giữ nguyên [khóa đã duyệt](docs/decisions/053-scale-rook.md).

<a id="scale-bishop"></a>
## C · Tượng trong phòng tỷ lệ

Mở [phòng c4](artifacts/scale-review/c4/index.html) bằng Chrome. Chọn **Tượng · Tư thế nghỉ** rồi chọn góc cận dưới khung hình. Ở bản sau, ẩn **Sách** và **Trượng** để xem **Mép áo trước**. Bấm **Hiện đủ** trước khi xem **Mặt cắt · ngón cái sau sách**. Riêng góc này cắt qua thân để lộ mặt sau. Đổi góc để trở về hình đầy đủ. Kéo xoay, cuộn phóng to. Giữ thanh Tượng và Mã ở 100% khi đối chiếu.

Các lệnh sau kiểm riêng A–C. `--from-bishop` kế thừa b7 và c4. Lượt so đủ các quân đã duyệt dùng [quy trình kế thừa qua D](#scale-rook).

```powershell
$take = 'bishop-check'
$flags = @('--background', '--factory-startup', '--disable-autoexec', '--python-exit-code', '1', '-t', '6')
node web-preview/scripts/scale-review.mjs --verify
node web-preview/scripts/scale-review.mjs $take --from-bishop
blender @flags -P blender/tools/check_scale_bishop.py -- $take
blender @flags -P blender/tools/check_scale_knight.py -- $take check
node web-preview/tests/scale-metrics.mjs $take
node web-preview/tests/scale-bishop.mjs $take
node web-preview/tests/scale-review.mjs $take
npm.cmd --prefix web-preview run game:check
```

Nếu cần nghiên cứu lại cách dựng Tượng, tạo thư mục khác bằng `node web-preview/scripts/scale-review.mjs $take --from-knight`, chạy `blender @flags -P blender/tools/scale_bishop.py -- $take` từ nguồn `centered/bishop.blend`, sau đó `node web-preview/scripts/scale-review.mjs $take --bishop`. Không dùng bản xuất lại thay khóa c4.

<a id="scale-review"></a>
## Phòng duyệt tỷ lệ A–B

Mã b7 giữ mức tăng 10%. Để thanh Mã ở **100%**. [Hai vai trước và sau khi sửa](artifacts/scale-review/b7/shoulders.jpg) · [Cận hai nách khi ẩn đạo cụ](artifacts/scale-review/b7/armpits.jpg) · [Hướng khiên](artifacts/scale-review/b7/shield.jpg) · [Cận tay cầm giáo](artifacts/scale-review/b7/wrist.jpg).

Mở [index.html](artifacts/scale-review/b7/index.html) bằng Chrome từ thư mục b7, giữ các tệp cạnh trang. Chọn **So trước / sau**, **Sáu quân một hàng** rồi **Chính diện 63°** và **Đơn sắc**. Thử **So từng cặp** với Vua, Hậu và Tốt. Kéo để xoay, cuộn để phóng, dùng chuột phải để dịch. Phía trước giữ bộ M3.3C–D r1. Thanh tỷ lệ chỉ đổi bản sau trong phiên xem. **Đặt lại** trả các thanh về 100%.

Trong **Mã · K01 ⇄ K03**, chọn góc bên, bật vòng xoay, thử cận yên, chân và tay cầm giáo. Dùng **Phát**, chọn tốc độ âm để chạy ngược hoặc kéo thanh thời gian. **Nghỉ** đưa Mã về K01. Có thể ẩn từng lớp. Bảng số đo luôn tính toàn quân ở tư thế nghỉ.

Từ gốc kho, dùng Node 24 và phụ thuộc của `web-preview`. Kiểm phòng đã chốt bằng `node web-preview/scripts/scale-review.mjs --verify`. Giữ nguyên `artifacts/scale-review/b7/` và `artifacts/m31/m33cd-r1/models.js` ngoài Git. Các lệnh sau chỉ tái kiểm A–B. Khi kế thừa chuẩn hiện hành, dùng [quy trình E](#scale-balance). Các lệnh kiểm tiếp theo cần Chrome và Blender 5.3 trên PATH.

```powershell
$take = 'knight-check'
$flags = @('--background', '--factory-startup', '--disable-autoexec', '--python-exit-code', '1', '-t', '4')
node web-preview/scripts/scale-review.mjs $take --from-knight
blender @flags -P blender/tools/check_scale_knight.py -- $take check
node web-preview/tests/scale-metrics.mjs $take
node web-preview/tests/scale-review.mjs $take
blender @flags -P blender/tools/check_scale_knight.py -- $take transition
blender @flags -P blender/tools/check_scale_knight.py -- $take folds
blender @flags -P blender/tools/check_scale_knight.py -- $take views
npm.cmd --prefix web-preview run game:check
```

Để nghiên cứu lại cách tạo dáng từ M3B và r6/48, dùng tên khác và chạy `blender @flags -P blender/tools/scale_knight.py -- $take ready` rồi `node web-preview/scripts/scale-review.mjs $take`. Khi xuất lại, Blender có thể tính khác vài thành phần tiếp tuyến. Giữ khóa theo tệp đã duyệt. Ảnh ghép và MP4 là bằng chứng riêng của b7.

<a id="m33cd"></a>
## M3.3C–D · Hậu và Tốt trong ván

Mở [bản thử ngoại tuyến](artifacts/m31/m33cd-r1/index.html) bằng Chrome. Tắt **Đi tức thì**. Chơi `e2e4 d7d5 e4d5 d8d5 c2c4 a7a6 c4d5`. Ở nước thứ tư, Hậu Crimson dùng ngai quật Tốt. Ở nước thứ bảy, Tốt Ivory nghiền Hậu cùng ngai. Trong **Trình diễn**, chọn tốc độ, âm lượng và máy quay. Có thể tạm dừng rồi kéo để xoay. [Cấu trúc dùng chung](docs/decisions/050-combat-pairs.md) · [Bằng chứng và giới hạn](docs/validation/m33cd.md)

Cần nguồn M3.3B, Blender và gói phụ thuộc hiện có. Mỗi lệnh tạo đầu ra dùng tên mới. Trình dựng ván lấy GLB tại `artifacts/m33c/queen-r1/queen.glb` và kiểm [SHA-256](assets/animations/m33c-queen.json). Khi khôi phục máy thiếu thư mục này, chạy `node web-preview/scripts/m33c-queen.mjs queen-r1` một lần. Khi kiểm lại trên máy đã có, dùng tên khác như dưới đây. Kiểm khóa không đối số giữ nguyên các bản đã duyệt. Chạy Chrome lần lượt.

~~~powershell
$take = 'm33cd-next'
npm.cmd --prefix web-preview run game:check
npm.cmd --prefix web-preview run pawn:check
npm.cmd --prefix web-preview run m2:check
node web-preview/scripts/m33c-queen.mjs queen-next
blender -b -t 3 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/m33c_contact.py -- contact-next --views
npm.cmd --prefix web-preview run game:test
npm.cmd --prefix web-preview run game:pawn:test
npm.cmd --prefix web-preview run game:pairs:test
npm.cmd --prefix web-preview run game -- $take
if ($LASTEXITCODE) { throw 'Dựng ván' }
npm.cmd --prefix web-preview run game:check -- $take
if ($LASTEXITCODE) { throw 'Bản dựng khác khóa M3.3C–D r1' }
node web-preview/tests/m32-physics.mjs $take
npm.cmd --prefix web-preview run game:pairs -- $take qa-next full
npm.cmd --prefix web-preview run game:smoke -- $take smoke
npm.cmd --prefix web-preview run game:pawn -- $take qa-cd-next
npm.cmd --prefix web-preview run game:combat -- $take qa
~~~

`game:pairs` ghi vào `artifacts/m33c/<qa>/`. Dùng `live`, `controls`, `cycles` hoặc `video` thay `full` để tách phép đo, mỗi lần chọn tên QA mới. `game:pawn` ghi vào thư mục thử M3.3B, cũng cần tên mới.

<a id="m33b"></a>
## M3.3B · Tốt ăn Tốt và âm thanh

Mở `artifacts/m31/m33b-r2/index.html`. Giữ các tệp cùng thư mục. Bật âm và máy quay điện ảnh trong **Trình diễn**. Thử `e2e4 d7d5 e4d5`. Để xem bắt qua đường, chơi lại rồi đi `e2e4 a7a6 e4e5 d7d5 e5d6`. Tốt bật ngang sang d5, nghiền tại d5 rồi trượt tới d6. Crimson có thể thử `a2a3 e7e5 a3a4 e5e4 d2d4 e4d3`.

Sử dụng nguồn M3.2, hai GLB trong [khóa Tốt](assets/m33a.json), ba WAV ở `artifacts/m33b/r1/source/` và FFmpeg trong PATH. Sau [thiết lập](#setup), chạy tại gốc với tên lượt mới. Ảnh và âm thử ở `artifacts/m33b/r1/<qa>/`. Dùng mã tại `24f1418` khi cần dựng lại đúng từng byte trang M3.3A và ván M3.2 đã duyệt. Để dựng lại và so byte M3.3B theo khối lệnh dưới đây dùng mã ở `3704e66`. Các lệnh kiểm khóa không đối số vẫn kiểm được bản cũ.

~~~powershell
$take = 'm33b-next'
$qa = 'qa-next'
npm.cmd --prefix web-preview run pawn:check
npm.cmd --prefix web-preview run game:check
npm.cmd --prefix web-preview run m2:check
npm.cmd --prefix web-preview run game:test
npm.cmd --prefix web-preview run game:pawn:test
npm.cmd --prefix web-preview run game -- $take
if ($LASTEXITCODE) { throw 'Dựng ván' }
npm.cmd --prefix web-preview run game:check -- $take
if ($LASTEXITCODE) { throw 'Bản dựng khác khóa M3.3B r2' }
npm.cmd --prefix web-preview run game:pawn -- $take $qa
if ($LASTEXITCODE) { throw 'Kiểm Tốt trong ván' }
node web-preview/tests/m33b-listen.mjs $take $qa
node web-preview/tests/m32-physics.mjs $take
npm.cmd --prefix web-preview run game:smoke -- $take smoke
npm.cmd --prefix web-preview run game:combat -- $take qa
npm.cmd --prefix web-preview run game:combat -- $take opening opening
~~~

<a id="m33a"></a>
## M3.3A · Tốt và The Stone Squasher

Trong **Đòn đánh**, bấm **Phát**, đổi tốc độ hoặc kéo thanh thời gian. **Điểm chạm** đưa về F44. Đế tiếp tục nghiền đến F49 rồi tì hẳn trên bàn. Đổi phe và đổi mục tiêu giữa Tốt, khối 40 mm và 90 mm. Trong **Vật liệu**, dùng **So với M3.2** để giữ nguyên góc khi so lưới cũ và mới. Trong **Mặt gãy**, kéo về 0 để ghép đủ 12 mảnh. **Toàn bàn** cho xem thế khai cuộc tĩnh. Kéo chuột để xoay, cuộn để thu phóng.

Trong `artifacts/m33a/r2/final/`, giữ HTML, CSS, hai JS và giấy phép cùng nhau. Xem `qa/PAWN_ATK_01.mp4` ở 1× rồi 0,25×. Cảnh dựng và đòn rời ở `blender/PAWN_ATK_01.blend` và `blender/PAWN_ATK_01.glb`. Xem [biên bản](docs/validation/m33a.md) để phân biệt số khung Blender và Chrome. Chưa ghép vào ván.

Kiểm bản đã duyệt bằng `npm.cmd --prefix web-preview run pawn:check`. Lệnh chỉ đọc kiểm hai nguồn, gói r2, cảnh Blender và chứng cứ ngoài Git. [ADR-048](docs/decisions/048-pawn.md) chốt 6.000 tam giác cho một Tốt, hai phe dùng chung lưới và nhịp đánh. Các lệnh tạo tệp từ chối tên `r2`.

Dựng từ gốc sau [thiết lập](#setup). Cần nguồn M3B centered, Tốt trước hàn, thư mục quân và bàn đã khóa M3.1, Python ngoài Blender có NumPy, SciPy, Pillow, các gói theo lockfile và Chrome. Dùng FFmpeg cho `--video`. Chọn tên `$take` mới và giữ `$run = 'final'` để so 16 tệp và nội dung manifest với khóa. Tên lượt và trạng thái `review` được kiểm riêng. Hai BLEND và ảnh QA của lượt dựng lại không cần trùng từng byte.

~~~powershell
$take = 'pawn-next'
$run = 'final'
npm.cmd --prefix web-preview run game:check
if ($LASTEXITCODE) { throw 'Khóa ván' }
blender -b -t 3 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/m33a.py -- $take model
if ($LASTEXITCODE) { throw 'Tốt' }
blender -b -t 3 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/m33a.py -- $take fracture
if ($LASTEXITCODE) { throw 'Mảnh' }
web-preview/node_modules/.bin/tsc.cmd -p web-preview/pawn
if ($LASTEXITCODE) { throw 'TypeScript' }
node --test web-preview/tests/pawn.test.mjs
if ($LASTEXITCODE) { throw 'Đường đi' }
node web-preview/scripts/m33a.mjs $take $run
if ($LASTEXITCODE) { throw 'Đóng gói' }
blender -b -t 3 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/m33a.py -- $take review $run
if ($LASTEXITCODE) { throw 'Tiếp xúc và xuất đòn' }
npm.cmd --prefix web-preview run pawn:check -- $take
if ($LASTEXITCODE) { throw 'Bản dựng khác khóa Tốt r2' }
node web-preview/tests/m33a.mjs $take $run qa --video
if ($LASTEXITCODE) { throw 'Kiểm Tốt trong Chrome' }
~~~

<a id="m32"></a>
## M3.2 · Hậu ăn Mã trong ván

Thử từ khai cuộc bằng `e2e4 b8c6 d1h5 d7d6`. Đi tiếp `h5c5` để đánh sát thẳng hoặc `h5d5` để đánh sát chéo. Crimson đi `a7a6`, Ivory dùng Hậu ăn Mã c6 và chiếu. Xem Hậu đứng tại ô cũ, đánh, vào c6 rồi xoay về Vua e8. Vua nhìn lại Hậu. Crimson đáp `b7c6`. Hai video đối chiếu nằm ở `near/straight.mp4` và `near/diagonal.mp4`, dùng thế ít quân ở e5.

Nút **Trình diễn** ở góc phải phía trên bàn chỉnh máy quay điện ảnh, âm lượng, tắt âm và tốc độ 0,5×, 1× hoặc 2×. Kéo hoặc cuộn khi đang diễn để điều khiển máy. **Góc chơi** trả về các góc cá nhân. Khi chuyển tab, bấm **Tiếp tục** để diễn tiếp. **Bỏ qua** kết thúc nước đã ghi. **Chơi lại** đặt về thế ban đầu của trang đang mở.

Từ khai cuộc có thể thử `e2e4 g8f6 d1f3 b8c6 f3f6 g7f6`. Nước thứ năm của chuỗi là Hậu Ivory ăn Mã Crimson. Giữ các tệp ngoại tuyến của [M3.1](#m31) cùng `combat.js` và `m32.html` của cùng lượt. Xem `video/b8e5.mp4` và `video/contact.jpg` để đối chiếu.

`npm.cmd --prefix web-preview run game:check` kiểm [khóa r6](assets/m32.json), nguồn ghép và hai bản M3.1. Khi chuyển máy, giữ `artifacts/m31/m32-r6/`, `artifacts/m32/` gồm cả ảnh đối chiếu r5, các thư mục nguồn và chứng cứ M3.1, M2. Git chỉ lưu mã, dữ liệu nhỏ và mã băm. Dựng và kiểm Chrome ở lượt mới để giữ nguyên bản đã duyệt.

Dựng từ gốc sau [thiết lập](#setup), dùng các nguồn [M3.1](#m31), [M2 r3](#m2) và hai WAV gốc trong Downloads. Chọn tên mới. Lệnh `game` ghi vào `artifacts/m31/<lượt>/` để dùng chung bộ kiểm ván. Đo Blender ở `artifacts/m32/` với tên bắt đầu bằng `contact` cho đòn xa hoặc `near` cho đòn sát ô.

~~~powershell
$take = 'm32-play01'
npm.cmd --prefix web-preview run game:check
if ($LASTEXITCODE) { throw 'Khóa M3.1 hoặc M3.2' }
npm.cmd --prefix web-preview run m2:check
if ($LASTEXITCODE) { throw 'Khóa M2' }
blender -b -t 3 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/m32_contact.py -- contact-play01
if ($LASTEXITCODE) { throw 'Tiếp xúc' }
blender -b -t 3 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/m32_contact.py -- near-play01 straight
if ($LASTEXITCODE) { throw 'Sát thẳng' }
blender -b -t 3 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/m32_contact.py -- near-play02 diagonal
if ($LASTEXITCODE) { throw 'Sát chéo' }
blender -b -t 2 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/m32_yaw.py -- pass-next --views
if ($LASTEXITCODE) { throw 'Hướng đón' }
blender -b -t 2 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/m32_framing.py
if ($LASTEXITCODE) { throw 'Tầm nhìn' }
npm.cmd --prefix web-preview run game:test
if ($LASTEXITCODE) { throw 'Luật và trình diễn' }
npm.cmd --prefix web-preview run game -- $take
if ($LASTEXITCODE) { throw 'Bản dựng' }
npm.cmd --prefix web-preview run game:check -- $take
if ($LASTEXITCODE) { throw 'Bản dựng khác khóa M3.2 r6' }
node web-preview/tests/m32-physics.mjs $take
if ($LASTEXITCODE) { throw 'Vật lý' }
npm.cmd --prefix web-preview run game:combat -- $take qa
if ($LASTEXITCODE) { throw 'Chiến đấu' }
node web-preview/tests/m32-turn.mjs $take turn
if ($LASTEXITCODE) { throw 'Xoay chiếu' }
node web-preview/tests/m32-near.mjs $take near
if ($LASTEXITCODE) { throw 'Đòn tại chỗ' }
npm.cmd --prefix web-preview run game:combat -- $take opening opening
if ($LASTEXITCODE) { throw 'Chiếu từ khai cuộc' }
npm.cmd --prefix web-preview run game:combat -- $take timing timing
if ($LASTEXITCODE) { throw 'Ba tốc độ' }
npm.cmd --prefix web-preview run game:combat -- $take video video
if ($LASTEXITCODE) { throw 'Khung va và video' }
npm.cmd --prefix web-preview run game:smoke -- $take smoke
~~~

<a id="m31"></a>
## M3.1 · Ván cờ trên bàn đá

Trong bản 70 mm, quân nhìn về phe đối diện. Quân đang chiếu và quân ở hàng cuối nhìn thẳng Vua đối phương. Các quân sát góc đường chéo nhường rồi trở về. Mã thử trượt hai ô rồi một ô, sau đó thử thứ tự ngược lại. Khi cả hai lối đều bị chắn, Mã nhảy. Xem [quy tắc và ngoại lệ](docs/decisions/044-board-motion.md).

Ivory đi trước. Bấm quân để xem biểu tượng, rồi bấm đích có vòng tròn hoặc góc màu cam. Bấm lại hoặc Esc để hủy. Nhập thành bằng cách chọn Vua và ô đến của Vua. Khi Tốt đến hàng cuối, chọn Hậu, Xe, Tượng hoặc Mã. Dấu **+** cạnh quân đã bắt cho biết số điểm hơn quân. Cuộn trong lịch sử để xem các nước trước.

Sau mỗi nước, bàn tự hướng về người tiếp theo và khôi phục góc xoay, độ nghiêng và độ phóng của người đó. Kéo để xoay trong phạm vi ±45° về hai bên, cuộn để thu phóng. Bấm **Góc chơi** để chuyển từ chính diện qua cận, cận thấp, từ trên và trở lại chính diện. Hai góc cận dùng phối cảnh để nhìn rõ quân nhà. Nếu quân cao che đích, bấm vào tâm ô hoặc chuyển sang góc từ trên. Mỗi lần bấm sẽ lấy lại khung toàn bàn. **Đi tức thì** tắt đoạn di chuyển. **Chơi lại** cần xác nhận giữa ván và đặt lại góc của hai người. Làm mới trang sẽ mất ván.

Kiểm [khóa M3.1 r6b](assets/m31-70.json) và [khóa đối chiếu r5](assets/m31.json) bằng `npm.cmd --prefix web-preview run game:check`. Lệnh chỉ đọc này kiểm 11 đầu vào chung, hai gói M3.1, chứng cứ gốc và phép đo hình thể cùng [bản M3.2](#m32). Để chơi ngoại tuyến, giữ sáu tệp `index.html`, `game.css`, `game.js`, `models.js`, `manifest.json`, `chess.js-LICENSE.txt` trong cùng thư mục. Bàn đã được nhúng vào `models.js`.

Git không lưu tệp lớn. Khi chuyển máy, giữ các thư mục `board`, `pieces`, `r5`, `r6b`, `measure70` ở `artifacts/m31/` cùng nguồn và chứng cứ của [r5](docs/validation/m31.md) và [r6b](docs/validation/m31-70.md).

Sau [thiết lập](#setup), dùng Node 24, npm 11, Chrome và gói phụ thuộc trong `web-preview` theo lockfile. Chạy `npm.cmd --prefix web-preview ci` khi cần khôi phục gói. **Để dựng lại đúng r6b bằng khối lệnh bên dưới**, dùng mã ở commit `88ea006` trong bản làm việc riêng với nguồn ngoài Git. Ở commit đó, `game:check -- <lượt>` so 7 tệp với r6b, gồm cả bàn GLB rời. Mã hiện hành dựng [ván F](docs/validation/scale-runtime.md). Khi cần dựng lại r5, dùng mã ở commit `4216138`.

~~~powershell
$take = 'play01'
npm.cmd --prefix web-preview run game:check
if ($LASTEXITCODE) { throw 'Khóa M3.1' }
npm.cmd --prefix web-preview run game:test
if ($LASTEXITCODE) { throw 'Luật' }
npm.cmd --prefix web-preview run game -- $take
if ($LASTEXITCODE) { throw 'Bản dựng' }
npm.cmd --prefix web-preview run game:check -- $take
if ($LASTEXITCODE) { throw 'Bản dựng khác khóa r6b' }
npm.cmd --prefix web-preview run game:smoke -- $take
if ($LASTEXITCODE) { throw 'Chrome' }
~~~

Mở `artifacts/m31/<lượt>/index.html`. Chạy lại bài Chrome trên cùng gói bằng cách thêm tên thư mục kết quả mới sau tên lượt. Nếu cần dựng lại tài sản, xem [nguồn và lệnh Blender](docs/validation/m31.md#assets).

## Xem nhanh trên máy có dữ liệu

**Vua · M2 đã chốt.** Mở `artifacts/royal-m2/r2/index.html` và chọn **Vua**, hoặc mở `assets/characters/king/runtime.blend` tại F0. [Kiểm khóa và tư thế](#king-m2) · [Kết quả](docs/validation/king-m2.md).

**Hậu · M2 đã duyệt.** Chạy `npm.cmd --prefix web-preview run runtime` rồi mở [trang ghép trực tiếp](http://127.0.0.1:8770/) hoặc mở trang 6D ngoại tuyến bên dưới. Chọn **Ivory** hoặc **Crimson**. [Khóa và cách dựng](#queen-m2) · [Biên bản áp dụng](docs/validation/queen-m2.md).

**6E · Hậu M2.** Mở `artifacts/6e/m2/index.html` để xem đòn thử hoặc `artifacts/6e/combat-live/index.html` để kiểm camera.

**Mã · Runtime 48k đã duyệt.** Mở `artifacts/knight-runtime/r6/48/index.html` trong Chrome. Dùng `knight.glb` cùng thư mục cho Mã M2. [Dựng và kiểm khóa](#knight-runtime).

**Mã · K01–K05 và Mane_Toss đã duyệt.** Xem [phim duyệt r12](docs/validation/knight-motion.md#r12) ở `artifacts/knight-motion/r12/review.mp4` hoặc mở `artifacts/knight-motion/r12/index.html` trong Chrome. Mã ở trái, ngựa mẫu ở phải. Chọn **Cận · Nghiêng phải** hoặc **Cận · Sau vai** để xem riêng kỵ sĩ, khoảng cách hai khuỷu và góc thân trên. Chọn clip, **Phát**, tua nửa khung hoặc chọn tốc độ âm để xem ngược. [Dựng lại](#knight-motion) · [So sánh và giới hạn](docs/validation/knight-motion.md).

**Mã · Rig ngựa và kỵ sĩ.** Mở `artifacts/knight-rig/mounted/index.html` trong Chrome. Chọn **Nghỉ**, **Tì**, **Xoay** hoặc kéo thanh khung. Bật **Hiện xương** để kiểm cả hai nhánh. [Lệnh dựng](#mounted) · [Phạm vi kiểm tra](docs/validation/knight-rig.md).

**Mã · Hình thể cho M2.** Mở `artifacts/knight/r3/index.html` bằng Chrome. Chọn **Gối và bàn đạp · Trên ngựa**, **Nếp gập gối · Nghiêng** hoặc **Vòm bàn đạp · Chéo** để xem cận. Một số góc tự ẩn các lớp che khuất. **Đặt lại** hiện đủ 12 lớp. [Dựng bản duyệt](#knight) · [Kết quả và giới hạn](docs/validation/knight-form.md).

**6D · Ghép runtime.** Mở `artifacts/6d/queen-m2/index.html` bằng Chrome. Chọn quân, hướng, số ô rồi nhấn **Phát**. [Cách dựng](#assembly6d) · [Bằng chứng gốc](docs/validation/stage-6d.md).

**6C · Thư viện chuyển động.** Mở `artifacts/6c/m2/index.html` bằng Chrome. Chọn Hậu hoặc Vua ở M2 hoặc 20k, clip và mốc. [Cách dựng](#library6c) · [Khung Blender và điều kiện nối](docs/validation/stage-6c.md).

**6B · Cảnh làm việc Hậu.** Mở `artifacts/6b/r3/index.html` bằng Chrome để xem A01 hoặc B02 trên 20k và Master. [Cách dựng và chỉnh tư thế](#work6b) · [Biên bản kiểm tra](docs/validation/stage-6b.md).

Mở `artifacts/stage5/compare/index.html` trong Chrome, chọn **Chống má · 5C** rồi **Khung 90 · Đỡ má**. So hai bên và hai kiểu tì. Để xem chuyển động ghép, xem [điều kiện và cách chạy Bước 0](#step0). Nếu thiếu tệp, kiểm tra nguồn trước. Git không mang theo toàn bộ BLEND, GLB, ảnh hay kết quả thử.

## Tra lệnh PowerShell

Chạy từ **gốc kho**. Chọn đúng mục theo công việc. Các mục bên dưới xếp theo mốc gần nhất trước, không chạy cả tài liệu từ trên xuống. Đọc điều kiện từng nhóm. Dừng khi lệnh lỗi. Nhiều lệnh thay bản dựng cục bộ. Kiểm tra đường dẫn, dấu khóa, bản đang dùng và sao lưu phần chỉnh tay trước khi chạy. Không ghi đè nguồn hay bằng chứng cần giữ.

| Mục đích | Thứ tự tra cứu |
|---|---|
| Máy mới | [Môi trường, nhập và kiểm toán](#setup) → [Mở bản có sẵn](#view) · [Khôi phục skill](.agents/README.md) |
| Dựng độc lập | [4F hai quân](#4f) hoặc [3F Hậu](#3f), dùng thư mục mới |
| Hậu từ nguồn | [Master](#master) → [3A](#3a) → [3B](#3b) → [Đồng bộ](#sync) → [3B.5](#runtime) → [3C](#3c) → [3D](#3d) → [3E](#3e) → [3F](#3f) |
| Vua | [4A](#4a) → [4B](#4b) → [4C](#4c) → [4D](#4d) → [4E](#4e) → [4F](#4f) |
| Mã cho M2 | [Hình thể](#knight) → [Rig](#mounted) → [Chuyển động r12](#knight-motion) → [Runtime và PBR](#knight-runtime) |
| Chuyển động và hiệu năng | [5A–5E](#stage5) → [Bước 0](#step0) → [6B](#work6b) → [6C](#library6c) → [6D](#assembly6d) |
| Đối chiếu lịch sử | [Nghiên cứu T/A](#bind) · [Đối chứng 20k](#baseline) |

Các lệnh dưới đây phục vụ những mốc đã có mã. Kế hoạch tương lai chưa có lệnh chạy riêng.

<a id="knight-runtime"></a>

## Mã · Đo ngân sách toàn cụm và hai phe

Mở `artifacts/knight-runtime/r6/48/index.html` bằng Chrome. Chọn **Ivory** hoặc **Crimson**, bật tắt **Normal map**, xem mặt, bờm, yên, bàn đạp, đổi clip và tốc độ. **Đặt lại** về K01 F0. Dùng góc **Toàn cảnh vượt rào** cho K03. Xem [biên bản](docs/validation/knight-runtime.md) và [ADR-039](docs/decisions/039-knight-runtime.md) trước khi dùng số đo.

Ở gốc kho, dùng [môi trường](#setup), Python có NumPy, SciPy và Pillow, Node và các gói đã khóa trong web-preview. Dùng hai tên lượt mới. Lệnh đầu dựng Master riêng từ nguồn đã ghim, không dùng tệp duyệt làm đầu vào. Phép đo cần đối chứng QA Hậu `20-seat.glb` đúng khóa và bốn quân tĩnh ở `validation/latest/queen-runtime` theo [3B.5](docs/validation/queen-runtime.md).

~~~powershell
$base = 'mounted-source'
$take = 'mounted-runtime'
function Invoke-KnightBlender {
    blender -b -t 6 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/runtime_knight.py -- $base $take @args
    if ($LASTEXITCODE) { throw "Lỗi Blender $args" }
}
blender -b -t 6 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/animate_knight.py -- $base master "$HOME/Downloads/horse.glb"
if ($LASTEXITCODE) { throw 'Lỗi dựng Master' }
$levels = @((Get-Content -Raw assets/characters/knight/runtime.json | ConvertFrom-Json).level)
Invoke-KnightBlender levels
foreach ($level in $levels) {
    Invoke-KnightBlender "uv$level"
    python blender/tools/knight_patina.py $take $level
    if ($LASTEXITCODE) { throw 'Lỗi tạo ảnh' }
    Invoke-KnightBlender $level
    node web-preview/scripts/knight-runtime.mjs $take $level
    if ($LASTEXITCODE) { throw 'Lỗi kiểm bản xuất' }
    Invoke-KnightBlender "check$level"
    Invoke-KnightBlender "views$level"
    node web-preview/tests/knight-runtime.mjs $take $level
    if ($LASTEXITCODE) { throw 'Lỗi kiểm Chrome' }
}
foreach ($level in $levels) {
    node web-preview/tests/knight-runtime.mjs $take $level budget
    if ($LASTEXITCODE) { throw 'Lỗi đo tải' }
}
~~~

Mỗi mức lưu `preview.blend` có ảnh đóng gói, `knight.glb` dùng chung hai phe, `manifest.json` ghi thời lượng và marker, `motion.json` ghi mẫu nửa khung. Trong Blender chọn vật liệu Crimson cho 12 lớp để xem phe đỏ. Trình đọc không hỗ trợ `KHR_materials_variants` sẽ thấy Ivory. Đo riêng từng mức khi máy rảnh, tra `metrics/results.json`. Dùng `soak` thay `budget` để đo 1.800 khung toàn bàn, lưu ở `soak/`. Giữ riêng `samples.npy`, các tệp trung gian và ảnh kiểm trong thư mục lượt.

Đối chiếu gói đã duyệt bằng `node web-preview/scripts/knight-runtime.mjs` ở gốc kho. Lệnh không đối số chỉ đọc. Để tái hiện đối chứng, đổi lệnh `Invoke-KnightBlender levels` thành `Invoke-KnightBlender compare` và đặt `$levels = 48,36,24`. Nếu dựng mới khác dấu, so bản xuất và ảnh trước khi duyệt, giữ nguyên hồ sơ đối chứng.

<a id="knight-motion"></a>

## Chuyển động Mã cho M2

Chủ dự án duyệt [sáu clip r12](docs/validation/knight-motion.md#r12) ngày 27/12/2026. Giữ nguyên thư mục `r12` và danh sách `approved.json` ở cấp trên. Cả hai nằm ngoài Git. Kiểm tra SHA-256 trên máy có bản chốt bằng lệnh sau.

~~~powershell
$base = (Resolve-Path -LiteralPath 'artifacts/knight-motion').Path
$manifest = Join-Path $base 'approved.json'
if ((Get-FileHash -LiteralPath $manifest).Hash -ne 'f40244424527d8f88c9fbd251642e8cacb0f452bf44b1c9f4cacf06a1f046d21') {
    throw 'Sai danh sách r12'
}
$files = (Get-Content -Raw -LiteralPath $manifest | ConvertFrom-Json).PSObject.Properties
$actual = Get-ChildItem -LiteralPath (Join-Path $base 'r12') -File -Recurse -Force
if (@($actual).Count -ne @($files).Count) { throw 'Sai số lượng tệp r12' }
foreach ($entry in $files) {
    $path = Join-Path $base $entry.Name
    if ((Get-FileHash -LiteralPath $path -ErrorAction Stop).Hash -ne $entry.Value) {
        throw $entry.Name
    }
}
"Khớp $(@($files).Count) tệp r12"
~~~

Chạy ở gốc kho với [môi trường cục bộ](#setup), nguồn M3B và đúng `horse.glb` của chủ dự án. Dùng tên lượt mới, khác `r12`. Mỗi lệnh ghi riêng dưới `artifacts/knight-motion/<lượt>/`. Trang xem nhúng cả mẫu, chỉ dùng nội bộ.

~~~powershell
$take = 'motion-review'
$horse = "$HOME/Downloads/horse.glb"
foreach ($level in 'preview','master') {
    blender -b -t 6 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/animate_knight.py -- $take $level $horse
    if ($LASTEXITCODE) { throw $level }
}
foreach ($level in 'preview','master','glb') {
    blender -b -t 6 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/check_knight_motion.py -- $take $level check
    if ($LASTEXITCODE) { throw $level }
}
blender -b -t 6 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/check_knight_motion.py -- $take preview poses
if ($LASTEXITCODE) { throw 'poses' }
node web-preview/scripts/knight-motion.mjs $take $horse
if ($LASTEXITCODE) { throw 'GLB' }
node web-preview/tests/knight-transfer.mjs $take $horse
if ($LASTEXITCODE) { throw "Transfer" }
node web-preview/tests/knight-motion.mjs $take
if ($LASTEXITCODE) { throw 'Chrome' }
node web-preview/tests/knight-motion.mjs $take --film
if ($LASTEXITCODE) { throw 'Film' }
ffmpeg -n -framerate 30 -i "artifacts/knight-motion/$take/film/%04d.jpg" -pix_fmt yuv420p -c:v libx264 -crf 17 -movflags +faststart "artifacts/knight-motion/$take/compare.mp4"
if ($LASTEXITCODE) { throw 'compare.mp4' }
node web-preview/tests/knight-motion.mjs $take --rider
if ($LASTEXITCODE) { throw 'Rider' }
ffmpeg -n -framerate 30 -i "artifacts/knight-motion/$take/rider/%04d.jpg" -pix_fmt yuv420p -c:v libx264 -crf 17 -movflags +faststart "artifacts/knight-motion/$take/review.mp4"
if ($LASTEXITCODE) { throw 'review.mp4' }
~~~

Mở `master.blend` hoặc `preview.blend`. Chọn `ARM_Knight` trong Action Editor, chọn Action và đặt khoảng phát F0 đến khung cuối theo [bảng clip](docs/validation/knight-motion.md#clips). Mặc định mở K01. Dùng bản sao để chỉnh. Lệnh kiểm nhận thêm chế độ `sequence` thay cho `poses` để xuất chuỗi PNG từ Blender. Lệnh tạo `compare.mp4` đối chiếu với `horse.glb`. Phim `review.mp4` chỉ tập trung vào bốn động tác mạnh của kỵ sĩ đã duyệt. Các thư mục `film/` và `rider/` chứa khung tạm khi dựng phim.

<a id="mounted"></a>

## Kiểm rig Mã cho M2

Dùng nguồn M3B và [môi trường cục bộ](#setup). Chạy từ gốc kho, chọn tên lượt mới như khi dựng hình thể. Các lệnh tạo một thư mục dưới `artifacts/knight-rig/`.

~~~powershell
$take = 'rig01'
foreach ($level in 'master', 'preview') {
    blender -b -t 4 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/rig_knight.py -- $take $level
    if ($LASTEXITCODE) { throw "Knight rig $level" }
    blender -b -t 4 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/check_knight_rig.py -- $take $level
    if ($LASTEXITCODE) { throw "Knight contacts $level" }
    blender -b -t 4 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/check_knight_rig.py -- $take $level --render
    if ($LASTEXITCODE) { throw "Knight views $level" }
}
node web-preview/scripts/knight-rig.mjs $take
if ($LASTEXITCODE) { throw 'Knight rig GLB' }
node web-preview/tests/knight-rig.mjs $take
if ($LASTEXITCODE) { throw 'Knight rig Chrome' }
~~~

Trong Blender mở `master.blend` để tạo dáng hoặc `preview.blend` để kiểm nhanh. Chọn `ARM_Knight` trong Pose Mode. Bốn nhóm xương gồm ngựa, kỵ sĩ, trang bị và điều khiển IK. Chọn Action `AN_Knight_SupportStudy` ở F1–91. Giữ bản gốc, sao chép Action trước khi thử dáng khác. Trang `index.html` nhúng bản `mounted.glb`.

<a id="knight"></a>

## Hình thể Mã cho M2

Dùng [môi trường cục bộ](#setup) và nguồn M3B. Chọn tên lượt mới gồm chữ thường, chữ số hoặc dấu gạch nối, bắt đầu bằng chữ. `source` dành riêng cho góc đối chiếu nguồn. Dựng và kiểm bản tĩnh dưới `artifacts/knight/<lượt>/` độc lập với danh mục Hậu và Vua.

~~~powershell
$take = 'review01'
blender -b -t 3 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/build_knight.py -- $take
if ($LASTEXITCODE) { throw 'Knight build' }
blender -b -t 3 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/knight_review.py -- $take
if ($LASTEXITCODE) { throw 'Knight review' }
node web-preview/scripts/knight.mjs $take
if ($LASTEXITCODE) { throw 'Knight GLB' }
node web-preview/tests/knight.mjs $take
if ($LASTEXITCODE) { throw 'Knight Chrome' }
~~~

Mở `knight.blend` để xem lưới đầy đủ và `index.html` để xem bản giảm lưới ngoại tuyến. Đối chiếu `audit.json`, `blender/contacts.json`, `blender/armor.json`, `blender/legs.json`, `validator.json` và `chrome/checks.json`. Khi chưa có thư mục ảnh nguồn, chạy lệnh Blender thứ hai với `-- source` để dựng ảnh đối chứng.

<a id="king-m2"></a>

## Vua M2 · Tư thế đứng và chuyển động

Dùng [gói cục bộ đã chốt](docs/validation/king-m2.md). Chạy ở gốc kho. Lệnh Blender xác minh GLB chưa phát clip với F0 của BLEND và ghi mẫu đối chiếu cho bài kiểm Chrome 6C. Dùng tên lượt mới khi dựng lại trang. Bài kiểm cần Chrome, FFmpeg và báo cáo 6C r2.

~~~powershell
npm.cmd --prefix web-preview run king:m2
if ($LASTEXITCODE) { throw 'Khóa Vua M2' }
blender -b -t 4 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/check_king_m2.py
if ($LASTEXITCODE) { throw 'Dáng đứng Vua' }
$take = 'king01'
node web-preview/scripts/library.mjs $take --runtime
if ($LASTEXITCODE) { throw 'Thư viện M2' }
node web-preview/tests/library.mjs $take
if ($LASTEXITCODE) { throw '6C Chrome' }
~~~

Kiểm [ghép 6D](#assembly6d) cho cả hai quân. Trên máy có đúng thư viện 6C gốc và gói Vua r2 đã chốt, `node web-preview/scripts/king-m2.mjs --publish r2` cài một lần và giữ bản gốc ở `king/20/`. Trên máy mới cần khôi phục các tệp ngoài Git đúng khóa. Giữ `runtime-4d.json` cho các bài cũ.

<a id="queen-m2"></a>

## Hậu M2 · Runtime và vật liệu

Dùng [bộ dữ liệu cục bộ](docs/ASSETS.md#hậu-m2--bản-hiển-thị-hiện-hành) đúng [khóa M2](assets/characters/queen/runtime.json). Lệnh `runtime` đóng gói từ thư viện trên đĩa khi khởi động. Lệnh `runtime:3b5` mở bài đối chứng 20k. Chọn tên lượt mới cho từng lần dựng. Cần Chrome, FFmpeg, [môi trường](#setup) và báo cáo 6C r2 nếu kiểm từng khung trang `--runtime`. Tạo mẫu [Vua M2](#king-m2) trước khi kiểm 6C.

~~~powershell
$take = 'queen01'
npm.cmd --prefix web-preview run queen:m2
if ($LASTEXITCODE) { throw 'Khóa Hậu M2' }
node web-preview/scripts/library.mjs $take --runtime
if ($LASTEXITCODE) { throw 'Thư viện M2' }
node web-preview/tests/library.mjs $take
if ($LASTEXITCODE) { throw '6C Chrome' }
blender -b -t 3 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/attack_6e.py -- $take
if ($LASTEXITCODE) { throw '6E Blender' }
node web-preview/scripts/attack.mjs $take
if ($LASTEXITCODE) { throw '6E Chrome' }
node web-preview/scripts/combat.mjs "combat-$take" $take
if ($LASTEXITCODE) { throw 'Camera' }
~~~

Kiểm [ghép 6D](#assembly6d) và [3F](#3f) riêng. Nếu cần khôi phục máy, chép lại gói đã duyệt cùng các BLEND nguồn và thư viện clip. `--author` ở 6C tạo dữ liệu 20k gốc. Trên máy có đúng bộ 6C gốc và gói r2, `node web-preview/scripts/queen-m2.mjs --publish r2` kiểm dấu, giữ bản 20k và thay bản Hậu mặc định một lần. Tệp nhị phân nằm ngoài Git. Không thay dấu khi dựng lại khác byte.

<a id="assembly6d"></a>

## 6D · Ghép runtime

Cần thư viện 6C trong `assets/animations/humanoid/{queen,king}`, phụ thuộc web, Chrome và FFmpeg. Chọn tên lượt mới. Lệnh đầu đối chiếu SHA-256 model và clip với manifest rồi đóng gói trang ngoại tuyến. Lệnh sau ghi kết quả vào thư mục `chrome-*` riêng. Thêm `--quick` để bỏ ảnh và đo hiệu năng.

~~~powershell
$take = 'review6d'
node web-preview/scripts/assembly.mjs $take
if ($LASTEXITCODE) { throw '6D build' }
node web-preview/tests/assembly.mjs $take
if ($LASTEXITCODE) { throw '6D Chrome' }
~~~

Mở `artifacts/6d/<tên lượt>/index.html`. Khi đi thẳng, chọn **Thêm 1 ô** trước pha hãm hoặc cho Hậu hay Vua rẽ tại tâm gần nhất còn kịp hãm. Đổi bài để đặt lại dàn cảnh. Tốc độ âm dùng để xem ngược. **Thử thiếu clip** chuyển nhanh tới đích, bỏ chọn để thử lại. Đây là lệnh thử độc lập với luật cờ.

<a id="library6c"></a>

## 6C · Thư viện chuyển động humanoid

Dùng [môi trường](#setup), nguồn Front, ngai, rig và đạo cụ Vua đã khóa. Bài kiểm Chrome gọi `ffmpeg` từ PATH. Dùng [lệnh M2](#queen-m2) để xem thư viện đã cài. Muốn so thêm Master, chọn tên lượt mới và dựng bốn bộ dưới đây. Bước đóng gói mặc định nạp thêm Hậu M2 và Vua M2 từ thư viện đã cài, ghi trang ngoại tuyến và báo cáo dưới `artifacts/6c/<lượt>/`.

~~~powershell
$take = 'library01'
foreach ($piece in 'queen','king') {
    foreach ($level in 'Master','20') {
        blender -b -t 3 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/library_6c.py -- $take $piece $level
        if ($LASTEXITCODE) { throw "6C $piece $level" }
    }
}
node web-preview/scripts/library.mjs $take
if ($LASTEXITCODE) { throw '6C GLB' }
node web-preview/tests/library.mjs $take
if ($LASTEXITCODE) { throw '6C Chrome' }
~~~

**Tạo lần đầu ở máy chưa có thư viện.** Kiểm trước hai đích `assets/characters/{queen,king}/animation.blend` và `assets/animations/humanoid/` đều chưa tồn tại. Thêm `--author` sau `$level` **chỉ trong hai lệnh Master** và sau `$take` trong lệnh đóng gói `scripts/library.mjs`. Master được lưu trực tiếp ở đích nhân vật. Trước khi áp dụng M2, mỗi quân có `model.glb` 20k, `manifest.json` và clip `.json.gz` theo nhóm dưới `humanoid`. Đây là tệp cục bộ ngoài Git. Nếu đã có đích, dùng lượt mặc định ở trên để đối chiếu, giữ bản chỉnh tay riêng.

**Duyệt.** Trong Blender đặt Preview Range theo [bảng 6C](docs/validation/stage-6c.md) trước khi phát. Mỗi đoạn có gốc riêng. Chỉ phát liền các đoạn cùng dàn cảnh được ghi rõ. Trong Chrome chọn mốc để tua, dùng tốc độ âm để kiểm chiều ngược và kéo trên hình để xoay. Chỉ ba tư thế giữ cho phép lặp. Bản xem đọc clip đã nén, không chạy lệnh ghép của game.

<a id="work6b"></a>

## 6B · Cảnh làm việc Hậu Front

Dùng Blender 5.3.0, Node 24 và các phụ thuộc [môi trường](#setup). Cần model Hậu, cấu hình 20k và ngai chuẩn trên đĩa. Dựng lại hai phương án [ADR-033](docs/decisions/033-queen-motion-selection.md) từ mã và nguồn sản xuất. Không cần kết quả 6A. Chọn tên lượt mới, ví dụ `work01`. Các bước chạy tuần tự từ gốc kho.

~~~powershell
$take = 'work01'
foreach ($op in 'base','build','edit','review','contacts') {
    blender -b -t 3 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/work_6b.py -- $take $op
    if ($LASTEXITCODE) { throw "6B $op" }
}
node web-preview/scripts/trial.mjs --6b $take
if ($LASTEXITCODE) { throw '6B GLB' }
node web-preview/tests/trial.mjs --6b $take
if ($LASTEXITCODE) { throw '6B Chrome' }
~~~

Trong `artifacts/6b/<lượt>/`, mở `index.html` kèm các tệp JS. Chọn bài, lưới, góc và mốc. Tắt **Lặp** để dừng cuối bài A. Bước về ngai khi lặp là đặt lại đầu clip. GLB đã lấy mẫu, BLEND vẫn giữ Action trên controller.

1. Mở bản sao `A1/final/Master/motion.blend` hoặc `B2/r3/Master/motion.blend`. Thay `Master` bằng `20` để kiểm lưới nhẹ. Nhấn Space xem ngay. Chọn camera trong Scene Properties, dùng Numpad 0 trở về góc camera. Bật Overlays để thấy controller.
2. Để chỉnh, trong Scripting chọn Text **6B.py** đã nhúng từ [queen_pose.py](blender/tools/queen_pose.py), kiểm nội dung rồi Run Script một lần trong phiên. Không cần bật Auto Run. Quay lại Layout, Pose Mode, mở thanh N → **6B**. Chọn Body, FK, IK, Fingers hoặc Cloth. Có thanh chỉnh ngón, góc ống tay và vị trí gấu.
3. Dừng ở tư thế cần thử. Bật nhóm IK, dùng nút chuyển của từng chi. Khi kéo đích tay, bấm **Đồng bộ vải sau khi chỉnh IK** trước khi về FK để nách, khăn và khuỷu theo góc mới. Nếu thiếu bước này và góc lệch, công cụ hủy chuyển. Đổi lại FK trước khi tua. Các nút thử tại khung hiện tại, không tự ghi khóa. Khi cần giữ thay đổi, ghi khóa các controller FK đã chỉnh trên bản sao.
4. Trong Asset Browser → Current File, bỏ chọn xương, áp `Seat_R`, `Walk_R` hoặc `Cheek_R` theo cảnh. **Chép ngón sang bên kia** chuyển dáng ngón và tám kênh của bàn tay nguồn sang bên đối diện. Cổ tay, khuỷu và thân giữ nguyên. Kiểm lại chỗ tì trước khi dùng dáng đối xứng.

`edit/pose.blend` chỉ chứng minh sửa, lưu và áp lại ngón. `review/` giữ ảnh và số đo đổi IK/FK. Đừng ghi đè `motion.blend` đã kiểm hoặc dùng các tệp thử làm nguồn. Khi thay tư thế hoặc bản xuất, chạy thêm [đồng bộ](#sync) sau khi đủ cảnh.

<a id="step0"></a>

## Bước 0 · Đã đóng sau 5E

Tag cục bộ `step0-clean` đánh dấu 87 tệp trước khi dọn. Chủ dự án đã duyệt bản thử normal map Vua 1K, giữ áo choàng mượt và giữ ngoại lệ tiếp xúc hiện có của Hậu. Mở `artifacts/step0/normal/20/index.html` để xem. Giữ bản 4D gốc. Các thư mục ảnh thử cũ có thể đã được dọn. Bản xem và dữ liệu lớn không đi kèm tag.

Xem [ADR-031](docs/decisions/031-technical-qa.md) và [biên bản](docs/validation/step0.md). Cả hai quân dùng [character.json v2](assets/characters/character.schema.json). Trên máy còn cảnh v1, chạy lại `rig_queen.py -- --catalog` theo lệnh bên dưới. Nếu mã Front thay đổi, dựng lại 3A và 3B theo thứ tự `motion_queen.py`, `export_motion.py`, `posture_queen.py`, `export_motion.py -- --posture`. Kết thúc bằng `--check-sync`, `--check-studies` và `queen:check` như mục 3F. Nếu thiếu cảnh đầu vào, dùng quy trình dựng sạch.

Từ gốc kho với thư viện web đã cài, dùng GLB 5C và 5D đúng dấu để chạy mẫu thử. Lệnh cuối dựng lại trang và mở máy chủ tại `http://127.0.0.1:8774/`. Dừng bằng Ctrl+C. Chọn quân, đứng lên, đi một ô rồi bấm rẽ khi đang đi. Có thể gắn hoặc nhả quả cầu. Chống má chỉ có khi Hậu ngồi.

~~~powershell
node web-preview/scripts/clips.mjs
node web-preview/tests/clips.mjs
npm.cmd --prefix web-preview run clips
~~~

Để đo riêng 32 quân sau khi có đủ tài nguyên 4D, đóng tác vụ nặng và dùng tên lượt đo mới. Đổi `fx=0` thành `fx=1` hoặc bật FXAA trong trang để đối chiếu.

~~~powershell
node web-preview/scripts/king-runtime.mjs
node web-preview/tests/king-runtime.mjs "ab-$(Get-Date -Format yyyyMMddHHmmss)" --ab
npm.cmd --prefix web-preview run runtime:smoke -- --ab "ab-$(Get-Date -Format yyyyMMddHHmmss)"
~~~

Thử bản đồ pháp tuyến trên Vua 20k khi có cảnh 4C. Lệnh Blender yêu cầu đường dẫn `artifacts/step0/normal/20` chưa tồn tại. Nếu đã có kết quả, mở `index.html` trong thư mục này hoặc lưu riêng lượt trước khi dựng lại.

~~~powershell
blender -b -t 2 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/runtime_king.py -- --normal-trial
node web-preview/scripts/king-motion.mjs --normal-trial
node web-preview/tests/normal.mjs
~~~

Mặc định các lệnh dựng sạch 4F kiểm tra SHA nghiêm ngặt. Để chẩn đoán sai khác, có thể dùng `python blender/tools/rebuild_king.py artifacts/qa-king-02 --qa-threads 2` hoặc `python blender/tools/rebuild_queen.py artifacts/qa-queen-02 --qa-threads 2`. Chọn thư mục mới và giữ bản chuẩn có SHA đúng dưới `validation/latest`. Hai bước giảm lưới Vua và ngai vẫn giữ số luồng riêng. Kết quả chế độ QA không dùng phát hành.

<a id="stage5"></a>

## 5A–5E · So chuyển động, chống má và nối động tác

Chủ dự án đã duyệt 5A–5E ngày 22/12/2026. Mốc Git `stage-5-stable` chốt mã và [dấu kiểm tra bản bàn giao](docs/validation/motion-comparison.md). Xem [ADR-030](docs/decisions/030-motion-comparison.md). Mở `artifacts/stage5/compare/index.html` bằng Chrome. Chọn **Cùng pha** hoặc **Nhịp gốc** để so Rig 05, Master và 20k. Trong **Chống má · 5C**, chọn **Khung 90 · Đỡ má**, rồi đổi giữa **1 · Lòng bàn tay** và **2 · Lewis**, **Trái** và **Phải**. Trái và phải tính theo Hậu. Khung hiện tại được giữ khi đổi. Chọn **Bàn tay đỡ má** hoặc **Tay còn lại** để xem cận. Xem [biên bản 5C](docs/validation/queen-cheek.md). Chọn **5D · Hậu và Vua** ở cuối trang để xem bài đứng, đi và xoay. Giữ các tệp JS cùng thư mục khi xem ngoại tuyến. Xem [biên bản](docs/validation/motion-comparison.md).

Chạy từ gốc khi đã có nguồn, các cảnh đối chiếu 3F, 4D và thư viện web của 4F. Các lệnh thay bản thử trong `artifacts/stage5`. Nếu cần lưu bằng chứng cũ, giữ riêng thư mục của lượt trước. Để chỉ so 5A–5B, chạy bước `compare_queen`, sau đó chạy `node web-preview/scripts/compare.mjs` không kèm `--cheek` và lệnh kiểm tra `compare.mjs`.

~~~powershell
function Invoke-ChessmenBlenderStudy([string]$Tool, [int]$Threads, [string[]]$Values) {
    blender -b -t $Threads --factory-startup --disable-autoexec --python-exit-code 1 -P "blender/tools/$Tool.py" -- @Values
    if ($LASTEXITCODE) { throw $Tool }
}
Invoke-ChessmenBlenderStudy compare_queen 2
Invoke-ChessmenBlenderStudy cheek_queen 3 @('20', 'Master')
Invoke-ChessmenBlenderStudy cheek_review 3 @('20', 'Master')
foreach ($piece in 'queen', 'king') {
    $threads = if ($piece -eq 'queen') { 3 } else { 2 }
    Invoke-ChessmenBlenderStudy join_motion $threads @($piece)
    Invoke-ChessmenBlenderStudy join_review 2 @($piece)
}
node web-preview/scripts/join.mjs
if ($LASTEXITCODE) { throw 'join' }
node web-preview/scripts/compare.mjs --cheek
if ($LASTEXITCODE) { throw 'compare' }
node web-preview/tests/join.mjs
if ($LASTEXITCODE) { throw 'join QA' }
node web-preview/tests/compare.mjs
if ($LASTEXITCODE) { throw 'compare QA' }
~~~

Chạy kiểm tra nhanh ở 3F sau khi có đủ cảnh. Tách các lượt phát đo thời gian khỏi quá trình dựng và kết xuất. Đối chiếu trực quan theo AGENTS.md. Bản dựng và trang xem nằm ngoài Git. Giữ bản đã duyệt trước khi dựng lại.

<a id="4f"></a>

## 4F · Đã duyệt và đóng giai đoạn 4

Chủ dự án duyệt 4F ngày 22/12/2026. Mốc Git `stage-4-stable` giữ kiến trúc chung, hai Master Rig và quy trình kiểm tra Vua, Hậu 20k. Mốc này chưa phát hành game-ready.

### Dựng sạch và đối chiếu hai nhân vật

Xem [quyết định kỹ thuật](docs/decisions/029-humanoid.md) và [biên bản 4F](docs/validation/king-closure.md). Từ gốc kho, dùng Blender 5.3.0, Python, Git, npm và Chrome như phần 3F. Chọn hai thư mục mới dưới `artifacts`. Các lệnh lấy mã và cấu hình trên đĩa theo danh sách Git quản lý. Khi thêm tệp mã, đưa vào Git trước khi chạy. Dừng nếu có lỗi và giữ thư mục để kiểm tra.

~~~powershell
python blender/tools/rebuild_king.py artifacts/king-4f-check
python blender/tools/rebuild_queen.py artifacts/queen-4f-check
~~~

Vua chỉ cần hai tệp M3B `centered/king.blend` và `rest-masters/king_cloak.blend`. Sau bước 4A một luồng, trình dựng chạy riêng ngai bằng bốn luồng như bản sửa 4C. Trình dựng đối chiếu GLB với khóa trước khi thử chuyển động và chạy Chrome. Hậu dùng hai tệp retopo04 theo 3F. Mở các kết quả bên trong từng thư mục mới. Không chép ngược lên nguồn hoặc bản đã duyệt.

Để đo riêng thao tác ghi khóa và tính lại một cử động 61 khung trên rig Vua 4B đã duyệt tại kho chính, dùng lệnh dưới đây. Bài thử chỉ chạy trong bộ nhớ.

~~~powershell
blender -b -t 2 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/probe_gesture.py
~~~

Đo lại 44 cấu hình theo phần 4D ở kho chính sau khi kết thúc các lượt dựng. Hai bản sao độc lập không cần tài sản của quân còn lại.

<a id="4e"></a>

## 4E · Mã dùng chung cho Vua và Hậu

Chủ dự án đã duyệt [Vua 20k](assets/characters/king/runtime-4d.json) cho bản thử. Chín lớp nhân vật có 20.000 tam giác. Kiếm, bao và ngai tính riêng. Giữ Master Rig 4B để tạo dáng và làm chuyển động. Xem [phân chia mã](docs/decisions/028-shared-pipeline.md) và [biên bản hồi quy](docs/validation/king-pipeline.md).

Khi đã có các cảnh đã duyệt, chạy kiểm tra nhanh Hậu trong phần 3F và các lệnh sau từ gốc kho. Các lệnh thay bản thử 20k cục bộ. Dừng khi có lỗi. Nếu đổi `standing.py`, trước khi kiểm tra web cần xuất lại danh mục tĩnh bằng lệnh đầu và dựng lại 3A, 3B cùng các bản GLB theo hướng dẫn từng mục. Khi thay hình thể hoặc rig, chạy quy trình 3F trong thư mục mới.

~~~powershell
blender -b -t 1 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/rig_queen.py -- --catalog
blender -b -t 3 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/runtime_queen.py -- 20
blender -b -t 2 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/runtime_king.py -- 20
blender -b -t 2 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/check_king_motion.py -- 20
node web-preview/scripts/king-motion.mjs 20
node web-preview/tests/king-motion.mjs "check-$([DateTime]::Now.Ticks)" 20
~~~

Hai lệnh dựng 20k kiểm tra khóa trước khi thay bản thử. Nếu khác, kiểm tra nguồn, phiên bản Blender, tên cảnh, số luồng và nội dung GLB. Không sửa khóa để vượt kiểm tra. Khi có đủ ba mức của 4D, chạy `node web-preview/scripts/king-runtime.mjs` để kiểm tra thêm đầu vào của trang thử tải.

<a id="4d"></a>

## 4D · So sánh Vua và thử tải hai rig

[Quyết định](docs/decisions/027-king-runtime.md) · [Kết quả và giới hạn](docs/validation/king-runtime.md). Mở `validation/latest/king-4d/index.html` trong Chrome sau khi dựng. Chọn tư thế để đối chiếu 4C, bấm **Chuyển động** để kiểm tra từng lớp hoặc **Thử tải** để chạy Vua cùng Hậu. Bấm tên cảnh trong bảng để mở đúng cấu hình đã đo. Mỗi thư mục `12`, `16`, `20` có `motion.blend` với cùng khoảng khung như 4C.

Chạy từ gốc kho khi đã có rig 4B, đạo cụ 4A cập nhật theo ADR-026, trang 4C và dữ liệu 3B.5 theo phần dưới. Bản Hậu và bốn quân tĩnh chỉ dùng để đo. Nếu chưa có các tệp đó, dựng lại theo phần 3B.5. Các lệnh thay bản thử 4D cục bộ. Lưu riêng nếu đã sửa thủ công. Chọn tên mới cho từng lượt ảnh và số đo, dừng nếu lệnh lỗi. Khi đo, đóng các ứng dụng dùng GPU.

~~~powershell
npm.cmd --prefix web-preview run runtime:check
blender -b -t 2 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/runtime_king.py -- 12 16 20
node web-preview/tests/king-motion.mjs ref-01
foreach ($n in 12,16,20) {
  blender -b -t 2 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/check_king_motion.py -- $n
  if ($LASTEXITCODE) { throw "Kiểm tra tiếp xúc $n" }
  blender -b -t 2 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/king_motion_review.py -- "blender-01-$n" $n
  if ($LASTEXITCODE) { throw "Ảnh Blender $n" }
  node web-preview/scripts/king-motion.mjs $n
  if ($LASTEXITCODE) { throw "Kiểm tra GLB $n" }
  node web-preview/tests/king-motion.mjs "chrome-01-$n" $n
  if ($LASTEXITCODE) { throw "Ảnh Chrome $n" }
}
node web-preview/scripts/king-runtime.mjs
node web-preview/tests/king-runtime.mjs bench-01
node web-preview/scripts/king-results.mjs bench-01 chrome-01- ref-01
node web-preview/tests/king-results.mjs
~~~

Lệnh tạo trang kết quả lấy tên lượt đo, tiền tố ảnh Chrome 4D và tên lượt ảnh Chrome 4C. Giữ các thư mục tương ứng dưới `artifacts/` khi xem trang so sánh. Thêm `--smoke` sau tên lượt đo riêng để thử nhanh giao diện 16k. Lượt nhanh không có số đo để lập bảng.

<a id="4c"></a>

## 4C · Chuyển động Vua

[Quyết định](docs/decisions/025-king-motion.md) · [Khung từng bài, bằng chứng và giới hạn](docs/validation/king-motion.md). Dùng đúng `assets/characters/king/rig.blend` đã duyệt 4B, kiếm và bao 4A cùng [ngai dựng lại](docs/decisions/026-king-seat.md) trong `assets/props/king_throne/model.blend`. Dừng nếu tệp không khớp mã băm. Dựng lại BLEND có thể đổi mã tệp. Giữ riêng các bản đã duyệt và thay đổi thủ công trước khi chạy. Chạy từ gốc kho, dừng khi có lỗi. Chọn tên thư mục mới cho hai lượt chụp ảnh.

~~~powershell
blender -b -t 2 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/motion_king.py
blender -b -t 2 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/check_king_motion.py
blender -b -t 2 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/king_motion_review.py -- check-01
node web-preview/scripts/king-motion.mjs
node web-preview/tests/king-motion.mjs web-01
~~~

Mở `validation/latest/king-4c/index.html` trong Chrome. Chọn bài rồi bấm **Phát**. Có thể kéo thanh khung, bật **Ngược**, chọn 0,25× hoặc 0,5×, đổi góc và ẩn lớp. Thêm `#Posture`, `#Walk` hoặc `#Handle` vào địa chỉ để mở thẳng một bài. Mở `motion.blend` cùng thư mục trong Blender. Khoảng xem trước mặc định là 0–90. Trong Timeline, dùng P để khoanh đúng khoảng bài khác theo biên bản. Bật Overlays và vào Pose Mode để chỉnh điều khiển. Ảnh nằm dưới `artifacts/king-4c/`. Các bản dựng kiểm tra sẽ được thay khi chạy lại.

<a id="4b"></a>

## 4B · Master Rig Vua

[Quyết định](docs/decisions/024-king-master.md) · [Kiểm tra và giới hạn](docs/validation/king-master.md). Dùng bản 4A lượt 6. Nếu chưa có model và GLB 4A, chạy phần 4A bên dưới trước. Lưu riêng các thay đổi thủ công trước khi dựng lại. Dùng tên lượt mới để lưu ảnh kiểm tra.

~~~powershell
blender -b -t 2 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/rig_king.py
node web-preview/scripts/king-rig.mjs
node web-preview/tests/king-rig.mjs check-01
~~~

Mở `assets/characters/king/rig.blend` ở Pose Mode. FK mặc định. Bật nhóm Fingers hoặc Cloth trong Bone Collections để xem các vòng nhỏ. Chỉnh Grip, Spread, Oppose và từng ngón trên `CTRL_Hand_L/R`. Đặt đích và cực trước khi chuyển thuộc tính IK của `CTRL_IK_Hand_L/R` hoặc `CTRL_IK_Foot_L/R` từ 0 sang 1. Dùng Heel và Ball khi IK chân đang bật. Bật Extras để nhìn các điểm `Socket_*`.

Mở trực tiếp `validation/latest/king-4b/index.html` trong Chrome. Đổi **Kiểm tra khớp**, bật **Hiện xương**, tắt trang phục hoặc chọn góc nhìn. Các mẫu tĩnh dùng chung skin. Xem `rig.json`, `validator.json` cùng thư mục và ảnh trong `artifacts/king-4b-web/check-01`.

<a id="4a"></a>

## 4A · Vua đứng theo M3B

Xem [quyết định](docs/decisions/023-king-form.md) và [kiểm toán, ảnh và giới hạn](docs/validation/king-form.md). Chủ dự án đã duyệt bản tĩnh lượt 6. Mở `assets/characters/king/model.blend` và ẩn `COL_Clothing` để kiểm tra cơ thể. Ba cảnh đạo cụ ở `assets/props/{sword,scabbard,king_throne}/model.blend`. Mở `validation/latest/king-4a/index.html` trực tiếp trong Chrome. Chọn Vua, Kiếm, Bao kiếm hoặc Ngai. Bật phân màu, tắt từng lớp, đổi góc hoặc kéo chuột để xoay. Đặt lại để hiện đủ lớp.

Sau khi chuẩn bị nguồn và thư viện theo **Dựng lại trên Windows**, chạy từ gốc. Hai lệnh kết xuất ảnh yêu cầu tên thư mục mới dưới `artifacts/` cho mỗi lượt. Dừng khi có lỗi. Lưu riêng chỉnh sửa thủ công trước khi dựng lại.

~~~powershell
blender -b -t 4 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/audit_king.py -- king-4a-source-01
blender -b -t 1 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/build.py -- king
blender -b -t 1 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/king_review.py -- king-4a-model-01
node web-preview/scripts/king.mjs
node web-preview/tests/king.mjs check-01
~~~

Lệnh dựng đọc hai BLEND M3B và các cấu hình trong Git, độc lập với kiểm toán. Sau khi xuất và nhập lại, kiểm tra `export.json` và `validator.json` trong thư mục chứa trang xem. Ảnh Chrome ở `artifacts/king-4a-web/check-01`. Đối chiếu cùng góc với ảnh nguồn và chạy kiểm tra nhanh Hậu bên dưới khi sửa phần dùng chung.

<a id="3f"></a>

## 3F · Đã duyệt và đóng khung Hậu

Quy trình 3F chỉ gồm Hậu. Xem [quyết định](docs/decisions/022-queen-sync.md) và [biên bản](docs/validation/queen-sync.md). Thư mục `artifacts/` chứa dữ liệu tạm ngoài Git, có thể trống hoặc chưa tồn tại sau khi dọn. Không dùng đầu ra QA làm nguồn, không tự thay mã băm khi lệnh báo sai.

**Dựng sạch trong thư mục riêng.** Cài công cụ theo **Dựng lại trên Windows**. Từ gốc kho Git, chọn một đường dẫn chưa tồn tại và chạy lệnh sau.

~~~powershell
python blender/tools/rebuild_queen.py artifacts/queen-3f-check
~~~

[Trình dựng](blender/tools/rebuild_queen.py) xác minh SHA-256 của `rest.blend` và `seat.blend` trong `assets/masters/retopo04`. Nó sao chép hai nguồn cùng mã và cấu hình hiện có trên đĩa theo danh sách Git quản lý. Khi thêm tệp mã mới, đưa tệp vào Git trước khi chạy. Lệnh cài thư viện bằng `npm ci` trong bản sao, dựng Hậu và ngai, xuất các tư thế, chạy 3A–3B, kiểm tra đồng bộ, dựng 3B.5 ở mức 20k rồi 3C–3E ở 20k và Master. Cuối cùng kiểm tra sáu cảnh và chạy `queen:check` trong bản sao.

Ảnh Blender và Chrome nằm dưới `validation/latest` **trong thư mục đã chọn**. `runtime_review.py -- --approved` chỉ dựng ảnh Master và 20k. Không cần hai mức nghiên cứu 10k, 40k hay bài đo toàn bàn. Khi lỗi, lệnh dừng và giữ bản sao để điều tra. Chọn thư mục mới khi chạy lại. Không chép kết quả thử về bản đã duyệt.

**Kiểm tra nhanh khi đã có đủ cảnh và thư viện web.** Chạy từ gốc và dừng ngay khi một lệnh lỗi.

~~~powershell
python -m ruff check blender
python -m unittest discover -s blender/tests -v
blender -b -t 1 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/rig_queen.py -- --check-sync
blender -b -t 1 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/rig_queen.py -- --check-studies
npm.cmd --prefix web-preview run queen:check
git diff --check
git diff --cached --check
~~~

`--check-sync` đối chiếu các tư thế đến 3B. `--check-studies` đối chiếu sáu cảnh 3C–3E với Front, rig và lưới 20k. `queen:check` chạy build, kiểm thử Node và Chrome, gồm cả kiểm tra khóa 3B.5. Đối chiếu trực tiếp ảnh trước và sau theo AGENTS.md. Các lệnh này không duyệt mỹ thuật hoặc phát hành.

<a id="3e"></a>

## 3E · Nâng, xoay và đặt ngai

Chạy `npm.cmd --prefix web-preview run lift` từ gốc dự án. Mở [xoay trái](http://127.0.0.1:8773/?clip=LiftLeft) hoặc [xoay phải](http://127.0.0.1:8773/?clip=LiftRight) và nhấn **Phát**. Chọn mốc để dừng ở một tư thế. Xem [hai tay khi xoay](http://127.0.0.1:8773/?clip=LiftLeft&time=120&zoom=hands&angle=45&grid=0) và [đế vừa chạm sàn](http://127.0.0.1:8773/?clip=LiftRight&time=178&angle=0). Có thể ẩn riêng ngai và trang phục. Hai bài độc lập dài 8 giây ở 30 fps.

Dựng từ model Front và ngai chuẩn theo [ADR-021](docs/decisions/021-queen-lift.md). Sau khi cài thư viện web, chạy lần lượt và dừng khi có lỗi. Mở `20-lift.blend` hoặc `Master-lift.blend` trong `validation/latest/queen-lift`. Giới hạn thời gian ở 0–240 cho trái hoặc 241–481 cho phải.

~~~powershell
blender -b -t 3 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/lift_queen.py -- 20
blender -b -t 4 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/lift_queen.py -- Master
blender -b -t 3 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/lift_review.py -- 20
blender -b -t 3 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/lift_review.py -- Master
npm.cmd --prefix web-preview run lift:smoke
~~~

Kiểm tra lại `--check-sync`, `runtime:check`, `motion:smoke`, `posture:smoke`, `grip:smoke` và `gait:smoke` theo các mục dưới.

<a id="3d"></a>

## 3D · Đi và xoay

Chạy `npm.cmd --prefix web-preview run gait` rồi mở [đi một ô](http://127.0.0.1:8772/?clip=Walk), [xoay trái](http://127.0.0.1:8772/?clip=TurnLeft) hoặc [xoay phải](http://127.0.0.1:8772/?clip=TurnRight). Nhấn Phát. Xem [chân trụ](http://127.0.0.1:8772/?clip=Walk&angle=90&zoom=legs&cloth=0&time=39) với lưới cố định cách nhau 10 mm. Máy quay theo đường đi và giữ nguyên hướng để thấy hông chuyển từ bên này sang bên kia. Đổi chiều để xem lại động tác. Mỗi bài dừng ở cuối.

Để dựng lại từ model Front, chạy từ gốc dự án sau khi cài thư viện web. Dừng khi có lỗi. Kết quả ở `validation/latest/queen-gait`. Mở `20-gait.blend` hoặc `Master-gait.blend` và giới hạn thời gian theo [từng bài](docs/validation/queen-gait.md).

~~~powershell
blender -b -t 3 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/gait_queen.py -- 20
blender -b -t 4 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/gait_queen.py -- Master
blender -b -t 3 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/gait_review.py -- 20
blender -b -t 3 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/gait_review.py -- Master
npm.cmd --prefix web-preview run gait:smoke
~~~

Kiểm tra lại `--check-sync`, `runtime:check`, `motion:smoke`, `posture:smoke` và `grip:smoke`. Đối chiếu hai mức lưới theo [ADR-020](docs/decisions/020-queen-gait.md).

<a id="3c"></a>

## 3C · Cầm nắm

Chạy `npm.cmd --prefix web-preview run grip` rồi mở [ngai cố định](http://127.0.0.1:8771/). Chọn bài, góc nhìn, tay cần theo và 20k hoặc Master. Nút Phát chạy bài đang chọn. Kéo thanh thời gian để dừng ở khung cục bộ. Bỏ chọn Trang phục để xem cơ thể. Các bài chỉ dùng để duyệt chuyển động.

Sau khi có model và ngai theo các bước bên dưới, dựng lại từ gốc dự án. Dùng ba luồng cho bước bake 20k như 3B.5. Các tệp trong `validation/latest/queen-grip` là đầu ra cục bộ.

~~~powershell
blender -b -t 3 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/grip_queen.py -- 20
blender -b -t 4 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/grip_queen.py -- Master
blender -b -t 3 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/grip_review.py -- 20
blender -b -t 3 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/grip_review.py -- Master
npm.cmd --prefix web-preview run grip:smoke
~~~

Chạy lại `--check-sync`, `motion:smoke`, `posture:smoke` và `runtime:check` theo các mục dưới. Đối chiếu trực tiếp các cảnh, ảnh và bản xuất theo [ADR-019](docs/decisions/019-queen-grip.md).

<a id="baseline"></a>

## Đối chứng Hậu 3B.5

- Dựng hình và làm chuyển động trên Front và Master Rig hiện hành. Dùng [bản 20k đã chốt](assets/characters/queen/runtime-3b5.json) để kiểm tra hiển thị. 10k và 40k chỉ dùng để so sánh.
- Nếu đã có các bản xuất cục bộ, chạy `npm.cmd --prefix web-preview run runtime:check` để đối chiếu 20k với mốc đã duyệt. Dùng `npm.cmd --prefix web-preview run runtime:3b5` để xem tại http://127.0.0.1:8770/ với mặc định 20k và mức Vừa.
- Khi dùng đối chứng này, đọc [quyết định 3B.5](docs/decisions/018-queen-runtime.md) và [cảnh báo còn mở](docs/validation/queen-runtime.md). Giữ các bài cũ làm đối chứng. Không lấy tệp QA làm nguồn.

<a id="view"></a>

## Mở bản có sẵn

- Mở `validation/latest/queen-posture/index.html` trong Chrome để xem 3B trên Hậu đã chốt ở 3A. Thêm `#posture` để phát cả lượt đứng lên, bước ra, lùi về và ngồi xuống. Dùng `#seat` hoặc `#stand` để xem hai dáng chính, `#lap` và `#rail` để theo tay phải và trái, `#feet` để xem chân khi bước. Xem [báo cáo](docs/validation/queen-posture.md).
- Mở `validation/latest/queen-motion/index.html` trong Chrome để xem [bảy bài vận động 3A](docs/validation/queen-motion.md) trên Hậu mới. Thêm `#motion` để phát toàn bộ hoặc `#grip` để dừng ở khung 403. Chọn **Hạ và gập tay** để chuyển sang bài ngắn trên cùng mẫu. `#arms` phát bài ngắn và `#bend` mở góc chéo khung 107.
- Bỏ chọn **Trang phục** để xem cơ thể. Dùng `#hand` để theo sát bàn tay hoặc `#drape` để soi mép hai tà. Các địa chỉ `#body`, `#bottom`, `#below` và `#cuff` mở trực tiếp cơ thể, đáy, dưới gấu và trong ống tay. Trong Blender, mở `motion.blend` cho 3A hoặc `standing.blend` cho bài ngắn. Kéo thanh thời gian và ẩn `COL_Clothing` nếu cần.
- Mở `assets/characters/queen/seated.blend` để chỉnh dáng ngồi cùng ngai. Tay phải của Hậu tựa trên đùi và tay trái buông qua tay vịn. Mở `validation/latest/queen-rig/seated.html` trong Chrome để xoay bản tĩnh và bật tắt tay áo.
- Mở `assets/characters/queen/rig.blend` để điều khiển Hậu trong Pose Mode. Xem [cách sử dụng và giới hạn](docs/validation/queen-master.md).
- Mở `assets/characters/queen/model.blend` để xem tám lưới ở dáng đứng Front. Các mốc giải phẫu cũ chỉ dùng trong nghiên cứu T/A. Mở `assets/props/throne/model.blend` để xem ngai và hai điểm cầm.
- Từ thư mục gốc chạy `npm.cmd --prefix web-preview run preview` rồi mở địa chỉ cục bộ Vite in ra. Dùng `run dev` khi sửa mã. Kiểm tra bản build trên máy trước khi dùng preview.
- Chọn Ngồi, Đứng hoặc Gập tay. Kéo chuột trái để xoay, cuộn để thu phóng, kéo chuột phải để dịch. Tắt từng lớp và Làm mịn và nét chạm để so bề mặt. Đế, ánh sáng và màu ngà ấm chỉ dùng cho phòng xem.
- Mở trực tiếp `validation/latest/queen-bind/index.html` trong Chrome để so hai tư thế gắn xương của mẫu lịch sử 04 và từng bài biến dạng. Chọn **Đứng hạ tay** hoặc **Ngồi thử**, bấm **Cận vai** để xem đường ráp. Hai tệp Blender thử nằm cùng thư mục.

<a id="setup"></a>

## Dựng lại trên Windows

Yêu cầu Blender 5.3.0 trên PATH, Python 3.11+, Node 24, npm 11 và Chrome. Chạy PowerShell từ gốc, dừng khi một lệnh trả mã khác 0. Nếu Chrome nằm ngoài đường dẫn chuẩn, đặt `$env:CHROME_PATH` tới chrome.exe.

Git lưu mã và bảng kê. Khi chuyển máy, mang theo `assets/masters` và `assets/originals` hoặc nhập một lần từ kho cũ còn nguyên. Lệnh nhập kiểm tra đủ 55 tệp M3B và 5 tệp Hậu, từ chối ghi đè nếu đích khác mã băm. Có thể bỏ qua bước này nếu đã có 36 tệp cục bộ.

~~~powershell
python blender/tools/import_sources.py "D:\Wizard's Chess"
~~~

Chạy tuần tự để kiểm tra nguồn, dựng lại, xuất, đối chiếu và xem.

~~~powershell
python -m unittest discover -s blender/tests -v
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/audit.py
blender -b -t 1 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/build.py -- queen
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/render.py -- queen
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/render.py -- throne
npm.cmd --prefix web-preview ci --ignore-scripts --no-fund
npm.cmd --prefix web-preview run build
npm.cmd --prefix web-preview test
npm.cmd --prefix web-preview run smoke
npm.cmd --prefix web-preview run preview
~~~

Dùng `-t 1` khi xuất để ổn định dữ liệu tiếp tuyến. Lệnh build dựng model, Master Rig, bản ngồi và ba GLB tĩnh. Nếu thiếu ngai, lệnh dựng từ nguồn đã chốt. Giữ bản trước của từng cảnh với đuôi `.blend1`. Lưu chỉnh sửa thủ công sang tệp khác trước khi dựng lại. Khi đổi nguồn chủ động, cập nhật bảng kê sau duyệt và quản lý texture mới riêng. Không chỉnh tệp trong `web-preview/public` hoặc `dist`.

Có thể dựng lại phần nền từ đầu vào đã nhập mà không cần kho cũ. Giữ đối chứng và bằng chứng đang dùng. Kiểm tra `validation/latest/audit.json`, `queen.json`, `validator.json`, ảnh Cycles và `browser/`. Nếu thiếu model, chạy lại lệnh Blender. Nếu SHA-256 sai, khôi phục đúng tệp từ bản lưu. [Cài lại các skill](.agents/README.md).

<a id="bind"></a>

## Thử tư thế gắn xương Hậu

Sau khi có nguồn 04, các mốc giải phẫu và thư viện web, chạy từ gốc. Lệnh thử ghi lại các tệp trong `validation/latest/queen-bind`. Trang HTML gói sẵn hai GLB và Three.js, có thể xem ngoại tuyến.

~~~powershell
blender -b -t 1 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/study_queen.py
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/render.py -- queen --study T
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/render.py -- queen --study A
npm.cmd --prefix web-preview run study
npm.cmd --prefix web-preview run study:smoke
~~~

<a id="master"></a>

## Dựng lại Master Rig Hậu

Lệnh đầu là tùy chọn khi chỉ cần dựng lại từ model đã có. Nếu vừa chạy build, bắt đầu từ lệnh render. Nếu dựng riêng rig, chạy lại build của web để cập nhật danh mục tĩnh. Lệnh đầu kiểm tra lại cả `rig.blend` và `seated.blend` trước khi thay, giữ bản trước cùng tên với đuôi `.blend1`. Các lệnh tiếp theo ghi ảnh, GLB tĩnh và trang xem ngoại tuyến vào `validation/latest/queen-rig`.

~~~powershell
blender -b -t 1 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/rig_queen.py
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/render.py -- queen --master
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/render.py -- queen --support
blender -b -t 1 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/preview_support.py
npm.cmd --prefix web-preview run support:smoke
~~~

<a id="3a"></a>

## Kiểm tra vận động 3A

Dùng nguồn 04 đã xác minh và các thư viện web đã cài. Chạy từ gốc theo thứ tự, dừng nếu có lỗi. Các lệnh ghi lại thư mục thử nghiệm `validation/latest/queen-motion`. Lưu chỉnh sửa thủ công ở nơi khác trước khi chạy lại.

~~~powershell
blender -b -t 1 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/motion_queen.py
blender -b -t 1 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/export_motion.py
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/render.py -- queen --motion
npm.cmd --prefix web-preview run motion:smoke
~~~

Nếu đã xuất 3A thành công và lưới cùng rig vẫn giữ nguyên, có thể dựng lại riêng bài tay ngắn và cập nhật cùng trang xem. Khi đổi hình học hoặc trọng số, chạy lại toàn bộ 3A để đồng bộ hai bản.

~~~powershell
blender -b -t 1 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/export_motion.py -- --standing
npm.cmd --prefix web-preview run motion:smoke
~~~

<a id="3b"></a>

## Đứng lên và ngồi xuống · 3B

Dùng nguồn `assets/masters/retopo04/rest.blend` và ngai `assets/props/throne/model.blend` theo ADR-016. Lệnh 3B tự dựng hình thể và rig theo 3A, kiểm tra hình thể đã chốt trước khi tạo tư thế. Dùng thư viện web đã cài. Chạy từ gốc, dừng khi có lỗi. Các lệnh dưới đây ghi lại bài thử trong `validation/latest/queen-posture`. Giữ bản chỉnh tay ở nơi khác.

~~~powershell
blender -b -t 1 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/posture_queen.py
blender -b -t 1 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/export_motion.py -- --posture
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/render.py -- queen --posture
npm.cmd --prefix web-preview run posture:smoke
~~~


<a id="sync"></a>

## Kiểm tra đồng bộ trước khi đóng mốc

Sau khi đã dựng đủ model, rig, dáng ngồi, 3A, bài tay và 3B, chạy từ gốc dự án. Lệnh Blender đọc các cảnh để đối chiếu, không ghi lại mô hình. Bản kiểm tra trình duyệt từ chối cấu hình, model hoặc GLB cũ.

~~~powershell
blender -b -t 1 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/rig_queen.py -- --check-sync
python -m ruff check blender
python -m unittest discover -s blender/tests -v
npm.cmd --prefix web-preview run build
npm.cmd --prefix web-preview test
npm.cmd --prefix web-preview run smoke
npm.cmd --prefix web-preview run support:smoke
npm.cmd --prefix web-preview run motion:smoke
npm.cmd --prefix web-preview run posture:smoke
git diff --check
~~~

Giữ nguồn 04 để dựng lại và đối chiếu. Không thay model bằng bản T/A, bản tĩnh xuất lại hoặc dữ liệu từ validation. Khi sửa hình thể, xương biến dạng hay trọng số, thực hiện quy trình duyệt lại theo ADR-013 và ADR-015.

<a id="runtime"></a>

## Dựng lại và kiểm tra mốc 3B.5

Cần Chrome, môi trường Blender và npm như trên. Dựng model, 3A và 3B cùng bản xuất trước để có đối chứng. Chạy từ gốc dự án, dừng khi gặp lỗi. Nên chạy tuần tự và đóng các ứng dụng dùng GPU khi đo.

~~~powershell
blender -b -t 3 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/runtime_queen.py -- 10 20 40
blender -b -t 3 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/runtime_board.py
blender -b -t 3 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/runtime_review.py
npm.cmd --prefix web-preview run runtime:check
npm.cmd --prefix web-preview run runtime:smoke
npm.cmd --prefix web-preview run runtime:3b5
~~~

Mở http://127.0.0.1:8770/ trong Chrome. Chọn cảnh, lưới và mức chất lượng. Kéo để xoay, cuộn để phóng to, kéo thanh thời gian để dừng ở khung cần xem. Mức 20k có nút pháp tuyến. Khi dừng toàn bàn và đặt lại về khung 0, Hậu chuyển sang lưới tĩnh. Phát lại để quay về rig. Nút Số đo mở bảng so sánh và ảnh hai môi trường. Dừng máy chủ bằng Ctrl+C.

Mọi kết quả nằm ở `validation/latest/queen-runtime`. Lệnh `runtime:smoke -- --validate` chỉ kiểm GLB. Khi thay đầu vào cần chạy lại toàn bộ quy trình, kể cả ảnh và số đo. Chỉ dùng `browser.json` sau khi phép thử thành công. `measurements.json` lưu tạm từng cảnh để chẩn đoán khi gián đoạn. Xem [phạm vi và kết quả](docs/validation/queen-runtime.md).

## M2

Chạy `npm.cmd --prefix web-preview run m2:check` để kiểm [khóa r3](assets/animations/m2.json), hai GLB đầu vào và chứng cứ đã duyệt. Lệnh chỉ đọc, in đường dẫn mở cảnh khi thành công. Khi chuyển máy, sao lưu và khôi phục cả thư mục `artifacts/m2/r3`, các nguồn và gói 6E, Mã nêu dưới đây. Tệp lớn nằm ngoài Git.

Dựng từ gốc kho sau [thiết lập](#setup), có FFmpeg, Chrome, Hậu Front M2, [6E](#queen-m2) tại `artifacts/6e/m2`, [Mã r6 48k](#knight-runtime), nguồn M3B và `$HOME/Downloads/horse.glb`. Để dựng `demo`, đặt hai tệp gốc `Queen_Move.wav` và `Queen_Impact.wav` của chủ dự án trong `$HOME/Downloads`. Script kiểm SHA-256 trước khi phối. Dùng tên lượt mới. Giữ nguyên r3. Nếu chỉ xem, mở trực tiếp trang ngoại tuyến, giữ `demo.js` cạnh `index.html`.

~~~powershell
$take = 'review01'
if (Test-Path "artifacts/m2/$take") { throw 'Chọn lượt mới' }
npm.cmd --prefix web-preview run queen:m2
if ($LASTEXITCODE) { throw 'Khóa Hậu' }
function Invoke-M2Blender($tool) {
    blender -b -t 4 --factory-startup --disable-autoexec --python-exit-code 1 -P "blender/tools/m2_$tool.py" -- $take
    if ($LASTEXITCODE) { throw $tool }
}
function Invoke-M2Preview($mode, $capture) {
    node web-preview/scripts/m2.mjs $take $mode
    if ($LASTEXITCODE) { throw $mode }
    node web-preview/tests/m2.mjs $take $mode $capture
    if ($LASTEXITCODE) { throw $mode }
}
Invoke-M2Blender contact
Invoke-M2Preview contact video
Invoke-M2Blender fracture
Invoke-M2Preview 16 test
Invoke-M2Preview 24 test
Invoke-M2Blender recovery
Invoke-M2Blender review
Invoke-M2Preview demo video
npm.cmd --prefix web-preview run m2:check -- $take
if ($LASTEXITCODE) { throw 'Bản dựng khác khóa r3' }
node web-preview/tests/m2-playback.mjs $take
if ($LASTEXITCODE) { throw 'Phát Chrome' }
~~~

Mỗi chế độ có thư mục riêng trong `artifacts/m2/<lượt>`. Xem `contact/touch.jpg` ngay trước thay, `16/after.jpg` và `24/after.jpg` để so vỡ, `recovery/views` để kiểm rig, `demo/qa.json` và `demo/playback.json` để so phát theo bước và thời gian thật. Kiểm thêm [đồng bộ và hồi quy Hậu](#3f) khi sửa điều khiển.
