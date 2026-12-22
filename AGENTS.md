# Quy tắc làm việc trong Wizard’s Chessmen

## Trước khi sửa

1. Đọc [SPEC](docs/SPEC.md), [ADR-011](docs/decisions/011-foundation.md), [báo cáo nền](docs/validation/foundation.md), [ADR-032](docs/decisions/032-animation-workflow.md) và yêu cầu mới nhất của chủ dự án. Dùng [chess-task](.agents/skills/chess-task/SKILL.md) và [skill theo chuyên môn](.agents/README.md). Kiểm tra `git status -sb`, `git log -1 --oneline`, thay đổi chưa lưu, tệp thật, phiên bản và phụ thuộc. Không dựa riêng vào trí nhớ hội thoại.
2. Xác định mốc được mở, mã yêu cầu, đầu ra, phần phải giữ nguyên, phép thử và người duyệt. Phân biệt kế hoạch được duyệt với giao việc thực hiện. Chỉ triển khai phần chủ dự án đã mở. Khi chủ dự án giao rõ, thực hiện trong phạm vi đó, không yêu cầu duyệt lại việc đã cho phép.
3. Đọc lại các mục liên quan trong hai [tài liệu gốc](docs/decisions/README.md) cho từng bước. Đối chiếu ADR, biên bản và mã hiện hành. Nếu máy thiếu tài liệu gốc, ghi giới hạn, dùng phần đã xác nhận trong kho và chỉ hỏi phần thiếu có ảnh hưởng quyết định. Không dùng đề xuất cũ thay quyết định mới.
4. Yêu cầu trực tiếp mới của chủ dự án điều chỉnh phạm vi trong giới hạn được phép. ADR thay thế áp dụng đúng phần đã đổi. SPEC quản lý trạng thái, [yêu cầu](docs/REQUIREMENTS.md) quy định đích, biên bản chứng minh kết quả ở thời điểm ghi. Khi chúng mâu thuẫn, kiểm chứng trước. Hỏi trước quyết định chưa rõ về kiến trúc, API, schema, lưu trữ, dữ liệu đã duyệt hoặc phạm vi. Tự xử lý chi tiết nhỏ có thể suy ra an toàn.

## Chọn tài liệu theo việc

| Việc | Đọc và áp dụng |
|---|---|
| Nguồn, model, trang phục, rig, xuất | [ASSETS](docs/ASSETS.md), ADR và biên bản đúng quân |
| Diễn xuất, chuyển rig, tiếp xúc | [ANIMATION](docs/ANIMATION.md), [giai đoạn 6](docs/STAGE-6.md), tham chiếu và lỗi cũ |
| Trình duyệt, ghép clip, luật, camera, hiệu ứng | [GAME](docs/GAME.md), [Bước 0](docs/validation/step0.md), script và bài kiểm thực có |
| Mọi bàn giao | [QA](docs/QA.md), [lệnh README](README.md), [mẫu bàn giao](.github/pull_request_template.md) |

## Giữ nguyên dữ liệu và giới hạn kỹ thuật

- Làm thay đổi nhỏ nhất đủ giải quyết yêu cầu. Theo cấu trúc sẵn có. Không thay công nghệ, mở rộng mốc, cài dịch vụ hay sửa phần không liên quan. Không ghi đè nguồn, chỉnh dấu khóa để vượt kiểm tra, lấy kết quả QA làm nguồn sản xuất hoặc đưa bản thử vào game-ready.
- Hậu dùng Front và xương biến dạng theo ADR-013 cập nhật, 015, 017. T/A chỉ đối chiếu lịch sử. Giữ khóa Hậu 3F và Vua 4D. Không vá chỉ số đỉnh hay biến dạng riêng từng clip. Khi đổi model, rig, tư thế hoặc bản xuất Hậu, chạy kiểm tra tương ứng trong README và `rig_queen.py -- --check-sync` sau khi đủ cảnh. Kiểm hồi quy phần dùng chung ở cả hai quân.
- Blender CLI phải có `--factory-startup --disable-autoexec --python-exit-code 1`. MCP phục vụ thao tác trên bản làm việc đã xác minh. Không làm mất cảnh chưa lưu. Dùng quyền tối thiểu, không lộ bí mật trong Git, log hoặc ảnh. Kiểm quyền sử dụng và chia sẻ dữ liệu, ghi chi phí theo ADR-004.
- Dùng `artifacts/` cho dữ liệu tạm riêng từng lượt. Kiểm trước khi chạy lệnh có đích cố định. Sau khi chủ dự án duyệt mốc, ghi biên bản rồi dọn đúng dữ liệu tạm của lượt đó. Xác minh đường dẫn tuyệt đối, nguồn gốc và phụ thuộc. Giữ tệp chưa rõ chủ, nguồn, khóa đối chứng, bản đang dùng và chứng cứ được yêu cầu lưu. Không xóa hàng loạt theo danh sách Git bỏ qua.

## Trách nhiệm thị giác

Agent tự tìm và sửa lỗi trước khi trình duyệt. Đối chiếu từng vùng với tham chiếu trước sửa. Xác định chỗ tì, ép, khép hoặc chồng lớp theo lực. Cho phép lún cục bộ có lý do ở nách, vải và điểm tựa. Không tạo khe để giảm chỉ số giao. Kiểm xuyên lộ, rung, mất thể tích, trượt, dính sau nhả và vùng ngoài ngoại lệ. Ghi vùng, tư thế và lý do.

Sau mỗi lượt chỉnh so ảnh trước và sau cùng góc, tư thế, cận và toàn thân. Khi sửa model hoặc chuyển động, tự mở và xem kết quả thật trong Blender và bản xuất trong Chrome, chính diện, hai bên, chéo và sau. Kiểm trước, trong, sau tiếp xúc và chuyển tiếp hai chiều ở tốc độ thường và chậm. Khi sửa cơ thể hoặc trang phục, ẩn từng lớp xem các chỗ nối vai đến ngón, thân qua hông đến chân. Mặc lại, soi đáy, dưới gấu, lòng ống tay, độ dày mép và khoảng rỗng ở cả hai môi trường. Ghi tệp, góc, khung, nhận xét và lỗi còn lại. Chưa xem được hoặc còn lỗi nhìn thấy thì nêu rõ và không kết luận đạt mỹ thuật.

## Kết thúc

Chạy kiểm tra theo phạm vi, đọc diff kể cả tệp mới và thay đổi đã stage. Mở từng đích bàn giao bằng ứng dụng phù hợp. Báo phần đạt, lỗi, chưa chạy và giới hạn. Cập nhật biên bản khi có kết quả, ADR khi thay quyết định, SPEC khi đổi trạng thái. Viết tài liệu hệ thống bằng tiếng Việt, giữ tên kỹ thuật và mã yêu cầu. Không tự đẩy GitHub. Chủ dự án duyệt mỹ thuật và mở mốc sau.
