# Đặc tả làm việc · Wizard's Chessmen

Phạm vi lần dựng đầu do chủ dự án chốt trong [ADR-011](decisions/011-foundation.md). Dự án giữ định hướng quân cờ chạm cổ có sức nặng của Wizard Chess Lab. Mọi quyết định sản phẩm chưa thay đổi tra theo `docs/SPEC.md` v0.1.1 và `docs/decisions/baseline.md` tại commit cũ `ab5e07a`. Đây là bản áp dụng cho phần nền nhân vật. Các đường dẫn thử nghiệm và lệnh lab cũ không còn áp dụng.

## Ranh giới sản xuất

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

Cấu trúc bám *tài liệu thêm.md* §10–12. Thư mục chỉ xuất hiện khi có dữ liệu hoặc mã thực. Registry `PREPARERS` trỏ tới bước chuẩn bị riêng của Hậu. Trình xem đọc danh mục từ manifest. Khi có quân thứ hai, thêm cấu hình và bước chuẩn bị theo loại cơ thể, dùng lại kiểm tra và trình xem. Hiện mới kiểm chứng một quân.

## Hợp đồng hình học và kiểm tra

- Kế thừa SPEC cũ §6.1–6.6, §7, §10–12. Blender dùng mét, Z hướng lên, nhìn về −Y. Ô 60 mm theo quyết định ngày 17/12. glTF dùng mét, Y hướng lên, +Z hướng trước. Trình xem không xoay bù. Giữ nguyên tâm của tư thế trên bàn qua các tư thế. Dáng dang tay không phải tư thế chiếm ô.
- Mỗi nhân vật có một gốc chuyển động dạng `QueenRoot`. Cơ thể, trang phục và đạo cụ theo [danh mục](../assets/sources/parts.json). Giữ ngón liền với tay, vương miện liền với đầu. Hai ống tay riêng, váy giữ nếp. `COL_Anatomy` chỉ chứa mốc định vị. Lớp proxy va chạm sẽ bổ sung khi kiểm tra biến dạng.
- `ThroneRoot` mang `ThroneMesh`, `Grip_L`, `Grip_R`. Hai mốc cục bộ lấy từ Rig 05 đã kiểm tra SHA-256 rồi ghi bằng mm vào [prop.json](../assets/props/throne/prop.json). Hệ thống kiểm tra khoảng cách tới bề mặt trong 0,01 mm. Tương lai ngai dẫn hai tay qua IK. Chỉ xác định `ImpactSocket` khi có mặt va chạm đã kiểm chứng.
- [character.json](../assets/characters/queen/character.json) phiên bản 1 xác định nguồn, ánh xạ mesh, biên hở dự kiến và số tam giác. Pipeline kiểm tra từng mã băm đầu vào, khóa hình học tĩnh, kiểm tra giao tam giác, nhập lại GLB và kiểm tra UV. Validator kiểm tra GLB, node, cấu trúc cha con, ảnh nhúng, số tam giác và mã băm. Trình xem đo lại kích thước và mặt đất sau đổi trục.
- Vite + Three.js + JavaScript phục vụ lab theo ADR-001. React, R3F và TypeScript vẫn dành cho sản phẩm sau lab. Khi tích hợp game, luật cờ quyết định trạng thái. Diễn xuất chỉ đọc giao dịch hợp lệ, không thay kết quả.
- Chưa nghiệm thu mỹ thuật, phát hành, hiệu năng toàn bàn hay quyền phân phối. Hình, clip nghiên cứu, dữ liệu lớn và bí mật nằm ngoài Git. Tài sản mới cần hồ sơ nguồn, phiên bản, chi phí thực tế, người duyệt và mã băm theo SPEC cũ §6.6.

## Thử tư thế gắn xương

Theo [ADR-012](decisions/012-queen-bind-study.md), thử hai nền T và A cho Hậu. Cấu hình khớp và trọng số dùng chung thuộc `blender/characters/queen/binding.py`, bài thử thuộc `bind_study.py`. Đo hình học dùng chung ở `blender/pipeline/validation/bind.py`. Lệnh `study_queen.py` đọc model đã chuẩn hóa và nguồn đã kiểm tra. Trang so sánh trong `web-preview/study` chỉ dùng cho QA. Các bước kiểm tra có thể đọc lại đầu ra cùng lần thử trong `validation/latest/queen-bind`. Không đưa chúng vào danh mục sản xuất.

## Master Rig Hậu

