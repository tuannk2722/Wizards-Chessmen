# ADR-037 · Hậu giữ hai cạnh dọc khi lật ngai

Ngày 26/12/2026, sau khi xem r10, chủ dự án yêu cầu giữ một thế tay trên hai cạnh dọc gần đầu tựa từ F54 đến F114. Thay phần đổi thế nắm theo góc lật của [ADR-036](036-queen-moving-grip.md) trong bản thô 6E. Giữ nguyên Front, rig, mốc Grip, trọng số, các bài đã khóa 3F/4D và r10 đối chứng.

R10 còn khe ở lòng tay và xoắn khớp khi ghìm. Từ r11, lòng tay tì mặt ngoài, ngón cái ở phía mặt ghế và bốn ngón ở phía sau tựa. Vai và cực khuỷu theo đường đi của tay. Sau khi giải IK, chuyển sang FK để chia góc xoay dọc tay. Giữ trụ và cung lấy đà, bắt đầu cúi từ F45.

Kiểm riêng da lòng tay, gốc ngón cái, từng ngón, gập và xoắn giữa xương, độ xiên với thanh, độ trượt trong hệ ngai và giao ống tay. Đối chiếu [ảnh cận, bản xuất và giới hạn](../validation/stage-6e.md). Chủ dự án duyệt mỹ thuật và mở bước 2 riêng.

Sau khi xem r11, chủ dự án yêu cầu bỏ cách giải ngược vai từ bàn tay. Từ [r12](../validation/stage-6e.md#r12), đặt dáng nắm F54 bằng tay. Lấy hướng FK thực ở F40 để nội suy sang IK, cho vai dẫn và khép ngón sau khi lòng tay tì gỗ. Kiểm chiều gập từng đốt và ảnh cận cả đoạn tiếp cận. Không ép xoắn về 0°.
