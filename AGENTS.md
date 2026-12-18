# Làm việc trong Wizard's Chessmen

Đọc [đặc tả](docs/SPEC.md), [ADR-011](docs/decisions/011-foundation.md) và [báo cáo](docs/validation/foundation.md) trước khi sửa. Đọc lại các mục liên quan trong hai tài liệu gốc cho từng bước. Xác minh Git và đầu vào thực. Dùng [chess-task](.agents/skills/chess-task/SKILL.md) và [skill theo chuyên môn](.agents/README.md).

Chỉ triển khai mốc chủ dự án đã mở. Hỏi khi thiếu thông tin ảnh hưởng kiến trúc, dữ liệu được duyệt hoặc phạm vi. Ghi thay đổi quyết định bằng ADR. Viết tài liệu hệ thống bằng tiếng Việt. Giữ tên kỹ thuật và mã yêu cầu.

Dùng Blender CLI với `--factory-startup --disable-autoexec --python-exit-code 1`. Chạy lệnh trong [README](README.md). Không ghi đè nguồn, không lấy tệp từ validation để sản xuất, không đưa bản thử vào game-ready. Không vá chỉ số đỉnh hoặc tạo biến dạng riêng cho từng clip. Kiểm tra diff, kết quả thực và giới hạn trước khi bàn giao. Chủ dự án duyệt mỹ thuật và mở mốc tiếp theo.
