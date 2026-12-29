# Sổ quyết định

Tra việc đang được giao ở [SPEC](../SPEC.md). Đọc nội dung cập nhật trong ADR và đối chiếu biên bản. Số ADR lớn hơn không tự thay mọi quyết định trước. Khi thay đổi, dùng mã kế tiếp, ghi ngày, người quyết định, phạm vi, lý do, phương án, điều khoản thay thế, hệ quả và cách kiểm chứng. Phân biệt đề xuất với quyết định đã duyệt.

## Phần còn hiệu lực từ kho trước

Tóm lược theo `docs/decisions/baseline.md` và `docs/SPEC.md` v0.1.1 ở commit `ab5e07a708d1846001c4b5a1366190a1779a32f6` của Wizard's Chess. Không nhập mã lab cũ. [Danh mục yêu cầu](../REQUIREMENTS.md) giữ mã gốc. [Thiết kế game](../GAME.md) giải thích các trường hợp có nhiều phiên bản.

| Mã | Quyết định và giới hạn |
|---|---|
| ADR-001 | Lab dùng Vite, Three.js và JavaScript. Sản phẩm sau lab dùng Vite, Three.js, React, R3F, TypeScript. Việc chọn thư viện khác có phạm vi riêng. |
| ADR-002 | Tượng chạm cổ nguyên bản theo tinh thần Lewis. Scan Hậu ngà nâu và Mã được cung cấp dùng đối chiếu lab nội bộ. Duyệt riêng hình thể, vật liệu và diễn xuất bản sản xuất. |
| ADR-003 | Wizard Chess Lab là tên nội bộ trước đây. Wizard’s Chessmen là kho hiện tại. Tên phát hành, thương mại hóa và quyền phân phối còn mở. |
| ADR-004 | Trong việc sản xuất đã giao, chủ dự án cho phép chọn Blender, Meshy qua MCP hoặc công cụ khác, dùng credit và thử lại theo nhu cầu, không đặt trần hay duyệt từng lượt. Ghi nguồn và chi phí thực. Phân biệt quyền này với mua gói, ký hợp đồng, chia sẻ dữ liệu ngoài phạm vi và mở mốc. |
| ADR-005 | Kiểu di chuyển, chiến đấu và tình huống từng quân cần duyệt theo mẫu. M1 duyệt Hậu và Mã trong proxy d6e5. Các bài sau trong kho này có phạm vi riêng. |
| ADR-006 | MVP tự hòa khi lặp ba lần hoặc sau 50 nước mỗi bên không đi Tốt và không ăn quân. Kiểm pat, thiếu vật chất và ưu tiên chiếu hết. Chưa chốt chế độ thi đấu. |
| ADR-007 | Windows, Chrome máy tính, tiếng Việt. Cấu hình tối thiểu chờ đo. |
| ADR-008 | Đo tải, bộ nhớ và hiệu năng cặp Hậu–Mã M2 rồi cả bàn M3 trước khi chốt ngân sách và ngưỡng LOD. |
| ADR-009 | Chủ dự án xem phác thảo rồi chốt phòng. Duyệt mục tiêu, phạm vi và cách chơi từng chế độ mở rộng riêng. |
| ADR-010 | Hậu nắm mép trên tựa lưng bằng hai tay, quét theo chiều kim đồng hồ nhìn từ trên. Đoạn lab M2 3,2 giây kết thúc đứng giữ ngai. Không kế thừa khung Impact 70 của proxy M1 cho clip khác. |

Ngày 17/12/2026 chốt ô 60 mm và Mã sâu khoảng 55 mm. [Kiểm toán](../validation/audit.md) ghi số đo nguồn. [ADR-044](044-board-motion.md) thay riêng kích thước ô trong ván sau r5.

## Quyết định trong kho này

