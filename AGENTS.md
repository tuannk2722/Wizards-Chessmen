# Làm việc trong Wizard's Chessmen

Khi bàn giao kết quả và bằng chứng trong chat, kiểm tra từng tệp và mở thử đúng đích bằng ứng dụng phù hợp.

Dùng `artifacts/` cho dữ liệu tạm theo từng lượt kiểm tra. Sau khi chủ dự án duyệt mốc, ghi kết quả và giới hạn vào biên bản rồi dọn đúng dữ liệu tạm của lượt đó. Trước khi dọn, kiểm tra đường dẫn, nguồn gốc và phụ thuộc. Giữ tệp chưa rõ chủ sở hữu, nguồn, khóa đối chứng, bản đang dùng và bằng chứng được yêu cầu lưu. Không xóa hàng loạt theo danh sách Git bỏ qua.

Khi tạo dáng và chuyển động, xác định vùng nào phải tì, ép, khép kín hoặc chồng lớp theo ảnh và lực tác động. Cho phép các chi tiết áp sát, đè lên nhau và lún cục bộ có chủ đích, ví dụ nách khép, nếp tay áo ép vào nhau, tay tì lên đùi hoặc tay vịn. Không tự tạo khe hở để đưa số giao mặt về 0. Xem cận cảnh từ nhiều phía trước, trong và sau tiếp xúc. Phân biệt tiếp xúc tự nhiên với xuyên lộ ra mặt kia, nhấp nháy, mất thể tích, trượt hoặc dính khi đã nhả. Ghi rõ vùng, tư thế và lý do cho ngoại lệ. Giữ kiểm tra ngoài vùng được phép và báo riêng các lỗi chưa xử lý.

Khi sửa mô hình hoặc chuyển động, AI phải tự mở và xem kết quả thật trong Blender và bản xuất trong Chrome. Trước khi sửa, đối chiếu từng vùng lỗi với ảnh tham chiếu nếu có. Sau mỗi lượt chỉnh, so trực tiếp ảnh trước và sau cùng góc, cùng tư thế, cả cận cảnh và toàn thân. Xem chính diện, hai bên, góc chéo và phía sau. Với chuyển động, xem cả lúc chuyển tiếp và hai chiều ở tốc độ thường và chậm. Kiểm tra đường bao, nếp gấp, khe hở, tiếp xúc và lỗi mới. Ghi rõ tệp, góc, khung đã xem, nhận xét cụ thể và phần còn lỗi trong báo cáo hiện có. Số đo và kiểm thử chỉ bổ trợ. Nếu chưa xem được hoặc còn lỗi nhìn thấy, phải nêu rõ và không kết luận đạt mỹ thuật.

Khi sửa cơ thể hoặc trang phục nhân vật, ẩn từng lớp để kiểm tra phần bị che và các chỗ nối từ vai đến ngón tay, từ thân qua hông đến bàn chân. Bật lại trang phục và nhìn từ dưới đáy, dưới gấu và vào lòng ống tay trong Blender và bản xuất. Kiểm tra cả độ dày mép, khoảng trống bên trong và vị trí tiếp xúc khi mặc.

Đọc [đặc tả](docs/SPEC.md), [ADR-011](docs/decisions/011-foundation.md) và [báo cáo](docs/validation/foundation.md) trước khi sửa. Đọc lại các mục liên quan trong hai tài liệu gốc cho từng bước. Xác minh Git và đầu vào thực. Dùng [chess-task](.agents/skills/chess-task/SKILL.md) và [skill theo chuyên môn](.agents/README.md).

Với Hậu, dùng hình thể Front và bộ xương biến dạng đã chốt theo ADR-013, 015 và 017. Mẫu T/A chỉ dùng để đối chiếu lịch sử. Khi đổi model, rig, tư thế hoặc bản xuất, chạy các kiểm tra tương ứng trong README và `rig_queen.py -- --check-sync` sau khi có đủ các cảnh. Không cập nhật dấu khóa chỉ để vượt kiểm tra.

Chỉ triển khai mốc chủ dự án đã mở. Hỏi khi thiếu thông tin ảnh hưởng kiến trúc, dữ liệu được duyệt hoặc phạm vi. Ghi thay đổi quyết định bằng ADR. Viết tài liệu hệ thống bằng tiếng Việt. Giữ tên kỹ thuật và mã yêu cầu.

Dùng Blender CLI với `--factory-startup --disable-autoexec --python-exit-code 1`. Chạy lệnh trong [README](README.md). Không ghi đè nguồn, không lấy tệp từ validation để sản xuất, không đưa bản thử vào game-ready. Không vá chỉ số đỉnh hoặc tạo biến dạng riêng cho từng clip. Kiểm tra diff, kết quả thực và giới hạn trước khi bàn giao. Chủ dự án duyệt mỹ thuật và mở mốc tiếp theo.
