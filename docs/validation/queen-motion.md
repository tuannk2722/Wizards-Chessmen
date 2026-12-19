# Hậu · Kiểm tra vận động 3A

Chủ dự án yêu cầu kiểm tra vận động trên Master Rig đã duyệt. Codex thực hiện và tự rà soát theo [ADR-015](../decisions/015-queen-motion.md). Chưa có rà soát kỹ thuật độc lập hoặc phê duyệt mỹ thuật 3A. Dùng công cụ cục bộ, không dùng credit dịch vụ.

## Mở và đánh giá

Chạy [quy trình 3A](../../README.md) rồi mở `validation/latest/queen-motion/index.html` trong Chrome. Chọn bài và nhấn Phát. Chọn góc chéo để nhìn khoảng cách hai tay với váy. Ẩn trang phục khi xem từng chân. Trong Blender, `standing.blend` chứa dáng đứng chỉnh được, `motion.blend` có các mốc trên Timeline. Các tệp này có thể dựng lại và sẽ bị thay thế khi chạy lại.

| Bài | Điều cần quan sát |
|---|---|
| Đầu và cổ | Miệng và cằm đi cùng khuôn mặt khi quay, cúi, ngẩng và nghiêng. |
| Vai và cánh tay | Nếp ở nách, đường ráp tay và ngực khi vai đưa trước, ra sau, nâng và hạ tay. |
| Khuỷu, cổ tay và ngón | Gập khuỷu, xoay và gập bàn tay, nhìn độ cong các ngón và vị trí ngón cái khi khép rồi mở. |
| Cúi, nghiêng và xoay | Theo dõi khăn, đường ngang ngực, khuỷu tay và mép váy. |
| Hạ trọng tâm | Gối gập, gấu giữ cao độ và hai bàn chân giữ chỗ. |
| Chân trái và phải | Hông dịch về chân trụ trước. Gót nhấc, mũi còn tì, chân nhấc và đặt xuống. |

## Lỗi đã xử lý và giới hạn

- Khi thu hai tay sát người, phần loe cắt qua váy. Đã xoay điều khiển cổ tay áo, mở góc tay khi nghiêng thân và điều chỉnh vạt trước theo gối. Còn thấy đường ráp mảnh, nhất là khi nhìn ngang. Hình dáng giữ nét chạm cứng.
- Khi chỉ xoay quanh ức bàn chân, mũi giày chìm vào sàn. Đã phối hợp IK, Ball và Toe. Khi nhấc một chân, váy dài che gần hết bước nên cần đối chiếu thêm cảnh ẩn áo.
- Đã sửa lỗi phát lại khi dấu thời gian đầu tiên của trình duyệt sớm hơn thời điểm bấm nút. Bản xuất thử đầu có cảnh báo về nút cha của các lưới biến dạng. Bản hiện tại dùng cây xương riêng với các lưới cùng cấp. Blender có thể báo tìm armature theo tên khi xuất. Lệnh xuất xác minh tham chiếu đến ARM_Queen trước khi tách cha và mở lại GLB sau khi xuất.
- Tất cả là bài kiểm tra có chủ đích trên một tập chuyển động. Biên độ và nếp áo dùng điều khiển đã căn cho bài thử. Chưa kiểm tra mọi tổ hợp góc, tiếp xúc khi đổi tư thế ngồi, cầm vật, đi bộ hay xoay toàn thân tại chỗ. Chưa dùng cho game.

## Bằng chứng

Thư mục `validation/latest/queen-motion` lưu riêng từng loại kết quả. Blender 5.3.0, Three.js 0.187.0, Chrome 159. Chạy kiểm tra nguồn Python và hợp đồng web Node theo README.

- `motion.json` ghi mã băm, mốc bài tập, kích thước và lỗi từng khung. Kiểm tra tự giao, giao giữa các lớp, độ cao đế và gấu, độ trượt chân trụ và khớp đầu cuối với dáng đứng. Kiểm tra theo khung ở tốc độ lấy mẫu, không suy rộng cho mọi thời điểm giữa khung.
- `export.json` chỉ được ghi sau khi nhập lại và so hộp bao từng lưới ở mọi khung. Tệp này không chứng minh mọi đỉnh giống nhau. `browser.json` ghi kết quả Khronos và độ lệch hộp bao trên mẫu Three.js.
- Ảnh Cycles bắt đầu bằng `frame-`. Ảnh Chrome gồm `standing.png`, `cloth-*.png`, `body-*.png` và `mobile.png`. Playwright thử điều khiển, hai tốc độ, năm góc, trang phục, dữ liệu hỏng và mở lại bản đúng. Các ảnh và kết quả kỹ thuật phục vụ duyệt trực quan.
