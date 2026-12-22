---
name: chess-task
description: Dùng cho công việc Wizard’s Chessmen từ tài liệu, tài sản, chuyển động đến game, kiểm tra và bàn giao.
---

# Thực hiện một yêu cầu

1. Đọc [quy tắc gốc](../../../AGENTS.md), [phạm vi hiện tại](../../../docs/SPEC.md) và các mục bắt buộc được dẫn ở đó. Kiểm nhánh, Git, phiên bản và đầu vào trên đĩa.
2. Ghi việc được giao, mã yêu cầu, mốc, quyết định liên quan, dữ liệu phải giữ, người làm, người kiểm và tiêu chí kết thúc. Tra [sổ ADR](../../../docs/decisions/README.md) và [skill chuyên môn](../../README.md). Không suy ra lệnh thực hiện từ lộ trình.
3. Đọc mã và biên bản thật. Chọn [nhóm kiểm tra](../../../docs/QA.md) và [lệnh](../../../README.md) trước khi sửa. Với animation, áp dụng [quy trình trực quan](../../../docs/ANIMATION.md). Với 6A, ghi cả công sức chủ dự án theo [phiếu đo](../../../docs/STAGE-6.md).
4. Thực hiện và tự kiểm đến khi hoàn thành phạm vi. Khi thiếu điều kiện, làm tiếp phần độc lập, nêu đúng chỗ bị chặn. Không thay nguồn, khóa hay tiêu chí để báo đạt.
5. Kiểm diff, mở bằng chứng, ghi lệnh và kết quả thật theo [mẫu bàn giao](../../../.github/pull_request_template.md). Tách tự rà soát, phản hồi độc lập và phê duyệt của chủ dự án. Không tự đẩy lên GitHub.
