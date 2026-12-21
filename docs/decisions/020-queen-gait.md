# ADR-020 · Hậu 3D, đi và xoay tại chỗ

Chủ dự án đã duyệt 3D và mở [3E](021-queen-lift.md). Giữ ba bài độc lập làm đối chứng.

Ngày 20/12/2026, chủ dự án duyệt kết quả [3C](019-queen-grip.md) và mở mốc kế tiếp. Theo thứ tự *tài liệu thêm.md* §16 và bài vận động trong *tài liệu.md* §10, sau nắm mép ghế là đi tự nhiên và xoay tại chỗ, kiểm tra trang phục trong cả hai bài. Áp dụng ADR-013, 015, 017 và 018.

## Quyết định

- Dựng lại từ model Front bằng `bind` và `master.extend`. Giữ nguyên gốc nhân vật, lưới chuẩn, trọng số, 62 xương biến dạng và khóa 20k. Bước ngắn rời ngai ở 3B chỉ dùng để so sánh. Không lấy clip hoặc mốc chân từ Rig 05.
- Chọn bài thử đi một ô 60 mm theo −Y và hai bài xoay độc lập 90° trái, phải. Các khoảng cách, góc và nhịp này là lựa chọn cho phòng thử. Chưa quy định thời gian di chuyển của một nước cờ. Chưa làm bài nâng, đặt ngai, tư thế nghỉ hay đòn tấn công.
- Ghi chuyển động đường đi và hướng lên `CTRL_Root`. Hông hạ và chuyển trọng lượng trong hệ tọa độ đó. Tính đích cổ chân theo sàn, xoay bàn chân quanh mũi hoặc gót trong lúc đổi trụ. Giải hình học hai đoạn trong không gian và ghi góc FK. Giữ độ dài đùi và cẳng chân. Bàn chân là một khối theo rig hiện có.
- Khi đi, tay vung đối bên chân, vai xoay ngược hông và cổ tay theo sau. Khi quay, đầu và vai hướng sớm, mỗi chân mở hai lần 45°. Dùng chung điều khiển `SkirtKnee` theo độ tiến của gối và `SkirtHem` theo chuyển động trễ của gấu. Giữ các vùng chồng lớp đã có ở cổ, nách, vai, khăn và hai tà. Không cho phép gối hay giày xuyên váy.
- Giữ một action chỉnh sửa được và xuất SCENE theo pipeline hiện hành. Các bài bắt đầu từ Front, kết thúc ở vị trí hoặc hướng mới. Dừng ở cuối bài để tránh nhảy về gốc. Không phát xuyên ranh giới bài. Phát ngược chỉ để kiểm tra.
- Mọi cảnh thử, GLB và ảnh nằm tại `validation/latest/queen-gait`. Trình xem dùng lại cách hiển thị màu ngà và pháp tuyến của 3C. Máy quay theo đường của Root, lưới sàn cố định. Không dùng đầu ra QA để sản xuất hoặc chuyển sang game-ready.

## Điều kiện duyệt

Đối chiếu trực quan đủ năm góc, chân trụ, gấu váy, tay áo, khăn và phần bị che. So hai bản xuất, mốc đầu cuối, tiếp xúc sàn, trượt đế và chuyển tiếp. Giữ các bài trước làm hồi quy. Xem [lệnh dựng](../../README.md) và [kết quả](../validation/queen-gait.md). Chủ dự án duyệt mỹ thuật và mở mốc tiếp theo.
