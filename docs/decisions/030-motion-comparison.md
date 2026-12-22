# ADR-030 · Kiểm chứng chuyển động sau 4F

Ngày 22/12/2026, chủ dự án yêu cầu gộp các việc liên quan theo kế hoạch 5A–5E. Chủ dự án đã duyệt toàn bộ 5A–5E ngày 22/12/2026. Mốc `stage-5-stable` kế thừa [4F](029-humanoid.md). Áp dụng *tài liệu thêm.md* §18–19, *tài liệu 2.md* §VI–VII, *tài liệu.md* §6 và §10. Việc thử diễn xuất ở 5C giới hạn ở một động tác đo công sức. Chưa chọn dịch vụ, mở thư viện hay triển khai chiến đấu.

## Quyết định

1. **5A–5B.** Dùng Rig 05 đã khóa trong `assets/originals/rig05` làm đối chứng lịch sử. So trực tiếp các pha chung với Hậu Front Master và 20k, giữ 24 Hz từ khung 1 và 30 Hz từ khung 0. Khi chọn cùng pha, mỗi đoạn chạy từ đầu đến cuối trong thời lượng của đoạn dài hơn. Khi chọn nhịp gốc, đoạn ngắn giữ mẫu cuối. Ghi riêng các pha chỉ một bên có. Giữ nguyên cách dựng từ [ADR-020](020-queen-gait.md) và [ADR-021](021-queen-lift.md).
2. **5C.** Theo phản hồi ngày 22/12/2026, thay bài chống má trái bằng bốn lựa chọn trên cùng rig Hậu. Kiểu theo ảnh nghiêng thân, tì khuỷu qua áo lên tay vịn và đặt tay kia trên đùi. Kiểu theo tượng Lewis ngồi thẳng hơn và dùng tay kia đỡ khuỷu. Cả hai đưa tay thẳng lên, xoay lòng tay vào trong và tì vào phần má ngoài gần tai. Ngón cái khép cong theo má. Giảm độ nghiêng bàn tay và thân trên. Kiểm tra cả quỹ đạo đưa tay lên và hạ xuống. Dùng bên trái và phải theo giải phẫu Hậu. Mỗi kiểu mỗi bên dài 6 giây ở 30 Hz, bắt đầu và trở về đúng tư thế ngồi [3B](017-queen-posture.md). Giữ một action thử mỗi mức lưới, ánh xạ bốn đoạn trong JSON. Đối chiếu hình tham khảo riêng, giữ nguyên hình thể và trọng số. [Biên bản 5C](../validation/queen-cheek.md) ghi cách đo hướng bàn tay, tiếp xúc, thời gian máy và giới hạn.
3. **5D.** Tạo một action liên tục khi dựng thử từng quân, dùng lại hàm tạo dáng ở mốc đã duyệt. Đưa phần tiến chung của Hậu về Root và bù tại các điều khiển con. Tích lũy quãng đường qua ranh giới khi đi thêm 60 mm và xoay trái 90°. Giữ ngai đứng yên trong hệ thế giới. Đo sai lệch tại điểm nối, kiểm tra cả khung lẻ. Phép thử này chưa xác định luật di chuyển trên bàn hoặc cách trộn clip lúc chơi.
4. **5E.** So các bài với cùng góc và cùng mốc hành động. Chỉ kết luận về phần đã quan sát và đo được. Chủ dự án đã duyệt diễn xuất. Chưa mở giai đoạn tiếp theo.

## Phạm vi dữ liệu

Đọc bản thử trong `validation/latest` cho đối chiếu QA. Mã dựng hành động mới lấy đầu vào từ tài sản và cấu hình hiện hành. Mọi cảnh, GLB, trang xem và ảnh mới nằm dưới `artifacts/stage5`. Giữ các tệp nguồn, khóa và `assets/game-ready` nguyên trạng. [Biên bản kiểm chứng](../validation/motion-comparison.md) ghi giới hạn và bằng chứng.
