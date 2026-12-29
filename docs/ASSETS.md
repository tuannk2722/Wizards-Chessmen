# Hợp đồng tài sản và hồ sơ các mốc 0–5

[Dáng nghỉ Vua r11](decisions/055-king-lap.md) có [khóa Master và M2](../assets/characters/king/lap.json) riêng. [F](validation/scale-runtime.md) lấy từ BLEND M2 đúng dấu khóa, giữ chín lớp người và trang phục, giảm lưới ba đạo cụ. [Khóa f-r4](../assets/scale-f-runtime.json) kế thừa đầu vào và bảy tệp từ [đối chứng f-r2](../assets/scale-f.json), ghi riêng game.js, manifest.json và bằng chứng. Giữ nguồn 4D và hai bản r11.

Đọc [trạng thái đang áp dụng](SPEC.md) trước. Các mục từ bài thử gắn xương trở đi ghi bối cảnh từng mốc. Câu mở mốc và kết quả từng lần thử trong phần đó chỉ áp dụng tại thời điểm ghi. Tra lệnh tại [README](../README.md).

## Ranh giới sản xuất

**Bộ tỷ lệ E đã chốt.** Theo [ADR-054](decisions/054-scale.md), lấy phần trăm từ [khóa E](../assets/scale.json). Nhân đều cả cụm quanh tâm nghỉ, gồm ngai và đạo cụ đi cùng. Hai phe và các tư thế dùng chung hệ số. [Phòng E](../README.md#scale-balance) đọc thêm StandUp và SitDown của Hậu M2, dùng Posture của Vua trong r1. Dùng `--from-approved` để kế thừa. Xem [kết quả](validation/scale-balance.md). Ván r1 giữ nguyên đến khi mở F.

**Phòng tỷ lệ D.** Theo [ADR-053](decisions/053-scale-rook.md), dùng [khóa Xe d4](../assets/characters/rook/scale.json) cùng Tượng c4 và Mã b7 ở 100%. Giữ [bản đã duyệt](validation/scale-rook.md) trong `artifacts/scale-review/d4/`. [Tạo phòng mới](../README.md#scale-rook) bằng `--from-rook` để kế thừa nguyên tệp đã khóa. Giữ riêng thân liền bàn tay, vạt áo, hai ống tay, khiên liền quai và kiếm nguyên khối. `rook.json` ghi SHA, hai mức lưới, hệ trục hai bàn tay và ma trận xoay riêng của kiếm trong Blender. Giữ nguyên Xe của ván r1, kích thước chính thức thuộc E.

**Phòng tỷ lệ C.** Theo [ADR-052](decisions/052-scale-bishop.md), dùng [khóa Tượng c4](../assets/characters/bishop/scale.json) cùng Mã b7 ở 100%. Giữ `artifacts/scale-review/c4/` với `bishop.blend`, `bishop.glb`, `bishop.json`, phòng, số đo và bằng chứng. [Kiểm riêng A–C](../README.md#scale-bishop) bằng `--from-bishop`. Tượng giữ riêng thân, áo lễ, tay áo trái và phải, choàng, sách và trượng. Bản tĩnh chỉ dùng trong phòng tỷ lệ. Giữ nguồn M3B và Tượng trong ván r1.

**Phòng tỷ lệ A–B.** Dùng [khóa Mã b7](../assets/characters/knight/scale.json) theo [ADR-051](decisions/051-scale-knight.md). Giữ `artifacts/scale-review/b7/` gồm cảnh Blender, ba texture, GLB, hồ sơ xuất, phòng ngoại tuyến và bằng chứng. Khi kiểm riêng A–B, [tạo phòng từ b7](../README.md#scale-review). Hệ số 1,10 đã nằm trong tài sản. Thanh Mã ở 100%, bộ nạp áp dụng 0,87 một lần. M3.3C–D r1 tiếp tục dùng Mã r6/48 và các đầu vào đã khóa cho chiến đấu.

[M3.3B](validation/m33b.md) dùng trực tiếp hai GLB Tốt và mảnh trong r2. Nguồn trượt là `Downloads/Queen_Move.wav`. Ba WAV Sound ở `artifacts/m33b/r1/source/` được kiểm SHA-256 trước khi [phối đòn](../web-preview/scripts/m33b-sound.mjs). Giữ nguồn ngoài Git. Không dùng âm hoặc hình ghi từ phiên QA để dựng ván.

[Tốt M3.3A r2](decisions/048-pawn.md) dùng [khóa riêng](../assets/m33a.json). Dựng từ `assets/masters/m3b/centered/pawn.blend` theo [lệnh M3.3A](../README.md#m33a). Trong `artifacts/m33a/r2/`, `pawn.glb` có hai vật liệu dùng chung ba ảnh 1K. `fracture/chips.glb` chứa 12 mảnh. `fracture/gauge.glb` chỉ dùng đo. Giữ `model.blend`, `textures/`, `final/` và chứng cứ trong khóa. Bản Tốt màu đỉnh trong M3.1 và M3.2 dùng để đối chiếu khi xem r2.

[M3.2 r6](validation/m32-r6.md) theo [khóa ván](../assets/m32.json) ghép các nguồn bàn và quân bên dưới với [M2 r3](../assets/animations/m2.json), đòn gốc 6E, hai WAV và các mốc va [xa](../assets/animations/m32.json), [sát thẳng và sát chéo](../assets/animations/m32-near.json). R6 bổ sung [tiếp xúc theo hướng Mã](../assets/animations/m32-yaw.json) và [mẫu tầm nhìn](../assets/animations/m32-views.json) dựng từ GLB đã kiểm mã băm. Trong `artifacts/m31/m32-r6/`, giữ `combat.js` cạnh `models.js` và các tệp game. Xem nguồn, SHA-256, kích thước và mốc âm trong `manifest.json`. Không dùng ảnh, video hoặc số đo QA để đóng gói game.

Phần bàn và quân kế thừa [khóa M3.1 r6b](../assets/m31-70.json) theo [ADR-044](decisions/044-board-motion.md). Dựng `board70.glb` bằng cách nhân ba nút gốc của bàn 60 mm với 7/6. Trong ván, Mã dùng tỷ lệ đồng đều 0,87 và phát K03 khi cả hai lối bị chặn. Giữ chuẩn 60 mm trong hợp đồng nguồn và các kết quả lịch sử bên dưới.

Tại `artifacts/m31/`, giữ `board/board.glb` và mười tệp quân, tư thế ở `pieces/` theo [khóa nguồn r5](../assets/m31.json), hai thư mục `r5/`, `r6b/` cùng các phép đo `measure70/`. Bản đồ và khung bàn là tệp trung gian có thể dựng lại từ [mẫu gốc và lệnh Blender](validation/m31.md#assets). Thư mục `qa/` chỉ phục vụ kiểm tra. Nguồn nhân vật, rig và khóa M2 giữ nguyên.

| Nơi lưu | Trách nhiệm | Được đọc khi dựng model |
|---|---|---|
| `assets/originals` | Đầu vào Tốt trước hàn và mẫu đối chiếu Rig 05 | Không |
| `assets/sources` | SHA-256 đã chốt và phân loại 39 mesh | Có |
| `assets/masters/m3b` | 16 mẫu nghỉ, 7 đích, 6 cụm trên bàn, bảng số đo | Có |
| `assets/masters/retopo04` | Ba bản Hậu tĩnh có UV và ảnh đóng gói | Có |
| `assets/characters/<id>` | Cấu hình riêng, model và texture chuẩn hóa | Đọc cấu hình, ghi model và kiểm tra texture |
| `assets/props/<id>` | Vật rắn, gốc riêng và điểm gắn cục bộ | Đọc cấu hình, ghi model |
| `blender/characters/<id>` | Chọn mốc và kiểm tra riêng theo quân | Có |
| `blender/pipeline` | Hình học, vật liệu, tương tác, xuất và kiểm tra dùng chung | Có |
| `blender/tools` | Lệnh nhập một lần, kiểm toán, dựng và kết xuất | Mỗi lệnh có đầu vào riêng |
| `web-preview/.draft` | GLB tĩnh và manifest của lần dựng | Chỉ ghi |
| `web-preview/public/preview` | Bản thử qua kiểm tra để xem cục bộ | Không |
| `validation/latest` | Báo cáo, ảnh, kết quả chạy lại được | Chỉ ghi |
| `assets/game-ready` | Dành cho bản đã được duyệt và chuyển bằng script | Chưa có bản phát hành |

Cấu trúc bám *tài liệu thêm.md* §10–12. Thư mục chỉ xuất hiện khi có dữ liệu hoặc mã thực. Registry `PREPARERS` trỏ tới bước chuẩn bị riêng của Hậu và Vua. Trình xem nền đọc danh mục từ manifest. Bản kiểm tra 4A của Vua có trang ngoại tuyến riêng.

## Từ đầu vào đến bản phát hành

1. Theo [kiểm toán](validation/audit.md), kiểm danh mục, đơn vị, vật liệu, UV, mốc khớp, biên và SHA-256. Kiểm quyền sử dụng và giữ nguyên bản tải. Các tệp lớn có thể thiếu trên máy mới. Việc nhập nguồn lịch sử theo ADR-011 là ngoại lệ một lần.
2. Tạo bản làm việc có phiên bản. Chốt hình thể nghỉ, các lớp tách được, đạo cụ có gốc và điểm gắn riêng. Xem cả vùng khuất. Chỉ phục dựng phần cần cho hình dáng, biến dạng hoặc va chạm. Kiểm tra tĩnh trước rig, rồi thử các tư thế cực trị, nắm và chịu lực trước khi sản xuất clip.
3. Theo [ADR-028](decisions/028-shared-pipeline.md), công cụ điều phối trong `blender/tools`, dữ liệu và quy tắc riêng trong `characters` hoặc `props` dưới `blender`. Chỉ gom thao tác thực sự dùng chung. Pipeline không nhập ngược mã nhân vật. Theo [ADR-031](decisions/031-technical-qa.md), dùng schema v2, kiểm cả Python và Node. Phiên bản manifest và đạo cụ độc lập.
4. Làm diễn xuất trên Master. Tạo bản hiển thị từ nguồn. Đối chiếu hai mức, bake xương biến dạng và kênh hình dạng cần thiết, kiểm tra GLB, nhập lại rồi xem trong Chrome. Xác thực lại sau mọi bước nén hoặc tách. Tách đối chiếu QA khác byte theo ADR-031 khỏi kiểm SHA nghiêm ngặt mặc định. Không tự nới dung sai.
5. Lưu hồ sơ nguồn, tác giả/nhà cung cấp, quyền, ngày, phiên bản, mã tác vụ, tham chiếu hoặc yêu cầu đầu vào, thiết lập, công cụ, phụ thuộc, đường dẫn và SHA hai đầu, chi phí thực tế, kết quả, người duyệt và phạm vi. Ghi rõ khoản chưa biết. Lưu bản gốc trước khi URL hết hạn. Ghi cách phục hồi các bước làm tay. Tái lập khâu xử lý từ bản đã lưu vì dịch vụ có thể sinh đầu ra khác.
6. Tách bản nháp, bản đã kiểm, bản chủ dự án duyệt và bản phát hành. Chỉ chuyển sang `assets/game-ready` bằng quy trình đã duyệt sau khi kiểm quyền, toàn vẹn, phiên bản và phụ thuộc. Giữ khả năng quay về bản trước. Chưa có gói phát hành.

## Hợp đồng hình học và kiểm tra

- Áp dụng [yêu cầu tài sản, chuyển động và QA](REQUIREMENTS.md) kế thừa từ SPEC v0.1.1 §6.1–6.6, §7, §10–12. Blender dùng mét, Z hướng lên, nhìn về −Y. Ô 60 mm theo quyết định ngày 17/12. glTF dùng mét, Y hướng lên, +Z hướng trước. Trình xem không xoay bù. Giữ nguyên tâm của tư thế trên bàn qua các tư thế. Dáng dang tay không phải tư thế chiếm ô.
- Mỗi nhân vật có một gốc chuyển động riêng. Các quy ước chi tiết sau đây áp dụng cho Hậu. Cơ thể, trang phục và đạo cụ theo [danh mục](../assets/sources/parts.json). Giữ ngón liền với tay. Vương miện là lưới riêng theo xương đầu. Hai ống tay riêng, váy giữ nếp. `COL_Anatomy` chỉ chứa mốc định vị. Kiểm tra lớp proxy va chạm thực có trước khi dùng để đánh giá biến dạng.
- `ThroneRoot` mang `ThroneMesh`, `Grip_L`, `Grip_R`. Hai mốc cục bộ lấy từ Rig 05 đã kiểm tra SHA-256 rồi ghi bằng mm vào [prop.json](../assets/props/throne/prop.json). Hệ thống kiểm tra khoảng cách tới bề mặt trong 0,01 mm. Ở 3E ngai dẫn hai tay qua IK. Chỉ xác định `ImpactSocket` khi có mặt va chạm đã kiểm chứng.
- [character.json](../assets/characters/queen/character.json) phiên bản 2 dùng [schema chung](../assets/characters/character.schema.json) cho Vua và Hậu. Hậu khai báo tám lớp hiện hành, đặt số tam giác và ánh xạ riêng cho nghiên cứu 04 trong `extensions`. Pipeline kiểm tra từng mã băm đầu vào, khóa hình học tĩnh, kiểm tra giao tam giác, nhập lại GLB và kiểm tra UV trên bộ phận có texture. Validator kiểm tra GLB, node, cấu trúc cha con, ảnh nhúng, số tam giác và mã băm. Trình xem đo lại kích thước và mặt đất sau đổi trục.
- Vite + Three.js + JavaScript phục vụ lab theo ADR-001. React, R3F và TypeScript vẫn dành cho sản phẩm sau lab. Khi tích hợp game, luật cờ quyết định trạng thái. Diễn xuất chỉ đọc giao dịch hợp lệ, không thay kết quả.
- Duyệt mỹ thuật từng mẫu không bao hàm mỹ thuật toàn game, phát hành, hiệu năng toàn bàn hay quyền phân phối. Hình, clip nghiên cứu, dữ liệu lớn và bí mật nằm ngoài Git. Tài sản mới cần hồ sơ nguồn, phiên bản, chi phí thực tế, người duyệt và mã băm theo SPEC cũ §6.6.

## Hồ sơ theo thời điểm · Thử tư thế gắn xương

Theo [ADR-012](decisions/012-queen-bind-study.md), thử hai nền T và A cho Hậu. Cấu hình khớp và trọng số dùng chung thuộc `blender/characters/queen/binding.py`, bài thử thuộc `bind_study.py`. Đo hình học dùng chung ở `blender/pipeline/validation/bind.py`. Lệnh `study_queen.py` dựng lại mẫu lịch sử riêng từ nguồn 04 và mốc giải phẫu. Trang so sánh trong `web-preview/study` chỉ dùng cho QA. Các bước kiểm tra có thể đọc lại đầu ra cùng lần thử trong `validation/latest/queen-bind`. Không đưa chúng vào danh mục sản xuất.

## Master Rig Hậu

Theo [ADR-013 cập nhật](decisions/013-queen-master.md), model, rig và bản ngồi dùng dáng gốc Front. `build.py -- queen` dựng lại bộ ba, kiểm tra trước khi thay và xuất ba tư thế tĩnh. `rig_queen.py` có thể dựng riêng rig và bản ngồi từ model chuẩn. Dùng `master.py` cho điều khiển IK và ngón tay, `posture.py` cho nếp ngồi và điểm tì. `preview_support.py` xuất ảnh hình học tĩnh của cùng cảnh ngồi. Các lưới Hậu dùng vật liệu ngà, ngai giữ normal map. Xem [kiểm tra đồng bộ](validation/queen-master.md).

## Kiểm tra vận động Hậu · 3A

Theo [ADR-015](decisions/015-queen-motion.md), `characters/queen/mobility.py` giữ lịch bảy bài 3A. `motion_queen.py` dựng lại Hậu từ nguồn 04 và gọi `full_exercise` trên rig toàn thân của mẫu mới. `export_motion.py` kiểm tra bản bake. Tệp trong `validation/latest/queen-motion` chỉ phục vụ đối chiếu cùng lần chạy. Xem [phạm vi và giới hạn](validation/queen-motion.md).

`characters/queen/standing.py` dựng dáng theo Front. Bài 3A và bài tay ngắn dùng chung tám lưới, khung xương và trọng số. Lệnh xuất 3A cập nhật cả hai bài. Tùy chọn `--standing` giữ 3A khi mã băm còn khớp. Trang xem mở 3A theo mặc định. Chủ dự án đã chốt hình thể 3A này làm chuẩn cho 3B. Giữ nguyên tọa độ gốc và thứ tự đỉnh theo mặt của tám lưới.

Trong bản duyệt, `Body` phải liền từ đầu qua cổ, thân và hông tới hai chân, từ vai tới từng bàn tay. Khi ẩn `COL_Clothing`, cơ thể và vương miện vẫn hiển thị. Khi mặc áo phải nhìn thấy hai đế giày từ đáy và khoảng trống quanh cổ tay từ dưới ống. Kiểm tra ở cả Blender và Chrome. Bài tay phải trở về dáng Front khi hạ và khi duỗi. Kiểm tra chuyển động sau khi nhập lại GLB trên các khung `armSamples` trong `export.json`.

## Chuyển tư thế Hậu · 3B

Ngai dùng mặt chân đế mới theo [ADR-016](decisions/016-throne.md). Mã hoàn thiện đạo cụ ở `blender/props/throne.py`. Ngai tĩnh, bản ngồi có rig và bản thử chuyển động phải dùng cùng hình học. Kiểm tra lại điểm cầm mỗi lần dựng.

Theo [ADR-017](decisions/017-queen-posture.md), `pipeline/animation/planar.py` giải khớp chân trên mặt phẳng. `characters/queen/posture.py` đặt nhịp, bước và điều khiển trang phục của Hậu. `posture_queen.py` dựng lại hình thể và rig từ nguồn 04 theo 3A, kiểm tra hình học đã chốt và ghép ngai cố định. Khung 92 phải trùng dáng đứng sau tịnh tiến. Hai đầu 0 và 196 phải trùng dáng ngồi và có đủ tiếp xúc của ngón phải với đùi, ống tay trái với tay vịn và váy với mặt ghế. Bản bake 3B giữ cả chuyển động xương và hiệu chỉnh hình dạng. [Bài kiểm tra](validation/queen-posture.md) nằm riêng ở `validation/latest/queen-posture`.

## Hậu M2 · Bản hiển thị hiện hành

Theo [ADR-040](decisions/040-queen-m2.md), dùng [khóa M2](../assets/characters/queen/runtime.json). Trong `assets/characters/queen/`, giữ nguyên `model.blend`, `rig.blend` và `animation.blend` cho sản xuất. Dùng `runtime.blend` và `textures/` khi xuất Hậu M2. Trong `assets/animations/humanoid/queen/`, dùng `manifest.json`, `model.glb`, `throne.glb` và 16 clip rời. Gắn ngai vào `ThroneRoot`. Đối chứng dùng `manifest-20.json` và `model-20.glb` có sẵn ngai. [Lệnh kiểm tra](../README.md#queen-m2).

## Hậu 20k · Đối chứng 3B.5

Theo [ADR-018](decisions/018-queen-runtime.md), chủ dự án chốt bản 20.148 tam giác, tám lớp, 62 xương biến dạng và atlas pháp tuyến 1K làm chuẩn hiển thị Hậu cho bước kế tiếp. Ngai 6.900 tam giác tính riêng. [Bảng khóa](../assets/characters/queen/runtime-3b5.json) giữ dấu hình thể Front, số tam giác mỗi lớp và SHA-256 của ba GLB cùng normal map. Không tự cập nhật bảng khóa để vượt kiểm tra.

Master Rig tiếp tục là nơi làm diễn xuất. Kiểm tra chuyển động mới trên bản 20k được dựng từ nguồn, đối chiếu cả Master và chạy lại 3A, bài tay và 3B. Bản 10k và 40k là đối chứng. [Báo cáo](validation/queen-runtime.md) ghi các giới hạn còn mở.

## 3C · Bàn tay và tương tác

Chủ dự án đã duyệt [3C](validation/queen-grip.md) theo [ADR-019](decisions/019-queen-grip.md). Mười thế tay, sáu đạo cụ hình học và hai tay nắm lưng ngai cố định là đối chứng cho các bài sau.

## 3D · Đi và xoay tại chỗ

Chủ dự án duyệt [3D](validation/queen-gait.md) theo [ADR-020](decisions/020-queen-gait.md), gồm đi 60 mm và hai lần xoay tại chỗ ±90° độc lập.

## 3E · Nâng, xoay và đặt ngai

Chủ dự án đã duyệt 3E theo [ADR-021](decisions/021-queen-lift.md). Bài thử dùng lại thế nắm mép 3C và bước xoay 3D trên cùng Master Rig. Ngai dẫn hai cổ tay khi nâng và đổi hướng. Đặt đế xuống sàn trước khi thả tay. Kiểm tra cả hai chiều xoay trên 20k và Master trong [báo cáo](validation/queen-lift.md). Chưa mở đòn tấn công hoặc phát hành game-ready.

## 3F · Đóng khung Hậu

[Bộ điều phối](../blender/tools/build.py) kiểm tra mã nhân vật và phiên bản cấu hình. [Lưu và mở lại cảnh](../blender/pipeline/export/authoring.py) và thao tác đọc tam giác thuộc phần dùng chung. [Ngai](../blender/props/throne.py) tự kiểm tra hình học, quan hệ cha con và vị trí điểm cầm sau khi Blender cập nhật cảnh. [Chuẩn bị Hậu](../blender/tools/rig_queen.py) và [kiểm tra rig](../blender/characters/queen/rig_checks.py) phụ thuộc hình thể đã duyệt. Phía web [dùng chung kiểm tra lớp, xương và kênh chuyển động](../web-preview/tests/samples.mjs) giữa các bài Hậu. Mỗi bài giữ kiểm tra tiếp xúc và góc xem riêng.

Theo [ADR-022](decisions/022-queen-sync.md), giữ nguyên các bài đã duyệt. Dùng [khóa 3B.5](../assets/characters/queen/runtime-3b5.json) và [sáu GLB đối chứng 3C–3E](../assets/characters/queen/studies.json). Quy trình [kiểm tra 3F](../README.md) và [biên bản](validation/queen-sync.md) chỉ áp dụng cho Hậu. Mốc tiếp theo cần chủ dự án mở riêng.

## Vua M2 · Bản hiển thị hiện hành

Theo [ADR-041](decisions/041-king-m2.md), dùng [khóa Vua M2](../assets/characters/king/runtime.json). Thư mục `assets/characters/king/` có `runtime.blend` và `textures/`. Trong `assets/animations/humanoid/king/`, dùng `manifest.json`, `model.glb` và sáu clip rời. 6C dùng thêm `stage.glb` cho đạo cụ. Thư mục con `20/` giữ nguyên model, manifest và Walk 6C trước khi áp dụng. Không dùng cảnh kiểm thử để tạo lại nguồn. [Lệnh kiểm](../README.md#king-m2).

## 4A · Kiểm toán và hình thể Vua

Theo [ADR-023](decisions/023-king-form.md), dùng [dáng đứng M3B](validation/king-form.md) và [cấu hình Vua](../assets/characters/king/character.json). `KingRoot` chứa chín lưới. Khi ẩn trang phục, giữ cơ thể liên tục đến tay, các ngón và hai đế giày, cùng tóc, râu và vương miện có thể ẩn riêng. Kiểm tra khoang áo, hai ống tay và gấu dưới trong Blender và Chrome. Kiếm, bao và ngai có gốc cục bộ riêng. Kiểm tra lắp kiếm trong bao bằng phép đặt lại về cụm ngồi. Đã duyệt hình thể lượt 6.

## 4B · Master Rig Vua

Theo [ADR-024](decisions/024-king-master.md), `ARM_King` thuộc `KingRoot`. Bản nghỉ giữ nguyên chín lưới 4A. Hệ điều khiển IK và ngón tay dùng chung với Hậu. Khớp, trọng số, phụ trợ vải và điểm gắn theo từng quân. [Kiểm tra 4B](validation/king-master.md) chỉ dùng tư thế tĩnh. Chủ dự án đã duyệt 4B.

## 4C · Kiểm chứng chuyển động Vua

Theo [ADR-026](decisions/026-king-seat.md), hình học ngai Vua được thay đồng bộ ở đạo cụ 4A và chuyển động 4C. Kiểm tra tiếp xúc hai tay, lưng và vạt choàng với ngai ở hai đầu bài `Posture`, kiểm tra nhả khi đứng lên và xem độ rủ dưới khuỷu khi tay khép vào.

Theo [ADR-025](decisions/025-king-motion.md), kiểm chứng trên một rig với tư thế nghỉ, vai, khuỷu, cổ tay, các ngón, đứng lên và ngồi xuống, đi một ô 60 mm, xoay tại chỗ ±90° và cầm chuôi kiếm trong bao. Dùng lại cách phối kênh, chuyển trọng tâm và giải bước của Hậu. Đầu ra [4C](validation/king-motion.md) là bản kiểm tra trong Blender và Chrome. Chủ dự án đã duyệt bản sửa 4C và mở 4D ngày 22/12/2026. Chưa phát hành game-ready.

## 4D · Ngân sách Vua và thử tải hai rig

Theo [ADR-027](decisions/027-king-runtime.md), đối chiếu ba bản Vua 12k, 16k và 20k với hình thể và chuyển động đã duyệt. Tính riêng kiếm, bao, ngai. Dùng Hậu 20k đúng [ADR-018](decisions/018-queen-runtime.md). Đo một Vua, hai rig, bàn 32 quân, nhiều quân nghỉ và đổi giữa nghỉ với vận động ở góc gần và xa. Theo dõi 60 FPS trên desktop, dự phòng 30 FPS và p95 tối đa 33,3 ms trên thiết bị yếu ở cấu hình phù hợp. Xem [kết quả và giới hạn](validation/king-runtime.md). Chủ dự án đã duyệt 4D, chốt [Vua 20k](../assets/characters/king/runtime-4d.json) và mở 4E ngày 22/12/2026. Giữ nguyên Master Rig 4B để làm chuyển động. 12k và 16k chỉ dùng đối chiếu.

## 4E · Kiến trúc dùng chung của Vua và Hậu

Theo [ADR-028](decisions/028-shared-pipeline.md), chỉ đưa vào `pipeline` các thao tác có cả hai nhân vật sử dụng. Giữ riêng hình thể, quy tắc mặc đồ, điểm tì và thông số điều khiển. Bảo toàn các khóa Vua 20k và Hậu 3F. Dựng và nhập lại GLB, kiểm tra đồng bộ Hậu, đối chiếu trong Blender và Chrome. Xem [biên bản 4E](validation/king-pipeline.md). Ngày 22/12/2026, chủ dự án đã duyệt 4E và mở 4F.

## 4F · Tổng kiểm tra và đóng khung hai nhân vật

Theo [ADR-029](decisions/029-humanoid.md), dựng độc lập Vua và Hậu từ nguồn đã khóa. Đối chiếu GLB, các điểm tì, ổn định qua nhiều tư thế và ngân sách hai rig. Tách thời gian máy khỏi thời gian làm thủ công. Ghi số thành phần dùng chung, phần riêng, các lần sửa có bằng chứng và giới hạn trong [biên bản 4F](validation/king-closure.md). Chủ dự án đã duyệt 4F tại `5832738` ngày 22/12/2026. Đóng giai đoạn 4 ở tag `stage-4-stable`.

## 5A–5E · Kiểm chứng quy trình chuyển động

Theo [ADR-030](decisions/030-motion-comparison.md), đối chiếu Rig 05 với Hậu Master và 20k theo pha và nhịp gốc, thử hai kiểu chống má khi ngồi trên cả hai bên và nối đứng, đi, xoay trên Hậu rồi Vua. Dùng bản thử riêng để đo tiếp xúc, dung lượng, công sức và độ ổn định. [Biên bản](validation/motion-comparison.md) ghi kết quả, giới hạn và mã băm. Chủ dự án đã duyệt toàn bộ 5A–5E ngày 22/12/2026. Đóng giai đoạn 5 ở tag `stage-5-stable`. Tại thời điểm đóng mốc, giai đoạn 6 chưa mở.

## Bước 0 · Đã đóng sau 5E

Ngày 22/12/2026, chủ dự án duyệt bản thử Vua 20k 1K với áo choàng mượt, giữ các ngoại lệ tiếp xúc hiện có cho Hậu trong phạm vi thử nghiệm. Khóa 4D và 3F vẫn có hiệu lực. Tại thời điểm đóng mốc, giai đoạn 6 chưa mở.

Trong Bước 0, chủ dự án đã chốt riêng việc chuẩn hóa cấu hình và mã Front, so ngữ nghĩa trong bản dựng QA và giữ SHA nghiêm ngặt khi phát hành. Đã thử tải clip rời của Vua và Hậu, trộn chuyển động và gắn hoặc nhả vật theo lệnh xác nhận. Đã đo A/B hậu xử lý và quân nghỉ, khoanh vùng tiếp xúc và thử riêng normal map Vua. Giữ nguyên bản đã duyệt. Thay đổi hình thể hoặc chuyển động cần phạm vi được giao riêng. Chưa triển khai luật cờ. Xem [ADR-031](decisions/031-technical-qa.md) và [biên bản](validation/step0.md).
