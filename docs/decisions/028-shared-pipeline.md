# ADR-028 · Phần dùng chung của Vua và Hậu

Ngày 22/12/2026, chủ dự án duyệt [4D](027-king-runtime.md), chọn Vua 20k và mở 4E theo *tài liệu 2.md* §IV. Giữ [Front và khóa Hậu 3F](022-queen-sync.md), [hình thể Vua](023-king-form.md), [rig](024-king-master.md) và [các điểm tì 4C](026-king-seat.md). Phạm vi gồm mã dựng, kiểm tra và xuất bản thử.

## Quyết định

Mỗi hàm dùng chung dưới [pipeline](../../blender/pipeline) phục vụ cả hai nhân vật. Công cụ trong `tools` chọn nguồn, cấu hình, thứ tự thao tác và đích xuất. Từng nhân vật cung cấp dữ liệu riêng từ `characters`. Mã dùng chung không nhập ngược mã nhân vật.

| Công đoạn | Dùng chung | Giữ riêng |
| --- | --- | --- |
| Xương | [humanoid.py](../../blender/pipeline/rigging/humanoid.py) nối đùi, cẳng chân và bàn chân. Mỗi tay có năm chuỗi, ba đốt mỗi ngón. | Tọa độ, đơn vị tại đầu vào, chiều trục, bán kính và xương điều khiển. Gốc ngón của Vua theo `Hand`, Hậu theo `CTRL_Hand`. |
| Bàn tay | [skin.py](../../blender/pipeline/rigging/skin.py) chia phần ảnh hưởng sẵn có của lòng bàn tay cho ba đốt. `hand_channels` đọc 33 giá trị theo thứ tự XYZ cho ngón cái và XY cho bốn ngón còn lại. | Hậu xác định đốt qua thuộc tính `Digit` và `Arc`. Vua dùng khoảng cách đến trục ngón. Cách lật bên, đường đi, góc nắm, tiếp xúc và thời điểm nhả ở từng nhân vật. |
| Kiểm tra rig | [limbs.py](../../blender/pipeline/validation/limbs.py) kiểm tra ràng buộc, driver, liên kết lưới, trọng số và chuyển động tương đối của cổ tay áo, gốc ngón khi thử IK. | Dấu khóa, sai số, điểm tì và các phép thử sau khi nhả điều khiển. |
| Giảm lưới | [reduction.py](../../blender/pipeline/geometry/reduction.py) giảm trước biến dạng, chuẩn hóa tối đa bốn trọng số và kiểm tra mỗi cạnh có hai mặt kề. | Ngân sách từng lớp, ngưỡng đế giày, lưới vải có bề dày và cách dựng mí. Hậu có bản đồ pháp tuyến thử. Vua có ba đạo cụ tính riêng. |
| GLB | [motion.py](../../blender/pipeline/export/motion.py) xác minh armature trước khi tháo cha trên bản xuất. Lấy mẫu theo khung và chỉ xuất xương biến dạng. | Hậu xuất tiếp tuyến, giữ kênh chưa tối ưu. Vua tối ưu hoạt ảnh. Mỗi bên tự chọn đạo cụ, xử lý biến dạng vải và kiểm tra nhập lại. |
| Đối chứng | [runtime.py](../../blender/pipeline/validation/runtime.py) đối chiếu mức, dấu hình thể, số tam giác, tập tệp và SHA-256 trước khi thay bản thử 20k. | [Hậu](../../assets/characters/queen/runtime-3b5.json) có ba GLB và một PNG. [Vua](../../assets/characters/king/runtime-4d.json) có một GLB, chín lớp và bảng riêng cho kiếm, bao, ngai. |

## Hệ quả

- Vẫn dùng các phần điều khiển FK/IK, pha chuyển động và giải bước đã chia sẻ từ 4B–4C. Mẫu vải, vị trí cầm và hình học hai ngai khác nhau nên tiếp tục tách riêng. Chưa thêm thư mục cho chức năng dự kiến.
- Dựng Vua 20k trong thư mục tạm có thư mục con `20` để giữ tên cảnh và hoạt ảnh `King_4D_20`. Trình xem chuyển động và trang thử tải cùng kiểm tra GLB với khóa 4D và đếm tam giác trực tiếp. Báo cáo cục bộ không có quyền thay khóa.
- Phải dựng lại báo cáo phụ thuộc vào `standing.py` khi mã này đổi. Lệnh `rig_queen.py -- --catalog` xuất lại ba bản tĩnh từ model và cảnh ngồi đã có. Khi thay hình thể hay rig phải chạy lại quy trình dựng tương ứng trong [README](../../README.md).
- Giữ các tệp BLEND nguồn và rig đã duyệt. Kết quả trong `validation/latest` và `artifacts` chỉ phục vụ kiểm tra. Xem [bằng chứng 4E](../validation/king-pipeline.md). Mốc 4F cần chủ dự án mở riêng.
