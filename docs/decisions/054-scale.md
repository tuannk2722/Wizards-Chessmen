# ADR-054 · Một bộ tỷ lệ cho cả hai phe

Ngày 29/12/2026, chủ dự án chốt trực tiếp sáu giá trị trên [ảnh bảng tỷ lệ](../../artifacts/scale-review/e-approved/selection.png) sau khi xem phòng E. Áp dụng §9–13 của `Downloads/plan.md`. Phạm vi VIS-02–04, VIS-06 và CAM-01 trong [biên bản E](../validation/scale-balance.md).

## Quyết định

[Khóa E](../../assets/scale.json) là nguồn tỷ lệ dùng chung. Nhân đều ba trục của cả cụm quanh gốc nghỉ trên ô 70 mm. Giữ nguyên phía đối chứng M3.3C–D r1.

| Quân | Mẫu ở 100% | Tỷ lệ chốt |
|---|---|---:|
| Tốt | r1 | 100% |
| Mã | b7 sau khi nạp | 102% |
| Tượng | c4 | 100% |
| Xe | d4 | 100% |
| Hậu | r1, có ngai | 94% |
| Vua | r1, có ngai | 95% |

Mã b7 đã có thay đổi hình thể trong nguồn. Bộ nạp nhân 0,87 trước khi áp dụng 1,02. Không nhân lại phần đã có trong b7. Hậu và Vua giữ nguyên hệ số cả khi ngồi, đứng lên, đứng thẳng và ngồi xuống. Ngai giữ vị trí theo cụm nghỉ. Cùng quy tắc cho Ivory và Crimson.

## Kế thừa và giới hạn

Quyết định này thay mức thanh mặc định trong [ADR-051](051-scale-knight.md), [052](052-scale-bishop.md) và [053](053-scale-rook.md) khi dùng cả bộ từ E. Giữ nguyên GLB, cảnh, điều khiển và số đo nguồn của từng mốc. Ba phương án E1–E3 và thanh 100% của D chỉ dùng đối chiếu.

[Lệnh kế thừa](../../README.md#scale-balance) mở phòng mới đúng bộ đã duyệt. Tùy chỉnh trong phiên không sửa khóa. Kiểm bằng `--verify`, đối chiếu ảnh, đo cả chu kỳ trong Blender và Chrome. Khi F được mở, áp dụng cùng hệ số cho các trạng thái trong ván, kiểm lại đường bao, tiếp xúc, camera, phong cấp và mảnh vỡ. Chưa thay ván r1 hoặc mở F.
