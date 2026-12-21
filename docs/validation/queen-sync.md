# Hậu 3F · Hồ sơ đồng bộ

Chủ dự án đã duyệt kết quả đến hết 3F tại `deef642`. Phạm vi [ADR-022](../decisions/022-queen-sync.md) chỉ gồm Hậu. Codex thực hiện và tự kiểm tra trên nhánh `chore/queen-sync` từ mốc duyệt `4f27afc`, bổ sung kiểm tra dựng sạch sau `a4647d8`. Chưa có đánh giá độc lập cho 3F. Công cụ cục bộ, không dùng credit dịch vụ. Không sửa nguồn, hình thể, trọng số, diễn xuất hay khóa 3B.5.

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

## Dọn mã và phân công trách nhiệm

Đã rà soát khai báo và nơi gọi trong Python và JavaScript. Bỏ bước chọn hàm hoàn thiện ngai bị lặp, gom cách lấy tam giác và tính một lần cho mỗi vật thử cứng trong từng clip. Tách lưu cảnh khỏi điều phối, chuyển kiểm tra rig về Hậu và kiểm tra ngai về mô-đun đạo cụ theo [đặc tả](../SPEC.md). Web dùng chung phép so kênh, lớp, liên kết da và ảnh pháp tuyến. Các bài T/A, 10k và 40k vẫn có vai trò đối chứng theo ADR-022 nên giữ riêng.

## Dựng sạch ngày 21/12/2026

Chạy từng bước Blender và npm trong `artifacts/queen-3f-clean` từ `retopo04/rest.blend`, `retopo04/seat.blend`, mã và cấu hình. Lần này chạy các lệnh trực tiếp và dựng ảnh sau khi từng bài xuất xong. [Trình dựng lại](../../blender/tools/rebuild_queen.py) đóng gói các bước để chạy tuần tự lần sau. Đã thử riêng việc lấy đầu vào, từ chối thư mục có sẵn và dừng khi xuất lỗi. Không dùng cảnh cũ hoặc bản xuất cũ làm đầu vào.

Hai lần đầu phát hiện Blender đang mở chính tệp cần nạp lại và điểm cầm chưa cập nhật ma trận thế giới. Sau khi tách cảnh và cập nhật liên kết, ngai dựng lại khớp khóa hình học gốc. Thử dịch `Grip_L` 1 mm hoặc tháo `ThroneMesh` khỏi gốc trong bộ nhớ đều bị chặn. Cảnh kiểm tra không giữ thêm đối tượng sau khi xác minh.

Đã chạy Blender 5.3.0 với một luồng đến hết `--check-sync`, ba luồng cho 20k và ảnh Workbench, bốn luồng cho các bài Master 3C–3E. Cả `--check-sync` và `--check-studies` đều qua. Đối chiếu SHA-256 trực tiếp với bản hiện hành thấy trùng 16/16 GLB gồm ba dáng tĩnh, một bản ngồi có rig, hai bài 3A, một bài 3B, ba bản 20k và sáu bản 3C–3E. Ảnh `normal.png` trùng khóa 3B.5. BLEND được đối chiếu theo hình học, liên kết và tư thế. Không thay chuẩn.

So toàn bộ ảnh `b-*.png` theo từng điểm ảnh RGB với bản trước. Cả 1.130 cặp đều trùng, gồm 34 ảnh 3B.5, 364 ảnh 3C, 260 ảnh 3D và 472 ảnh 3E. Xem trực tiếp các góc mẫu mô tả bên dưới. Kiểm tra thêm 3E ở 20k góc 90° theo dải `b-20-*-90-hands`. Ngón vẫn ôm mép ở 158, 177,75 và 178, giữ đến 186 và 200, mở dần ở 212,25 và rời mép ở 218. Ở Master khung 120, góc −48° và 148° cho thấy hai ngón cái đối diện các ngón cuộn qua mép. Ở góc 50° nhìn vào cổ tay, thấy khoảng trống trong ống áo.

Ruff, 8 bài Python và 5 bài Node đều qua. Sau khi dựng đủ sáu cảnh, chạy `npm.cmd --prefix web-preview run queen:check` trong bản sao, mã thoát 0. Chrome khôi phục sau lỗi 404 giả lập. Các ca thử mới chặn thay tên lớp, trỏ tay áo sang bộ xương sai, mất normal map 20k và lặp đích chuyển động. Vite vẫn cảnh báo gói 653,27 kB.

Trong 160 ảnh Chrome đối chiếu ở sáu thư mục từ `queen-rig` đến `queen-lift` (trừ `queen-runtime`), 117 cặp trùng RGB. Có 41 dải chụp khi đang phát khác nhau, gồm 24 dải đi và xoay, 16 dải nâng ngai và `queen-posture/playback.png`. Thời điểm lấy mẫu có thể lệch, ví dụ dải Walk tiến 1× bắt đầu tại khung 0 và 1. Đã xem cả hai chiều Walk 20k ở 1× và 0,25×, LiftLeft 20k tiến và LiftRight Master lùi ở cả hai tốc độ. Hai ảnh còn lại là `queen-motion/standing.png` lệch tối đa một mức màu và `queen-posture/mobile.png` có 53 điểm lệch trên năm mức màu. Đặt hai cặp cạnh nhau chưa thấy đổi dáng. Chưa xác định nguyên nhân chính xác của sai khác ảnh tĩnh. Không dùng ảnh phát để kết luận trùng từng khung.

Sau khi chủ dự án duyệt 3F, đã chuyển bốn mục tạm trong `artifacts/` vào Thùng rác Windows. Hai thư mục `32a5fd6`, `413e515` chứa bản dựng cũ, `game-progress.md` là ghi chú nền và `queen-3f-clean` chứa bằng chứng của lần dựng sạch. Đường dẫn bản sao ở trên chỉ ghi lại lần chạy. Giữ nguyên nguồn, khóa và `validation/latest` ở gốc kho. Để tạo bộ bằng chứng mới, chạy [quy trình dựng sạch](../../README.md).

## Đợt kiểm tra ban đầu tại `a4647d8`

Đợt đầu chỉ dựng lại 3C–3E từ model và đạo cụ chuẩn, kiểm tra nhập lại và đối chiếu đủ sáu GLB với SHA-256 đã duyệt. Bản 20k và Master của từng bài có cùng dữ liệu thời gian và giá trị trên 193 kênh 3C, 186 kênh 3D và 188 kênh 3E. Lượt Chrome ban đầu chạy trên bộ đã duyệt.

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
