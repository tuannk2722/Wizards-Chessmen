# ADR-039 · Ngân sách cụm Mã và vật liệu hai phe

Ngày 27/12/2026. Chủ dự án mở phần đóng gói runtime và vật liệu sản xuất của Mã M2. Chủ dự án duyệt và yêu cầu áp dụng **48.000 tam giác cho toàn cụm** làm chuẩn runtime M2 theo [phép đo](../validation/knight-runtime.md). Khóa bản r6 với hai phe Ivory và Crimson. Áp dụng ADR-008 trong phạm vi thử tải hiện có. Giữ [ADR-018](018-queen-runtime.md), [ADR-027](027-king-runtime.md), [ADR-032](032-animation-workflow.md) và các khóa trước đó.

## Căn cứ

- Hậu và Vua 20k tính đạo cụ riêng. Mã gồm cả ngựa, kỵ sĩ, các lớp giáp, yên, bàn đạp, dây, giáo và khiên. Đo ba mức 24/36/48k, mỗi mức có atlas riêng và cùng sáu clip. 24k nhẹ nhất nhưng góc mũ, mép áo và sống yên kém tròn khi soi gần.
- Từ 36k lên 48k tăng 676.160 byte. Khoảng cách p99 tới bề mặt yên giảm từ 0,0764 xuống 0,0576 mm, giáo từ 0,0613 xuống 0,0407 mm. Ngựa và kỵ sĩ đều dưới 0,030 mm ở p99. Giữ phần lưới tăng thêm cho cảnh cận vì cả cặp và bàn thử đạt p95 dưới 33,3 ms trên máy đo. Pháp tuyến giữ được nét chạm bên trong đường bao, không phục hồi được biên hình đã mất.
- Dùng một GLB 7.996.864 byte. Hai vật liệu dùng cùng ba ảnh. Ivory mặc định, Crimson qua `KHR_materials_variants`. Tông đỏ thẫm lấy từ hệ số màu tuyến tính (0,41, 0,048, 0,074) trên nền ngà. Dùng độ cong và vân khoáng trong tọa độ nghỉ để mô tả mòn, không phủ kim loại. Dấu và số tam giác ở [hồ sơ đã duyệt](../../assets/characters/knight/runtime.json).

## Cách dựng và hệ quả

1. Dựng lại Master r12 từ hai nguồn khóa. Giữ mốc gốc, 12 mesh, 42 xương biến dạng, bốn ảnh hưởng tối đa và sáu Action 30 Hz. Giảm lưới ở tư thế gắn xương. Giữ nguyên hai dây 140 tam giác mỗi bên và dành 3.000 tam giác cho khiên ở cả ba mức. Bỏ nhóm chọn ngoài xương trên bản giảm. Không thay hình thể gốc hay sửa theo clip.
2. Trải UV chung, kiểm giao, chiếu điểm gần nhất từ đúng lớp Master, nội suy pháp tuyến trong cơ sở tiếp tuyến của lưới hiển thị. Giữ dữ liệu nguồn tại máy. Dựng và kiểm theo [README](../../README.md#knight-runtime). Nếu đổi hình thể hoặc trọng số, phải đánh giá lại mốc tì, đường bao và bản bake.
3. Khi thử tải toàn bàn, dùng một Mã chuyển động và ghép ba Mã nghỉ ở K01 F0 thành một lệnh instancing cho lượt màu. Bảo toàn UV, pháp tuyến, tiếp tuyến và màu phe. Đo riêng bốn rig. Giữ mức Thấp khi cần giảm chi phí bóng và độ phân giải. Kết quả này chưa đặt ngưỡng chuyển LOD tự động hay cấu hình tối thiểu cho M3.
4. Mặc định chỉ dựng 48k. Dọn bản thử 24k, 36k và các lượt trung gian sau khi lưu kết quả đo. Có thể tái tạo đối chứng bằng chế độ compare. Có thể quay về quy trình r12 nguyên vẹn. Không công bố quyền phát hành, mở vỡ, đòn d6e5 hay chuyển game-ready.
