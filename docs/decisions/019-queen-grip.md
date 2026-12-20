# ADR-019 · Hậu 3C, bàn tay và tương tác

Chủ dự án đã duyệt bản sau chỉnh cầu, hộp và trụ nhỏ, mở [3D](020-queen-gait.md). Giữ nguyên bài ngai cố định.

Ngày 20/12/2026, chủ dự án duyệt kế hoạch thử bàn tay và cầm nắm trên Hậu mới. Áp dụng *tài liệu.md* §6, §9–11, *tài liệu thêm.md* §16–17, ADR-013, 015, 016, 017 và 018. Phạm vi lần này kết thúc ở động tác nắm rồi nhả ngai đứng yên. Cần duyệt riêng trước khi dùng bài này để bước, nâng hoặc diễn đòn.

## Quyết định

- Dựng từ `assets/characters/queen/model.blend`, dùng `posture_queen.bind` và `master.extend`. Tái tạo 20k bằng cùng bước chuẩn bị 3B.5, kiểm tra lại hình thể, tam giác từng lớp và normal map. Không lấy tư thế tay từ Rig 05 hoặc bài nắm đồng loạt của 3A. Ngai và hai mốc lấy từ bản đã kiểm tra theo ADR-016.
- `blender/characters/queen/grip.py` mô tả mười thế tay ở hệ tọa độ Front. Ba khớp ngón cái có góc XYZ độc lập để phân bố động tác đối ngón dọc theo ngón. Mỗi ngón còn lại có thời điểm khép và nhả riêng. `pose_at` cho phép điều chỉnh mức nắm từ 0 đến 1 khi dựng bài. Điều chỉnh đường đi ngón trỏ khi kẹp vật nhỏ. Giữ một hệ trọng số và một bộ xương biến dạng cho tất cả các bài trên từng mức lưới.
- Theo ba ảnh nắm lưng ghế, căn cổ tay trước khi chạm. Đặt ngón cái bên phía Hậu, bốn ngón vòng qua mép và rủ gần song song ở phía kia. Dùng góc riêng ở từng đốt để bù hướng xòe và chiều dài khác nhau. Kiểm tra độ dài xương, tỉ lệ vật và biến dạng da từng ngón trong suốt chu kỳ. Giữ nguyên hình thể, kích thước vật và các khóa 3B.5.
- Với vật nhỏ, dùng thế kẹp giữa hai đệm ngón cái và trỏ. Đặt hai điểm tì đối diện qua tâm cầu hoặc trên hai mặt đối diện của hộp. Xoay hộp quanh trục dọc 53° so với hệ bàn tay để đưa mặt phẳng vào giữa hai đệm. Ba ngón còn lại co tự nhiên và tránh vật. Trụ nhỏ cần tì vào lòng bàn tay, ngón cái đối diện với bốn ngón cuốn quanh trụ. Giữ nguyên kích thước. Dùng chung thế Pinch, Precision và Power giữa bài tay tự do và các bài có vật. Căn hướng cổ tay trước khi tiến tới để ngón cái không quét qua vật.
- Kiểm tra riêng từng vùng tay trong hệ tọa độ vật trên cả hai mức lưới. Kiểm tra tiếp xúc tổng thể Body/Probe từng cho phép cả hai ngón nằm cùng phía. Khi giữ và chuyển vật, cần đồng thời đúng vùng tiếp xúc và đúng phía. Giữ kiểm tra giao tam giác để phát hiện vải hoặc bộ phận khác vướng vật.
- Dùng IK hai đoạn có đích khuỷu. Sau khi chuyển từ FK sang IK, chia một phần góc sấp cho cẳng tay quanh trục dọc. Cổ tay vẫn theo đích và ống tay được bù xoắn. Ràng buộc Pronation thuộc cảnh diễn tập 3C, không sửa tệp rig gốc. Không thêm xương xuất.
- Với vật thử, vị trí vật dẫn đích cổ tay qua độ lệch cục bộ. Với ngai, giữ chân đế trên sàn và dịch gốc đến Y = −40 mm. Mốc Grip nằm trên mặt tựa, thấp hơn đỉnh. Dùng độ lệch riêng hai bên đến mép trên và để ngón cái phía sau. Chỉ thử hướng đặt đó. Khi đổi hướng ngai phải tính lại theo biến đổi đầy đủ của ThroneRoot. Diễn tập này dùng đích đã tính khi dựng, chưa có ràng buộc tương tác thời gian thực sau khi bake.
- Không dịch QueenRoot. Sáu vật thử giữ ở cao độ kiểm tra khi chưa cầm. Chúng trở về điểm bắt đầu trước khi tay nhả. Khi chuyển bài, vật ngoài bài nằm dưới sàn và trình xem ẩn chúng. Các đoạn là bài riêng, không phát liền như một hành động.
- Giữ quy trình xuất SCENE của dự án, chỉ bake xương biến dạng và vật cứng, kiểm tra nhập lại. Lưu cảnh, GLB, JSON và ảnh ở `validation/latest/queen-grip`. Chưa đưa vào thư viện clip dùng trong game. Không sửa bảng khóa 3B.5.

## Điều kiện duyệt

Hai bản phải dùng cùng kênh chuyển động, quay về dáng nghỉ, giữ tiếp xúc khi chuyển vật và nhả ở cuối. Xem trực tiếp cả các đoạn đổi hướng, hai bàn tay, mặt trong ống tay, dưới gấu và các vùng bị che. Cho phép đệm ngón tì mép và nếp vải gần khuỷu ép sát. Xuyên lộ, trượt, mất thể tích và dính sau khi nhả vẫn là lỗi cần xem xét. Đối chiếu [báo cáo](../validation/queen-grip.md) và chạy [lệnh dựng](../../README.md) trước khi thay đổi phạm vi. Chủ dự án duyệt mỹ thuật.
