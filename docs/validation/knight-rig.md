# Mã cho M2 · Rig ngựa và kỵ sĩ

Ngày 26/12/2026, chủ dự án mở riêng rig Mã và kiểm tư thế, điểm tựa. Codex thực hiện và tự kiểm từ `3a58b6b`. Ngày 27/12/2026, chủ dự án duyệt hình thể hiện tại, rig, tư thế và điểm tựa. Chưa kiểm độc lập. Giới hạn ở phần Mã của ASSET-03, ASSET-07, ANIM-06, RISK-04 và T-19. Không có đòn, bước đi, vỡ hoặc diễn xuất mới cho cảnh d6e5.

## Xem và dựng lại

Dùng [lệnh README](../../README.md#mounted). Bản cục bộ nằm dưới `artifacts/knight-rig/mounted/`, ngoài Git. Nguồn M3B do chủ dự án cung cấp, dùng nội bộ, chi phí dịch vụ 0. Giữ nguyên các khóa Hậu, Vua và 6E. Cả hai mức đều dựng từ `m3b/centered/knight.blend`, SHA-256 `96177fd6fe0df7c7ec85498e84529405fd4544ab741d77b667026fd2eb7ae27c`. Kiểm dấu bằng `master()`. Đối chiếu *tài liệu thêm.md* §4.5, *tài liệu.md* §4.5, [ADR-028](../decisions/028-shared-pipeline.md) và [ADR-032](../decisions/032-animation-workflow.md).

- Mở `master.blend` để chỉnh FK và bốn đích IK, `preview.blend` để thử nhanh. Từ [mã dựng](../../blender/tools/rig_knight.py), mỗi mức dựng lại hình thể và gắn [rig](../../blender/characters/knight/rig.py) trước khi lưu. Giữ 12 lưới, tối đa bốn trọng số biến dạng mỗi đỉnh. Giữ các nhóm chọn vạt riêng.
- `KnightRoot` là xương gốc duy nhất. `HorseBody` mang cổ, đầu, đuôi, bốn chuỗi chân ngựa và yên. Mỗi chân ngựa có một đích `CTRL_Foot…` và hướng gập `CTRL_Pole…` dưới gốc. Tắt kéo giãn, móng lấy hướng từ đích. Đổi tư thế thân ngựa trong tầm chân, tránh kéo chân vượt tầm IK.
- `Saddle` mang yên, dây và bàn đạp. `Pelvis` theo yên, có nhánh thân, đầu, hai tay, hai chân riêng. Giáo theo tay phải, khiên theo tay trái. Tư thế nắm giữ cả khối bàn tay. Chân người giữ góc ngồi bằng FK. Muốn đổi góc hông hoặc đầu gối phải đặt lại bàn chân trên bệ. Chưa có khóa độc lập cho ngón hoặc IK tự bám bàn đạp khi nhấc người khỏi yên.
- `AN_Knight_SupportStudy` chạy tại chỗ 30 Hz từ F1 đến F91. F1 nghỉ, F31 hạ thân ngựa 0,48 mm và đổi hướng nhìn, F61 xoay ngược, F91 về nghỉ. Hai đầu cách nhau 3 giây. GLB có thời gian khóa đầu 1/30 giây và khóa cuối 91/30 giây. Trang xem quy đổi theo số khung Blender.
- Mở `index.html` để xoay, chuyển góc, ẩn từng lớp, bật xương hoặc phân màu. So **Móng và khớp chân**, **Hông và yên**, **Dưới giày**, **Tay nắm giáo**, **Tay nắm quai khiên**. Hai tốc độ phục vụ soi chuyển tiếp. Bản xem cận chưa có ngân sách game hoặc vật liệu sản xuất.

## Bằng chứng

[Kiểm Blender](../../blender/tools/check_knight_rig.py) mở lại từng cảnh. Đo dịch chuyển toàn bộ đỉnh cách sàn dưới 0,1 mm trên từng móng ở F1, 16, 31, 46, 61, 76 và 91. Tại ba dáng chính, kiểm giao mặt trên 66 cặp lưới. Mười điểm tì gồm yên với ngựa, hông với yên, hai đế với bàn đạp, bốn đầu dây và hai tay với vũ khí. Chấp nhận ép nhẹ ở đế và chỗ nắm, lồng dây ở ngàm, tiếp giáp ở hông, hai tay áo và giáp eo. Từng cặp có hộp bao tâm mặt trong `master-checks.json` và `preview-checks.json`. Đếm giao mặt không đo độ xuyên cực đại.

Bản thử đầu để cán giáo chạm dây bên phải khi hạ người. Chỉnh cổ tay phải để đổi góc cán trong lúc cẳng tay gập. Giữ nguyên khớp nắm. Kiểm lại cả hai chiều.

[Kiểm GLB](../../web-preview/scripts/knight-rig.mjs) đọc lại `mounted.glb` bằng Three.js, đối chiếu 39 xương ở bảy khung trên cả hai mức. Lấy hai đỉnh đại diện gần mỗi vùng tì, đo độ trượt trong hệ yên hoặc hệ vũ khí ở 181 thời điểm cách nhau nửa khung. Đây là phép thử trượt cục bộ. Giao mặt toàn vùng được kiểm riêng ở ba dáng chính. [Kiểm Chrome](../../web-preview/tests/knight-rig.mjs) lưu ảnh, lỗi và phiên bản trong `chrome/`.

## Kết quả tự kiểm

| Tệp | SHA-256 |
|---|---|
| `master.blend` | `b6f64281cfd09b15dc1f63db4d0f4723cefdc3990dd3c3f0758f342f5b9ee415` |
| `preview.blend` | `e2807388fc67a6c54219b2db872f5f479d987e35f9f6e66aa19c1546d34efabe` |
| `mounted.glb` | `dc192211c3a17c77a132ac671a23193b79db9d992b7bee8fa58a63be76b12b2e` |
| `index.html` | `c743abf3682dccd08881eef7695eddaa4cf84d6e6a84a3c1271c939448f55a4a` |

- Blender 5.3.0. Master 5.751.649 tam giác, bản xem 1.137.261. Sai lệch lớn nhất khi bật rig ở dáng nghỉ dưới 0,00009 mm. Móng dịch dưới 0,00008 mm trên các mẫu mặt sàn. Đủ 10/10 điểm tì trên cả hai mức. Nhập lại GLB kiểm thêm bảy khung trên, vẫn đủ điểm tì, không còn va giữa giáo và dây.
- Chrome 159, Three.js 0.187.0. Cả 12 lưới GLB trùng tọa độ góc tam giác với GLB tĩnh ở dáng gốc. Validator 0 lỗi và 0 cảnh báo. Sai lệch vị trí đầu xương so với Blender tối đa 0,000071 mm. Độ trượt lớn nhất của các mẫu tiếp xúc dưới 0,000016 mm, gốc móng dưới 0,000102 mm. Xem `validation.json`.
- So `blender.jpg` và `browser.jpg`, chính diện, nghiêng hai bên, chéo, sau, đáy và cận cảnh ở F1, F31, F61. Tay ôm giáo và quai khiên, đế nằm trên bệ, hông theo yên, móng giữ mặt bàn. Khi ẩn các lớp để xem thân và ngựa, dáng nghỉ được phục hồi. Viền chỗ tra tay áo còn thấy khi soi sát. Thử phát 1×, 0,5×, dừng, kéo khung, đổi lớp, hiện xương và đặt lại. 59 ảnh trong phép kiểm Chrome, gồm các khung chuyển tiếp. `poses.mp4` là bản xem thêm từ Blender Workbench, 600 × 600, 91 khung ở 30 Hz.
- Ruff, 28 ca Python, 8 ca Node, kiểm cú pháp JavaScript và kiểm diff đạt. Không thay pipeline dùng chung, không chạy lại 3F/4D. Không suy ra tầm gập ngoài ba dáng, hiệu năng toàn bàn, thăng bằng khi vượt quân hoặc nghiệm thu M2.

## Chốt và dọn ngày 27/12/2026

Đã chuyển 369 tệp thử và trung gian (972.937.308 byte) vào Thùng rác. Giữ nguồn, đối chứng r6b và bằng chứng của bản duyệt. Kiểm lại 273/273 tệp sau dọn. Hai danh sách cục bộ có SHA-256 như sau.

| Danh sách | Tệp | SHA-256 |
|---|---:|---|
| `artifacts/knight/approved.json` | 102 | `4ac5053b29405d1a1d1b6ce557f32a2e06cadd5464bd11e6b9312cf99faa62bc` |
| `artifacts/knight-rig/approved.json` | 171 | `f00867f9232014a37d39eb82ff85460aed3bd3dd1a6e808e5c2ec7cb80f98364` |
