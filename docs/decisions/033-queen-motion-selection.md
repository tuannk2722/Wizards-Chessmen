# ADR-033 · Chọn A01 và B02 cho Hậu

Ngày 23/12/2026, chủ dự án nghiệm thu hai bài [6A](../validation/stage-6a.md). Quyết định này cụ thể hóa mục 3 của [ADR-032](032-animation-workflow.md) cho hai động tác đã so trên Hậu Front.

## Quyết định

- **Đứng lên và đi một ô** dùng A01, 30 Hz, từ khung 0 đến 212. Đo riêng 60 mm từ khung 92. A02 ở 120 Hz giảm dịch đế giữa các khung, nhưng chủ dự án đánh giá khác biệt nhìn thấy chưa đáng tăng 1.574.924 byte cho GLB 20k. A03 dùng tín hiệu thư viện chưa tạo khác biệt đủ rõ.
- **Chống má phải khi ngồi** dùng B02, lượt r3 của Lewis_R, 30 Hz, từ khung 0 đến 180. Giữ khoảng tì 82–105. Bản này giải lại cả hai tay theo thời điểm mới trước khi ghi khóa. B01 là đối chứng.

## Phạm vi và kiểm chứng

Giữ phương pháp kết hợp và kiểm cả khung lẻ. Lựa chọn trên chỉ áp dụng cho hai bài đã duyệt. Chưa chốt tần số chung cho thư viện, công cụ bên ngoài hay mức tiết kiệm lao động. Khi dựng lại, dùng mã và nguồn sản xuất. Các BLEND, GLB cùng mã SHA-256 trong biên bản phục vụ đối chiếu. Không thay khóa 3F, 4D hay chuyển bản thử vào game-ready. Chủ dự án mở mốc sau riêng theo [SPEC](../SPEC.md).
