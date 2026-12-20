# Hậu 3F · Hồ sơ đồng bộ

Chủ dự án đã duyệt kết quả đến 3E. Phạm vi [ADR-022](../decisions/022-queen-sync.md) chỉ gồm Hậu. Codex thực hiện và tự kiểm tra trên nhánh `chore/queen-sync` từ mốc cục bộ `4f27afc`. Chưa có đánh giá độc lập cho 3F. Công cụ cục bộ, không dùng credit dịch vụ. Không sửa nguồn, hình thể, trọng số, diễn xuất hay khóa 3B.5.

## Đối chứng và cách chạy lại

Chạy [quy trình 3F](../../README.md) từ gốc kho. Dùng Windows, Blender 5.3.0, Python 3.14.2, Node 24.22.3, Three.js 0.187.0 và Chrome 159.0.8154.108. Đầu ra dưới `validation/latest` chỉ dùng để kiểm tra. Tệp nhị phân nằm ngoài Git. Khi chuyển máy cần mang theo nguồn đã xác minh như README.

| Bài | Phạm vi đối chiếu | Hồ sơ gốc |
|---|---|---|
| 3A | Front, bài toàn thân 908 khung và bài tay 151 khung | [Vận động](queen-motion.md) |
| 3B | Đầu và cuối khớp dáng ngồi, khung 92 khớp dáng đứng sau tịnh tiến | [Ngồi và đứng](queen-posture.md) |
| 3B.5 | 20.148 tam giác, tám lớp, 62 xương biến dạng, ba GLB và ảnh pháp tuyến 1K | [Chi phí hiển thị](queen-runtime.md) |
| 3C | 1.112 khung mỗi mức, mười thế tay, sáu vật và lưng ngai | [Cầm nắm](queen-grip.md) |
| 3D | 301 khung mỗi mức, bước 60 mm và hai chiều xoay | [Đi và xoay](queen-gait.md) |
| 3E | 482 khung mỗi mức, nâng và đặt ngai theo hai hướng | [Tương tác](queen-lift.md) |

## Kết quả kiểm tra

Đã dựng lại 3C–3E từ model và đạo cụ chuẩn, kiểm tra nhập lại, đối chiếu đủ sáu GLB với SHA-256 đã duyệt. Bản 20k và Master của từng bài có cùng dữ liệu thời gian và giá trị trên 193 kênh 3C, 186 kênh 3D và 188 kênh 3E. Đối với 3A–3B.5, dùng các cảnh và GLB có sẵn để kiểm tra hồi quy, không dựng lại từ đầu. Lượt Chrome chạy trên bộ đã duyệt, trước khi hoàn tất dựng lại cả sáu tệp.

- Ruff, năm bài Python, `--check-sync`, `--check-studies` và `queen:check` qua kiểm tra. Lệnh web gồm build, ba bài Node, smoke tĩnh, ngồi, vận động, chuyển tư thế, kiểm tra khóa 20k và ba bài Chrome 3C–3E. Đã thử lỗi tải và khôi phục. Vite cảnh báo gói chính 653,27 kB sau thu gọn. Không dùng lần chạy đồng thời Blender và Chrome để đo hiệu năng.
- Đã thử GLB sai, báo cáo sai nguồn và thiếu BLEND trong thư mục tạm. Cả ba dừng trước khi thay bản trước. Các tệp được thay lần lượt sau xác minh, không bảo đảm khôi phục cả nhóm khi ổ đĩa gặp lỗi giữa lúc ghi.
- Lần dựng lại 3C 20k đầu tiên bị chặn đúng vì thứ tự tam giác của cầu thay đổi. Đối chiếu từng vùng dữ liệu GLB cho thấy chỉ luồng chỉ mục cầu khác, cùng 528 tam giác có hướng. So 142 đường điều khiển trong BLEND thấy cùng giá trị khóa. `order_ball` giữ thứ tự duyệt các vòng vĩ tuyến theo từng kinh tuyến của hai bản duyệt, không đổi vị trí hay vá chỉ số đỉnh. Không đọc GLB cũ để dựng. Các trụ thử không dùng normal map vẫn có cảnh báo tangent của Blender.

## Đối chiếu trực quan

Ảnh nằm trong `queen-motion`, `queen-posture`, `queen-runtime`, `queen-grip`, `queen-gait`, `queen-lift` dưới thư mục kiểm tra. Các tên bắt đầu bằng `b-` là ảnh Workbench, `c-` là dải góc Chrome, `play-` trích từ lúc phát trong Chrome. Blender dùng khung rời. Đã xem các mẫu sau, không xem bằng mắt mọi khung. Khi đối chiếu 12 cặp ảnh 20k, lượt đầu có một ảnh cận tay 3E khung 120 khác ở nếp áo và miệng. Chạy lại theo README với ba luồng, cả 12 ảnh trùng RGB với trước khi dọn mã. Chưa xác định nguyên nhân khác biệt của lượt đầu.

- 3A và 3B, Chrome `cloth-403`, `body-403` và cặp tương ứng khung 0 khi ngồi. Workbench `b-20-arm-107` trước, nghiêng và sau, so chính diện với Master. Nhìn thấy cổ tay trong ống, cạnh khuỷu 20k rõ hơn khi nhìn nghiêng. `b-20-seat` tại 0, 25, 92, 196 cho thấy tay trở lại đùi và tay vịn, vạt trước nằm trên đầu gối ở hai đầu.
- 3C, so trước và sau ở 20k khung 325 và 446 góc −58°, 567 góc 180° dọc trụ, 1051 chính diện. Đối chiếu Chrome `c-20-Ball`, `c-Master-Box`, `c-20-Rod`. Ngón cái và trỏ đối nhau qua vật nhỏ. Trụ áp lòng tay, bốn ngón vòng qua mép ngai. Khi mở tay, vật thử ở riêng ngoài bàn tay theo thiết kế của phòng thử.
- 3D, Workbench 20k khung 60 góc 45° toàn thân, chân và dưới gấu, khung 158 phía sau. Chrome Walk 60 và TurnLeft, TurnRight 45 ở trước, ±90°, 45°, sau, đáy và khi ẩn áo. Xem dải Walk tiến 1×, lùi 0,25× và TurnLeft Master 0,25×. Chân đổi trụ bên trong váy, nhìn được đế dưới gấu. Gối 20k lộ cạnh khi ẩn áo.
- 3E, Workbench 20k khung 120 chính diện, góc 50° hai tay và đáy, 45° ẩn áo. So hai hướng xoay ở khung cục bộ 120 trong Chrome, gồm trước, hai bên, chéo và sau. Xem dải LiftLeft 0,25× tiến, LiftRight 1× lùi và Master 0,25× lùi. Bàn tay theo mép ngang, hai đế giày vẫn hiện dưới gấu. Nếp nách khi cánh tay ép thân lúc chịu tải chỉ được phép trong vùng và thời gian nêu ở [3E](queen-lift.md). Cạnh kẽ ngón và khuỷu còn thấy khi phóng lớn.

## Giới hạn

Kết quả là mốc hồi quy kỹ thuật. Trong 3E, kiểm tra giao toàn thân ở 482 khung 20k và 26 tư thế Master, kiểm tra chân và tiếp xúc với ngai ở cả 482 khung mỗi mức. Chưa mô phỏng lực, chưa kiểm lại hiệu năng toàn bàn trên thiết bị yếu và chưa phát hành game-ready. Chủ dự án quyết định mở mốc khác.
