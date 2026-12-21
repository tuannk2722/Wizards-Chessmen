# ADR-023 · Hình thể Vua 4A

Ngày 21/12/2026, chủ dự án mở 4A theo *tài liệu 2.md* §IV, VIII và yêu cầu dựng lại Vua theo kinh nghiệm Hậu. Sau khi xem đề xuất 4A.2 kèm ảnh, chủ dự án duyệt tách lớp và chọn dáng đứng M3B làm chuẩn cho 4A.3. Chờ duyệt mỹ thuật bản dựng. Chưa mở rig, chuyển động, tối ưu hay game-ready.

## Quyết định

- Dùng `master()` kiểm tra và đọc `m3b/rest-masters/king_cloak.blend` cho Vua đứng và `m3b/centered/king.blend` cho ba đạo cụ. Cảnh áo choàng chứa cả thân và các lớp dưới. Giữ gốc, tỷ lệ, nét mặt, răng vương miện chính giữa và tư thế tay riêng của Vua. Dáng đứng dang tay rộng hơn ô. Chỉ dùng cụm ngồi đã căn tâm để kiểm tra biên ô 60 mm.
- Theo *tài liệu thêm.md* §3, §4.2, §10, §14, *tài liệu.md* §4–6, §11 và kinh nghiệm ADR-015, thay phần áo và đai liền thân bằng giải phẫu bên dưới. Dựng lại từ tiết diện hông qua cổ đến đầu và hai tay tới cổ tay. Giữ ngón liền bàn tay, giày liền chân. Giữ râu và tóc cùng một lớp cứng theo đầu. Vương miện có lưới riêng. Cả hai có thể ẩn độc lập để xem hộp sọ và cổ.
- `COL_Clothing` có áo thân, đai, hai ống tay, tà dưới và áo choàng. Nếp chạm đi cùng lớp tương ứng. Dựng lót, viền và lỗ tra tay. Chỉ nối các biên áo choàng trùng vị trí đã kiểm tra. Áp sát tại chân tóc, cổ áo, nách, vai và eo. Báo giao mặt theo vùng, đối chiếu mặt ngoài bằng ảnh.
- Kiếm có gốc giữa chuôi, bao có gốc giữa miệng, ngai có gốc ở đáy. Mỗi đạo cụ có cấu hình và cảnh riêng với điểm gắn tính bằng mm. Giữ phép đặt về cảnh ngồi để kiểm tra kiếm và bao. Chưa gắn vào tay hoặc hông.
- Giữ giao diện dựng theo mã quân và các công cụ chung đã có. Trình xem 4A ngoại tuyến phục vụ kiểm tra bốn GLB tĩnh. Giữ riêng danh mục và các khóa của Hậu theo ADR-022. Chưa chốt UV mới hay giới hạn tam giác hiển thị.

Xem [biên bản kiểm toán và giới hạn](../validation/king-form.md). Việc duyệt phương án chưa thay thế duyệt hình thể và mở mốc tiếp theo.
