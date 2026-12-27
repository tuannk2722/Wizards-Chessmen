# ADR-041 · Bản hiển thị và tư thế đứng Vua M2

Ngày 27/12/2026, chủ dự án yêu cầu chốt [Vua M2](../validation/king-m2.md) sau khi sửa tay áo và đồng nhất dáng nghỉ với bước đi. Áp dụng cho VIS-03 và thư viện hiển thị 6C–6D. Thay lựa chọn mặc định 20k của [ADR-027](027-king-runtime.md) trong phạm vi này. [Khóa 4D](../../assets/characters/king/runtime-4d.json) tiếp tục áp dụng cho các phép đối chiếu lịch sử.

- Dùng [Vua 54.442 tam giác](../../assets/characters/king/runtime.json), chín lớp, 63 xương, normal 2K, màu ngà và nhám 1K, Ivory và Crimson theo KHR_materials_variants. Đạo cụ tính riêng.
- Giữ tư thế gắn xương, ma trận gắn ngược và thứ tự xương 4B. Dáng đứng hiển thị dùng cùng góc nền của bước đi. Lấy mẫu đầu Walk để đặt biến đổi cục bộ của xương và trọng số morph mặc định trong GLB. Khi dừng, triệt tiêu dao động theo pha, giữ góc nền. Cách này giữ nguyên trọng số da, tránh áp hai lần góc gập khi phát clip.
- Giữ lời giải tiếp xúc tay vịn và chuôi kiếm. Tên Stand trong thư viện tương ứng đoạn Idle trong cảnh Blender. Dùng Stand, Walk và hai lượt quay trong 6D. Xem Posture và Handle với đạo cụ trong 6C. Chưa mở bài chiến đấu của Vua.
- Giữ tệp M3B, Master 4A–4B, cảnh sản xuất 6C cũ và 20k để đối chiếu. Khi dựng lại không dùng đầu ra kiểm thử làm nguồn hoặc thay mã băm để bỏ qua khác biệt.
