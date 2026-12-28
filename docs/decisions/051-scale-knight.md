# ADR-051 · Mã b7 làm mốc cho phòng tỷ lệ

Ngày 28/12/2026, chủ dự án duyệt hình thể và tư thế Mã b7, chốt A–B và chọn giữ nguyên ván M3.3C–D r1. Áp dụng cho VIS-02–04, ANIM-04–05, CAM-01 trong [phòng tỷ lệ](../validation/scale-review.md).

## Quyết định

Dùng [khóa b7](../../assets/characters/knight/scale.json) làm đầu vào khi so các quân tiếp theo. Cảnh và GLB đã duyệt ở `artifacts/scale-review/b7/`. Hai phe dùng cùng hình học, tư thế K01 F0 và chuyển tiếp sang K03. Giữ hướng +Z, tâm hộp bao trên mặt bàn, đáy móng ở mặt ô. Hệ số tăng 10% đã áp dụng trong nguồn b7. Dùng hệ số nạp 0,87 trên ô 70 mm, thanh Mã ở 100%.

Giữ nguyên phía đối chứng từ [r1](../../assets/m33cd.json). Bản sau dùng b7 cho cả hàng quân, từng cặp, hai phe, các thế bàn và chuyển tiếp. Tạo lượt riêng bằng [lệnh kế thừa](../../README.md#scale-review) để tránh ghi đè và sai khác khi xuất lại từ Blender. Kiểm khóa và mở lại trong Chrome trước mỗi lượt.

## Giới hạn

Phương án thay ngay Mã trong ván kéo theo thay đường bao, tiếp xúc và mảnh vỡ. Chủ dự án giữ việc cân đối sáu quân và đồng bộ ván cho E–F. Quyết định này thay các lượt thử Mã trong phòng tỷ lệ. Các ADR-039, 044–050 và khóa ván vẫn có hiệu lực trong phạm vi cũ. Chưa mở giai đoạn tiếp theo.
