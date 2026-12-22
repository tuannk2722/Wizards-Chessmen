# ADR-031 · Hợp đồng nhân vật, tái dựng và thử nghiệm sau 5E

Ngày 22/12/2026. Chủ dự án đã chốt phạm vi kỹ thuật. [Kết quả và giới hạn](../validation/step0.md).

## Chốt ngày 22/12/2026

Chủ dự án đóng Bước 0. Duyệt bản thử Vua 20k 1K của Body, HairBeard, Crown và Tunic, giữ áo choàng mượt. Hậu giữ các ngoại lệ tiếp xúc đã ghi trong hồ sơ 3B.5 và 5C ở phạm vi thử nghiệm. Bản duyệt riêng được nhận diện theo [SHA-256 trong biên bản](../validation/step0.md). Không thay khóa 4D hoặc biến bản thử thành nguồn sản xuất. Với trang 4D, dùng lại bóng cho cùng tư thế dưới ánh sáng cố định. Giữ cập nhật theo khung khi quân di chuyển và giữ mức Vừa làm khuyến nghị.

## Bối cảnh

Hai cấu hình cùng khai phiên bản 1 nhưng khác cấu trúc. Việc tách Front làm dấu kiểm tra một tệp mất hiệu lực. Một GLB khác byte có thể do cách đóng gói hoặc do bề mặt thật đã đổi. Các trang 3B.5 và 4D cũng cần cùng một cách bật hậu xử lý để đo chi phí.

## Quyết định A · Cấu hình và mã

- [Schema v2](../../assets/characters/character.schema.json) quy định `schemaVersion`, `id`, `label`, `family`, `root`, `source`, `collections` và `extensions`. Nguồn dùng đường dẫn tương đối trong danh mục nguồn. Mỗi lớp chỉ xuất hiện một lần. Trường riêng nằm trong `extensions`, cấm ghi đè trường chung. Vua có phần mở rộng rỗng. Hậu giữ thông tin giải phẫu, tư thế, nhãn lớp và đối chiếu lịch sử. `source` của Hậu là đầu vào dựng Front. Quyết định hình thể tại ADR-013, 015 và 017 vẫn có hiệu lực.
- Python và Node cùng đọc schema, kiểm tra các ràng buộc khi nạp và cung cấp trường mở rộng cho mã cũ. Cấu hình v1 phải di chuyển. Phiên bản manifest xuất và hợp đồng đạo cụ độc lập với phiên bản cấu hình.
- `standing.py` điều phối dựng và duy trì điểm nhập cũ. Phải kiểm tra cả tệp này và nhóm `front_*.py`. Dựng lại biên bản 3A–3B từ cảnh thực khi nhóm thay đổi. Dùng chung phần chuẩn bị bản sao, phục vụ tệp và vẽ bàn. Giữ trang, lệnh và ca thử riêng của từng mốc.
- Giữ cha Blender và modifier cùng trỏ đến rig khi bộ xuất xác định skin. Chỉ tách node trong cây glTF tạm và giữ thứ tự duyệt. Cần thử lại hook của trình xuất khi nâng cấp Blender.

## Quyết định B · Đối chứng

Mặc định và khi phát hành phải khớp SHA-256 gốc. Chỉ cho phép `--qa-threads N` trong thư mục mới dưới `artifacts` của bản dựng sạch. Bản chuẩn trong `validation/latest` chỉ để so sánh. Xác thực SHA của bản chuẩn trước khi so nếu bản dựng khác byte. Thiếu hoặc sai chuẩn thì dừng. Cấm lấy bản chuẩn thay cho sản phẩm dựng.

Đối với GLB nhúng, cho phép khác trình tạo, thứ tự khóa JSON, vị trí tuyệt đối của các bufferView và đệm ngoài view. Giữ cấu trúc, số phần tử, min/max, thứ tự chỉ số, da, xương, trọng số, dữ liệu thưa, ảnh và hoạt ảnh. Chỉ so gần đúng thuộc tính float đóng liên tục, không dùng chung view, với sai số tuyệt đối tối đa `1e-7` m cho POSITION và `1e-6` cho NORMAL, TANGENT và TEXCOORD_0. Các view khác so từng byte. PNG rời vẫn khóa SHA. Thay topology hoặc UV vượt dung sai phải điều tra riêng. Giữ số luồng lịch sử cho hai bước giảm lưới Vua đã thấy khác hình học.

## Quyết định C · Bốn thay đổi có giới hạn

1. Thử tách mô hình và clip 20k từ bản thử 5C–5D đã xác thực, mỗi quân một GLB và các track theo tên node trong `artifacts/step0/clips`. Chỉ sử dụng nội bộ để đo và xem.
2. Three.js chỉ nhận lệnh xác nhận, cho phép đổi hướng trong bước đi và thử gắn hoặc nhả vật. Chưa có luật cờ, giải quyết va chạm hay hợp đồng điều khiển game.
3. Khoanh vùng trên Hậu bằng ảnh và số đo. Thử normal map Vua ở thư mục riêng. Cần chủ dự án duyệt trước khi đổi hình thể, UV chính thức, trọng số hoặc động tác.
4. Trang thử Cao mặc định tắt hậu xử lý, cho phép bật lại. Đối chiếu bốn rig với hai rig và hai quân nghỉ tĩnh ở cùng góc. Giữ chế độ cũ để đo.

Các quyết định này không mở toàn bộ giai đoạn 6. Không thay tag, khóa hoặc đưa mẫu thử vào game-ready.
