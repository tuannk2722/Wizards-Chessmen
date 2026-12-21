# ADR-026 · Ngai và điểm tì của Vua

Ngày 22/12/2026, chủ dự án yêu cầu thay toàn bộ ngai đang dùng của Vua, cho lưng sát tựa, đặt hai bàn tay tự nhiên và duỗi nếp nhô dưới khuỷu khi cầm kiếm. Ba ảnh trong trao đổi 4C lần lượt chỉ vùng vải, dáng ngồi cũ và mẫu ngai. Điều chỉnh riêng phần liên quan trong [ADR-023](023-king-form.md) và [ADR-025](025-king-motion.md).

- [Dựng ngai](../../blender/props/king_throne.py) thành một khối kín, vuông cạnh, bo nhẹ. Bệ có rãnh dọc, tựa có hai xoắn đối xứng, mỗi bên có phù điêu thú đan dây hướng ra trước. Ảnh không cho thấy mặt sau. Dùng lại dải xoắn và thêm hai dải đan khép kín ở lưng. Bảo toàn tên, vật liệu và gốc sàn. Giữ M3B gốc và ngai Hậu riêng.
- Dựa trên khớp của Vua 4B khi hai đế giày chạm đất, đặt mặt ngồi ở 26,4 mm, hai tay vịn ở 37,8 mm. Mặt ghế rộng lọt lòng 30 mm, sâu 24,8 mm. Trong 4C, tịnh tiến riêng ngai theo Y −3,7 mm để mặt tựa trơn ở Y 6,1 mm. Giữ khoảng dành cho lớp choàng ép giữa lưng và tựa. Các [điểm gắn](../../assets/props/king_throne/prop.json) vẫn ở tọa độ cục bộ của ngai.
- Chọn phương án tì hai bàn tay lên mép tay vịn. Dùng góc cẳng tay riêng theo hai cổ tay 4B. Cho phép lún nông ở lòng bàn tay, ép vải dưới cẳng tay, lưng và chỗ ngồi. Bàn tay nhấc khỏi mép trước khi thân rời ghế. Kiểm tra lại khi ngồi xuống.
- Điều chỉnh `Fold` theo mặt ghế. Hai cặp kênh `Fall` và `Cap` phụ thuộc góc khép và đưa tay về trước của mỗi bên, dùng chung ở mọi bài. Giữ hình thể nghỉ, trọng số, điểm cầm kiếm và khung xương. Chưa mô phỏng vải động.

Xem [kiểm chứng và giới hạn](../validation/king-motion.md). Chủ dự án đã duyệt bản sửa 4C ngày 22/12/2026.
