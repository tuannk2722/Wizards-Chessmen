# Kiểm toán nguồn · 19/12/2026

Đã so SHA-256 của bảng kê M3B với hồ sơ M3B tại `ab5e07a`, xác minh 55/55 tệp và kiểm tra riêng 3 BLEND Hậu 04 và cặp BLEND/GLB Rig 05. Đích mới có 36 tệp đầu vào và đối chứng, giữ nguyên nội dung nhị phân. Lần nhập là bước duy nhất đọc `validation/latest` của kho cũ. Tên thư mục thực của Hậu 04 là `queen-bake-04`, xác nhận qua `docs/validation/Queen-rig.md` và SHA-256 của rest.blend. Không có thư mục queen-retopo-04.

## Số đo tại tư thế trên bàn

Blender mở sáu cảnh centered, 16 tệp rest-masters và ba tư thế Hậu 04. Kiểm tra tên theo [39 bộ phận](../../assets/sources/parts.json), số tam giác, đơn vị, hộp bao, độ lệch tâm, chiều cao đáy, biên, cạnh rời, nhóm đỉnh, UV và vật liệu. Tâm XY và đáy Z trong sai số 0,001 mm. Cột dư tính bằng 30 mm trừ khoảng cách XY lớn nhất tới trục đứng, cho trường hợp xoay tại chỗ.

| Quân | Mesh | Tam giác | Ngang × sâu × cao (mm) | Dư (mm) | Mesh thiếu UV |
|---|---:|---:|---|---:|---:|
| Hậu | 5 | 2.915.797 | 44,579 × 45,348 × 83,118 | 2,434 | 5 |
| Vua | 8 | 6.699.733 | 44,257 × 47,004 × 95,247 | 0,366 | 2 |
| Tượng | 7 | 5.620.705 | 54,208 × 40,656 × 97,000 | 1,830 | 7 |
| Xe | 6 | 4.287.363 | 51,210 × 43,678 × 94,000 | 0,209 | 6 |
| Mã | 12 | 5.583.482 | 39,969 × 54,999 × 87,024 | 2,311 | 8 |
| Tốt | 1 | 180.000 | 33,964 × 23,511 × 59,000 | 12,460 | 0 |
| Tổng | 39 | 25.287.080 | | | 28 |

Dữ liệu từng mesh và vị trí mốc theo mét ở `validation/latest/audit.json`. Các trường có hậu tố Mm tính theo mm. Đã kiểm tra 5 mặt cắt ngang tại 10%, 22%, 35%, 45% và 60% chiều cao thân nghỉ. Ở 22%, khoảng cách nhỏ nhất từ giao điểm cạnh đến mặt phẳng X=0 lần lượt là Hậu 1,95 mm, Vua 1,88, Tượng 1,81, Xe 2,26 và kỵ sĩ 1,40. Mẫu Hậu 04 vẫn đạt 1,95 mm. Phép đo giúp kiểm tra lớp chân dưới áo, chưa chứng minh được khả năng biến dạng.

## Xử lý theo chức năng

| Quân | Giữ hoặc chuẩn hóa | Tách điều khiển và kiểm tra trước rig |
|---|---|---|
| Hậu | Giữ đầu, vương miện, tay, ngón liền thân. Giữ váy, hai tay áo và ngai riêng. Đổi tên lớp, giữ UV và normal map 04. | 73 mốc ở nguồn đứng. Chọn 54 mốc giải phẫu. Cần rà vòng cạnh ngón, vai, khuỷu và gối trên lưới tam giác. Thử gấu sau khi đứng dậy. |
| Vua | Giữ thân, áo trong, tay áo, áo choàng, kiếm, bao và ngai. 73 mốc trong cả thân nghỉ và cảnh áo choàng. | Kiểm tra biên áo choàng và ngai lần lượt 153.962 và 180.832 cạnh, phân biệt đường nối với lỗ trước khi hàn. Bao kiếm có 2 đa giác hơn 4 cạnh. Đặt trục kiếm và bao riêng. |
| Tượng | Giữ áo lễ, tay áo, sách và trượng riêng. Thân nghỉ thiếu mốc, cảnh bishop_cope có 73 mốc cần chuyển hệ tọa độ trước khi dùng. | Kiểm tra hai vạt áo, bàn tay ôm sách, vùng nắm trượng. Chỉ tách bìa khi có yêu cầu mở sách. |
| Xe | Giữ kiếm, khiên và lớp áo. Thân đứng có 10 nhóm đỉnh, không có Empty mốc. | Xác định khớp cổ tay, quai khiên và điểm cầm kiếm. Dư mép nhỏ nhất bộ, kiểm tra quỹ đạo cạnh quân khác. |
| Mã | Giữ ngựa sâu xấp xỉ 55 mm, kỵ sĩ, yên, hai khung, hai dây, giáo và khiên. | Tách vận động humanoid của kỵ sĩ và quadruped của ngựa dưới cùng gốc. Kiểm tra hông–yên, chân–bàn đạp, tay–vũ khí. Thân kỵ sĩ và ngựa không có Empty mốc. |
| Tốt | Giữ nguyên khối kín, UV và mẫu gốc trước hàn. | Dùng rigid, kiểm tra giảm số tam giác ở mốc tối ưu. |

Không thấy cạnh có trên hai mặt, cạnh rời hoặc đỉnh rời trên 39 mesh. Biên hở vẫn hiện diện ở trang phục. Không tự đóng viền áo, cắt thêm ngón hay tái dựng toàn bộ. Nguồn M3B từng ghi nhận vùng giao eo ở 5 quân và nguy cơ va chạm khi nhấc Hậu, dịch khiên, nhấc kỵ sĩ. Đây là dữ liệu lịch sử từ báo cáo M3B, chưa chạy lại mô phỏng chuyển động. Lần này chỉ kiểm tra giao lớp và tự giao chi tiết trên 3 tư thế tĩnh Hậu 04. Năm quân còn lại chưa được duyệt để rig.