Theo [ADR-013](decisions/013-queen-master.md), dùng T đã sửa làm tư thế gắn xương. Lệnh `rig_queen.py` kiểm tra `model.blend` với nguồn 04 và mốc giải phẫu, sửa bản trong bộ nhớ rồi dựng `rig.blend`. `characters/queen/shoulder.py` xử lý lưới cục bộ và đường ráp. `characters/queen/master.py` định nghĩa điều khiển riêng. Dùng `pipeline/rigging` cho khung xương, IK/FK và trọng số, `pipeline/clothing/queen.py` cho hình dạng trang phục theo khớp. Mở lại tệp và kiểm tra bằng `pipeline/validation/queen_rig.py`. [Báo cáo mới](validation/queen-master.md) thay cho kết luận của lần thử đầu.

Theo [ADR-014](decisions/014-queen-support.md), `characters/queen/support.py` đặt tay trên mặt đỡ và tạo hiệu chỉnh nếp ngồi, độ ép từng ống tay. `seated.blend` là cảnh chỉnh sửa dựng lại từ Master Rig cùng ngai. `preview_support.py` xuất riêng hình học sau biến dạng cho kiểm tra tĩnh bằng trình xem chung. Dáng ngồi của trang so sánh T/A vẫn là bài thử khớp không kèm ngai.

## Kiểm tra vận động Hậu · 3A

Theo [ADR-015](decisions/015-queen-motion.md), `characters/queen/mobility.py` mô tả dáng đứng và bài thử bằng các điều khiển của Master Rig. `motion_queen.py` ghi và kiểm tra cảnh thử, `export_motion.py` kiểm tra bản bake. Tệp trong `validation/latest/queen-motion` chỉ phục vụ đối chiếu cùng lần chạy. Xem [phạm vi và giới hạn](validation/queen-motion.md).

## Chuyển tư thế Hậu · 3B

Ngai dùng mặt chân đế mới theo [ADR-016](decisions/016-throne.md). Mã hoàn thiện đạo cụ ở `blender/props/throne.py`. Ngai tĩnh, bản ngồi có rig và bản thử chuyển động phải dùng cùng hình học. Kiểm tra lại điểm cầm mỗi lần dựng.

Theo [ADR-017](decisions/017-queen-posture.md), `pipeline/animation/planar.py` giải khớp chân trên mặt phẳng. `characters/queen/posture.py` đặt nhịp, bước và điều khiển trang phục của Hậu. `posture_queen.py` đọc rig, cảnh ngồi và ngai. Bản bake 3B giữ cả chuyển động xương và hiệu chỉnh hình dạng. [Bài kiểm tra](validation/queen-posture.md) nằm riêng ở `validation/latest/queen-posture`.

## Các bước sau mốc hiện tại

1. Giữ quy ước `Root/Pelvis/Spine/Chest/Neck/Head`, hậu tố `_L`, `_R`, từng đốt `Thumb_01_L`… Khi xuất bản chuyển động, tách xương điều khiển và xương xuất, kiểm tra bản bake.
2. Trên đúng Master Rig, kiểm tra đứng, ngồi, chuyển hai chiều, cúi, xoay thân, nâng tay, gập khuỷu, xoay cổ tay, thả tay, mở và nắm, cầm vật nhỏ và lớn, nắm mép ngai, bước và quay tại chỗ. Kiểm tra riêng đầu, vai, hông, gối, gót, chân trụ, nâng và đặt ngai. Thử có và không có áo ở tốc độ thường và chậm, năm góc. Lưu lỗi thành ca hồi quy.
3. Thử tái sử dụng trên Vua ngay khi Hậu vận hành ổn. Đo dáng đứng, bước, tay áo, bàn tay, dung lượng, thời gian và số lần sửa so với Rig 05. Không lấy dữ liệu bản tĩnh thay cho so sánh chuyển động.
4. So sánh cùng bài đi bộ và đứng lên bằng thư viện, mocap video, hỗ trợ vật lý và keyframe. Chấm tự nhiên, phù hợp, thời gian làm, thời gian sửa, khả năng tái sử dụng và dung lượng. Chưa chốt dịch vụ hay Rigify.
5. Chỉ khi có clip mới mở `assets/animations/{humanoid,quadruped,rigid}`, `pipeline/animation` và `animation.blend`. Tổ chức thư viện theo Locomotion, Posture, Hands, Interaction, Combat. Ghép đòn đặc trưng sau kiểm tra, bake trước khi xuất, kiểm tra cả Blender và Three.js. Không tạo chuỗi Rig 02 → 05, không lấy kết quả QA làm nguồn.
