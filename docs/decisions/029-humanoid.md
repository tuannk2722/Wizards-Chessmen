# ADR-029 · Phạm vi tái sử dụng sau Vua và Hậu

Chủ dự án duyệt 4E ở `7e5c847` và mở 4F ngày 22/12/2026 theo *tài liệu 2.md* §IV–VII. Áp dụng [nền tảng](011-foundation.md), [khóa Hậu](022-queen-sync.md), [ngai Vua](026-king-seat.md), [ngân sách Vua](027-king-runtime.md) và [phân chia mã](028-shared-pipeline.md).

## Quyết định kỹ thuật

1. Giữ một Master Rig cho mỗi quân. Tái sử dụng cấu trúc FK/IK, thứ tự đốt, phép chia trọng số, nhịp chuyển trọng tâm, giải bước, điểm gắn, giảm lưới, xuất và kiểm tra trong `blender/pipeline`. Các thông số hình thể, điều khiển phụ, vùng tiếp xúc và cách sửa nếp nằm trong `characters` và `props`. Chỉ chuyển thêm một thao tác vào phần dùng chung sau khi kiểm chứng trên hai trường hợp thực.
2. Giữ hai bộ khóa độc lập. Hậu Front có 62 xương biến dạng và 20.148 tam giác. Vua có 63 xương và 20.000 tam giác. Ngai, kiếm và bao tính ngoài ngân sách nhân vật. Giữ quyền duyệt từng thay đổi hình thể, rig và tiếp xúc cho chủ dự án.
3. Dựng lại từng quân vào thư mục mới. Lấy mã và cấu hình từ danh sách Git, hai tệp nguồn của từng quân từ `assets/masters`. Không dùng bản phát sinh của quân này để dựng quân kia. Không lấy lưới hay cảnh từ `validation` để dựng.
4. Với Vua, chạy bước dựng riêng ngai đã sửa ở 4C bằng Blender 5.3.0 với bốn luồng. Dựng cùng quy trình một luồng của 4A làm thay đổi bản xuất ngai. Kiểm tra SHA-256 GLB của từng đạo cụ, thân tĩnh và rig trước khi thử chuyển động. Trong bản sao kiểm tra, đối chiếu dấu BLEND trong biên bản với chính tệp vừa lưu. So GLB chuyển động với bản 4C đã duyệt, sau đó so bản giảm với khóa 4D. Lệnh thường vẫn kiểm tra đúng bốn BLEND đã khóa ở 4C.
5. Duy trì hai mức sử dụng hiện có là Master để làm việc và 20k để kiểm tra hiển thị. Giữ 12k, 16k của Vua cho đối chiếu. Chưa mở thư viện clip, chiến đấu, mocap, LOD hoặc phát hành game-ready.

[Bằng chứng và giới hạn](../validation/king-closure.md) quyết định phạm vi kết luận. Chủ dự án đã duyệt 4F và chốt quyết định này ngày 22/12/2026.
