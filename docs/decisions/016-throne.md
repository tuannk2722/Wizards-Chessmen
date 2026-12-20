# ADR-016 · Mặt trước chân đế ngai

Chủ dự án yêu cầu sửa đè bản ngai hiện tại khi thử đứng dậy ở 3B. Chân đế nhô ra sau gót Hậu ngay khi ngồi. Thay quyết định giữ nguyên hình học ngai ở ADR-011 trong phạm vi chân đế. Giữ ngai là vật rắn độc lập theo *tài liệu.md* §6 và *tài liệu thêm.md* §10.

- Chốt mặt trước theo `assets/props/throne/prop.json`. `blender/props/throne.py` thu phần nhô, giữ độ nổi rất nhỏ ở viền để các tam giác không chồng lên nhau. Mặt đáy vẫn ở sàn. Giữ UV, normal map, hoa văn, điểm cầm và vị trí tay vịn.
- Dựng lại từ bản sao của nguồn 04 ở mỗi lần build. Kiểm tra riêng bản ngai gắn trong cảnh ngồi với cùng quy tắc, đối chiếu các góc tam giác và UV. Giữ nguồn 04 và lịch sử cũ để truy nguyên.
- Codex thực hiện và tự kiểm tra. Ảnh Cycles trong `validation/latest/throne` và trang ngồi trong `validation/latest/queen-rig`. Nhìn gần còn vệt viền trang trí ở mặt trước. Phiên bản đầu bị tự giao bên hông đã bị loại. Bản hiện tại qua kiểm tra bề mặt và điểm tựa tay. Chưa có người kiểm tra độc lập.
