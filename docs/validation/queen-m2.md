# Hậu M2 · Áp dụng bản r2 đã duyệt

Ngày 27/12/2026 trên nền `3e06f17`. Chủ dự án duyệt Hậu r2 của [VIS-03](royal-m2.md), yêu cầu thay trực tiếp, kiểm đồng bộ rồi mới dọn bản tạm. Vua giữ nguyên để chỉnh sau. [ADR-040](../decisions/040-queen-m2.md) · [Lệnh dựng và kiểm](../../README.md#queen-m2).

## Bản đang dùng

| Thành phần | Kết quả |
|---|---|
| [Khóa M2](../../assets/characters/queen/runtime.json) | 47.522 tam giác, tám lớp, 62 xương. Normal tiếp tuyến 2K, màu và nhám 1K, Ivory và Crimson. |
| `assets/characters/queen/` | `runtime.blend` trùng `preview.blend` r2, cả bốn ảnh gồm pháp tuyến ngai đã đóng gói, không liên kết thư viện ngoài. Ba ảnh Hậu trong `textures/`. Giữ nguyên nguồn và Master 6C. |
| `assets/animations/humanoid/queen/` | Thay `manifest.json` và `model.glb` tại chỗ. GLB 6.229.872 byte có SHA-256 `35c4b92c3edc8fe820bf2d891963a222073c2b93e3f4f38a88e27e7ba8bb5057`, trùng r2. Giữ nguyên 16 clip, thứ tự xương, ma trận gắn ngược và tên morph. |
| Ngai | Xuất `throne.glb` từ nguồn đạo cụ. Đối chiếu toàn bộ thuộc tính đỉnh và chỉ số với ngai 6C, 6.900 tam giác. Gắn một lần vào `ThroneRoot`. Cả hai GLB qua glTF Validator với 0 lỗi và 0 cảnh báo. |
| Đối chứng | [Khóa 3B.5](../../assets/characters/queen/runtime-3b5.json) trùng từng byte với khóa cũ trong Git. `model-20.glb` và `manifest-20.json` giữ dữ liệu Hậu 6C trước khi thay. Không ghi lại kết quả lịch sử r2, r12 hay combat2. |

## Kiểm chứng

- **6C** tại `artifacts/6c/m2/web-1798342166152/`. Kiểm cả hai vật liệu trên tám lớp. So 1.274 khung cục bộ của 16 clip với tọa độ Blender 6C r2. Sai khác lớn nhất 0,000058 mm, độ trượt lớn nhất 0,01003 mm. Chạy SeatedCheek, Walk, LiftLeft hai chiều ở 1× và 0,25×. Hai phim Hậu M2 có 121 và 125 khung. Kiểm lại Hậu 20k, Vua Walk và nhánh thiếu dữ liệu.
- **6D** tại `artifacts/6d/queen-m2/chrome-1798342225084/`. Cả hai quân qua 56 lộ trình mỗi quân. Hậu trượt chân tối đa 0,260 mm, lệch mối nối 0,000040 mm, trượt tay dưới 0,011 mm, khoảng rời hai tay sau nhả trên 14,9 mm. Xem `review.jpg` ở sáu góc, toàn thân, chân, tay nắm và nhả. Ở các mẫu đã xem, tay giữ mép khi xoay, ngai ở lại sau nhả. Kiểm mất clip, phát dừng, đổi vật liệu. Ba tệp trang chạy trực tiếp khớp ngoại tuyến. Lần đầu chạy đồng thời nhiều bài, p95 cận chuyển động 49,7 ms. Đo lại riêng đạt 17,0–17,6 ms cho bốn trường hợp Hậu.
- **6E** tại `artifacts/6e/m2/`. Blender dựng lại từ Hậu M2. So toàn bộ thuộc tính đỉnh, chỉ số, ba ảnh và hai vật liệu với GLB đã duyệt. Blender từng tính lại tiếp tuyến Body lệch khoảng 0,0001. Bước xuất hiện dùng cơ sở tiếp tuyến đã bake. Thời gian và giá trị 197 kênh trùng r12. Chạm F94,224, mốc F95. Chrome đo trượt cổ tay tối đa 0,101 mm, xoay 0,140°. Xem `chrome/hands054.jpg`, góc chéo F89, 94, 95, 96 và ngược F114. Tay ôm hai cạnh, ngai chạm mục tiêu rồi mục tiêu đổ. Kiểm trang camera `artifacts/6e/combat-live/` ở các tình huống nâng góc, tránh, làm mờ, chặn và phục hồi.
- **Hậu và Mã** tại `artifacts/knight-runtime/queen-m2/48/metrics/`. Hậu Crimson phát StandUp, Mã 48k phát K02. Hậu Ivory phía đối diện giữ tư thế đầu với rig. Cặp đạt 56,95 FPS trung bình, bàn thử 59,04 FPS, p95 đều 17,1 ms. Lượt 240 khung mỗi cấu hình, có khung lẻ 116,6 ms ở cảnh cặp. Đây là phép thử tải trên máy hiện tại. Chưa chạy lại soak dài.
- **Hồi quy** qua `--check-sync`, `--check-studies`, `queen:check` gồm 8 kiểm thử Node và các bài Chrome 3F, `queen:m2`, khóa Mã, Ruff và 28 bài Python. Đối chiếu 1.373 tệp trước dọn, chỉ ba tệp cũ thay đổi là khóa hiển thị Hậu, manifest và GLB Hậu. Vua 4D, dữ liệu Vua 6C và Vua thử r2 khớp trước khi áp dụng.

## Dọn sau khi đồng bộ

Đã chuyển 726 tệp tạm (242.457.052 byte) vào Thùng rác sau khi kiểm đường dẫn và nguồn gốc. Gồm mẫu bake, hai BLEND trung gian của Hậu, nhật ký lỗi đầu tiên, ảnh ghép tạm và các lượt 6C, 6E, camera đã thay thế. Danh sách và SHA-256 lưu trong `artifacts/queen-m2/cleanup.json`. Không dọn thư mục theo danh sách Git bỏ qua.

## Giới hạn và lưu trữ

Giữ nguyên gờ chéo trên váy Crimson F90 và hiện tượng răng cưa khi phóng lớn đã ghi ở [r2](royal-m2.md). Không kiểm bằng mắt mọi khung ở mọi tốc độ hoặc dựng sạch lại hai Master. Đòn thử vẫn dùng mục tiêu khối. Chưa nghiệm thu toàn M2 hay phát hành. Blender 5.3.0, Node 24.22.3, Three.js 0.187.0, Chrome 159.0.8154.113. Nguồn cục bộ, 0 credit. Các tệp nhị phân và bằng chứng nằm ngoài Git. Giữ gói đã duyệt, trang duyệt chung và đầy đủ dữ liệu Vua.