| Phạm vi | Đọc theo công việc |
|---|---|
| Tỷ lệ A–B · [Đã chốt b7](../validation/scale-review.md) | [051 · Mốc Mã cho phòng tỷ lệ](051-scale-knight.md) |
| Tỷ lệ C · [Đã chốt c4](../validation/scale-bishop.md) | [052 · Mốc Tượng cho phòng tỷ lệ](052-scale-bishop.md) |
| Tỷ lệ D · [Đã chốt d4](../validation/scale-rook.md) | [053 · Mốc Xe cho phòng tỷ lệ](053-scale-rook.md) |
| Tỷ lệ E · [Đã chốt sáu quân](../validation/scale-balance.md) | [054 · Một bộ tỷ lệ cho cả hai phe](054-scale.md) |
| F · [Đã chốt f-r4](../validation/scale-runtime.md) | [056 · Khung máy, bóng đổ và biên bàn](056-scale-runtime.md) |
| Vua · [Đã chốt r11](../validation/king-lap.md) | [055 · Kiếm trong bao đặt trên đùi khi ngồi](055-king-lap.md) |
| M3.3C–D · [Đã chốt r1](../validation/m33cd.md) | [050 · Ghép đòn và mục tiêu trong ván](050-combat-pairs.md) |
| M3.3B · [Đã chốt r2 trong ván](../validation/m33b.md) | [049 · Tốt ăn Tốt và tiếng trượt dùng chung](049-pawn-combat-sound.md) |
| Tốt [M3.3A r2](../validation/m33a.md#chot) | [048 · Hình thể, vật liệu, cú giáng và mẫu vỡ](048-pawn.md) |
| Game M3.1 | [044 · R6b hiện hành, ô 70 mm, hướng và đường đi](044-board-motion.md) · [043 · Luật, góc nhìn và đối chiếu r5](043-game.md) |
| Mã | [039 · Ngân sách toàn cụm và vật liệu hai phe](039-knight-runtime.md) |
| Game [M3.2 r6](../validation/m32-r6.md#chot) | [047 · Tiếng va, hướng đón và khung chiến đấu](047-duel-presentation.md) · [046 · Đánh sát ô và xoay chiếu](046-near-and-check.md) · [045 · Ghép Hậu ăn Mã trên bàn 70 mm](045-game-combat.md) |
| Hậu M2 | [040 · Bề mặt và bản hiển thị Hậu](040-queen-m2.md) |
| Vua M2 | [041 · Bề mặt và tư thế đứng Vua](041-king-m2.md) |
| Cảnh M2 | [042 · Hậu ăn Mã từ b8 đến e5](042-m2.md) |
| Nguồn và nghỉ | [011 · Nền](011-foundation.md), [012 · So T/A](012-queen-bind-study.md), [013 · Cập nhật Front thay nền T](013-queen-master.md), [014 · Điểm tựa lịch sử](014-queen-support.md) |
| Hậu | [015 · Vận động](015-queen-motion.md), [016 · Ngai](016-throne.md), [017 · Ngồi đứng](017-queen-posture.md), [018 · 20k](018-queen-runtime.md), [019 · Tay](019-queen-grip.md), [020 · Đi xoay](020-queen-gait.md), [021 · Nâng](021-queen-lift.md), [022 · Đồng bộ](022-queen-sync.md) |
| Vua | [023 · Hình thể](023-king-form.md), [024 · Rig](024-king-master.md), [025 · Chuyển động](025-king-motion.md), [026 · Ngai](026-king-seat.md), [027 · 20k](027-king-runtime.md) |
| Hai nhân vật | [028 · Dùng chung](028-shared-pipeline.md), [029 · Đóng khung](029-humanoid.md), [030 · So chuyển động](030-motion-comparison.md), [031 · Bước 0](031-technical-qa.md) |
| Phương pháp | [032 · Sản xuất chuyển động kết hợp](032-animation-workflow.md), [033 · Chọn A01 và B02 cho Hậu](033-queen-motion-selection.md), [034 · Hai cạnh tựa ở 6E](034-queen-side-grip.md), [035 · Hai đầu mép trên từ r9](035-queen-upper-grip.md), [036 · Đổi thế nắm ở r10](036-queen-moving-grip.md), [037 · Giữ hai cạnh dọc từ r11](037-queen-locked-grip.md) |

## Kiểm tra xuất xứ khi cần

Hai tài liệu gốc và dấu SHA-256 nằm trong [hồ sơ nền](../validation/foundation.md). Trên máy ban đầu tra `$HOME/Downloads/tài liệu.md` (vận động, trang phục, nắm, QA) và `$HOME/Downloads/tài liệu thêm.md` (phân lớp, kiến trúc và giai đoạn 0–5). Bổ sung `tài liệu 2.md` §IV–VII về Vua và hướng sau đó, SHA-256 `bd67233ba31197bc26dc02e937501a69d303a58bf80354621af43659d5bc2ef0`. Đề xuất lịch sử có thể đã được thay thế.

Để đối chiếu bản gốc tại máy còn kho cũ, chạy chỉ đọc từ PowerShell.

~~~powershell
$archive = "D:\Wizard's Chess"
$rev = 'ab5e07a708d1846001c4b5a1366190a1779a32f6'
git -C $archive show "${rev}:docs/SPEC.md"
git -C $archive show "${rev}:docs/decisions/baseline.md"
~~~

Không nối remote, thay đổi kho cũ hay chạy hướng dẫn lab cũ trong kho mới.

## Camera chiến đấu từ 6E

Áp dụng [ADR-038 · Ba mức trình diễn và ba tầng xử lý che khuất](038-combat-camera.md). Kiểm cung đánh riêng với tầm nhìn.
