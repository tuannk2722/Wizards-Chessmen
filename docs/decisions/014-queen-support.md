# ADR-014 · Khớp cổ và dáng ngồi có điểm tựa của Hậu

Chủ dự án yêu cầu sửa hiện tượng môi dưới và cằm bị giữ lại khi xoay đầu, đặt tay sát đùi và tay vịn, ép vải quanh cổ tay theo hai ảnh tham khảo. Áp dụng *tài liệu.md* §5–6 và *tài liệu thêm.md* §4.1, §16 trên nền [ADR-013](013-queen-master.md).

- Khuôn mặt và vương miện đi theo Head. Vùng chuyển trọng số nằm dưới cằm và trong khăn trùm. Thử riêng Head và Neck, kiểm tra hình dạng của cả miệng và cằm.
- Giữ tư thế gắn xương T. Lưu riêng cảnh có cùng rig và ngai để chỉnh dáng ngồi mà không thay tư thế ban đầu của Master Rig. Chọn tay phải trên đùi và tay trái trên tay vịn theo ảnh thứ hai. Mốc Grip trên lưng ngai dành cho thao tác cầm ngai.
- Dùng hình học ngồi 04 đã xác minh để tạo nếp ở hông, chân và váy. Giữ bàn tay theo xương và nắn từng ngón bằng điều khiển. Mỗi cổ tay áo có một hiệu chỉnh độ ép độc lập. Các hiệu chỉnh dùng lại được ở những dáng cùng điều kiện tiếp xúc và không phụ thuộc thời gian hay tên clip.
- Chỉ xuất bản tĩnh trong thư mục kiểm tra. Khi đổi tư thế phải chỉnh lại mức ép và điểm tựa. Chưa có bộ giải tiếp xúc tự động, mô phỏng vải hay clip chuyển dáng.
