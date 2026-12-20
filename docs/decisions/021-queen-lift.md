# ADR-021 · Hậu 3E, nâng, xoay và đặt ngai

Chủ dự án duyệt [3D](020-queen-gait.md) và mở bài tương tác kế tiếp theo *tài liệu.md* §6, §10–11 và *tài liệu thêm.md* §16. Áp dụng ADR-013, 015–020. Chỉ diễn tập phần cầm và chuyển ngai trên sàn phẳng. Giữ bài nắm ngai đứng yên 3C và ba bài đi, xoay 3D làm đối chứng.

## Quyết định

- Từ dáng Front phía sau ngai, thử hai lượt độc lập xoay trái và phải 90° trong 8 giây mỗi lượt. Dùng cùng bước mở chân của 3D với gốc Hậu xoay tại chỗ. Ngai đi theo cung tròn. Không tự lặp hoặc nội suy qua ranh giới hai bài. Chưa ràng buộc thời lượng của một nước cờ.
- Dựng lại từ model và ngai đã chốt. Dùng chung `prepare_rig`, `gait.pose`, `grip.animate`, thế ngón ôm mép và đích khuỷu của 3C. Tắt vung tay trong bước xoay có tải. Chùng gối trước khi nhấc và khi đón lực lúc đặt xuống. Phân phối góc cúi qua cổ và đầu để khăn theo má. Không thay lưới, xương, trọng số, khóa 20k hay thêm hiệu chỉnh hình thể theo bài.
- Trong `lift.py`, điều khiển `ThroneRoot` bằng tịnh tiến và quaternion. Tính tư thế hai cổ tay từ mốc cục bộ của ngai và độ lệch đến mép đã dùng ở 3C. Hai đích IK đã thừa hưởng hướng `CTRL_Root` nên chỉ dùng phần biến đổi tương đối với gốc đó. Dùng cùng phép quay cho độ lệch vị trí và hướng lòng tay. Giữ đế trên sàn tới khi khép đủ các ngón và đặt xuống trước khi mở tay. Cho phép nếp khuỷu, kẽ ngón, đệm ngón và mép ngai tì sát. Kiểm tra riêng tiếp xúc ngoài vùng, trượt, thay đổi kích thước và lúc nhả.
- Giữ action điều khiển trong BLEND, xuất SCENE theo quy trình dự án. Chuyển động được tính khi dựng, sửa đường đi ngai cần dựng lại đích tay. Không giải lực và ràng buộc động trong game. Dùng chung trình xem 3D và 3E, thêm tùy chọn bám tay, ẩn ngai và nhảy theo giai đoạn cho 3E.
- Giới hạn ở `validation/latest/queen-lift`. Không lấy kết quả kiểm thử làm nguồn sản xuất. Chưa ghép ngồi, đứng, đi vòng, tấn công, vỡ quân hay phát hành game-ready.

## Nghiệm thu

Kiểm tra 20k và Master, đế ngai, đế giày, khớp và bề mặt tay, trang phục, số kênh, nhập lại GLB và phát thật hai chiều ở Chrome. Xem [hồ sơ](../validation/queen-lift.md). Chủ dự án đã duyệt cả hai hướng xoay trên 20k và Master. Giữ 3E làm đối chứng cho [3F](022-queen-sync.md).
