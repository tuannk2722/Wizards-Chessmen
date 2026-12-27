# Vua M2 · Chốt dáng đứng và bề mặt

Ngày 27/12/2026 trên nền `769bd39`. Theo yêu cầu chốt của chủ dự án, Codex chỉnh tư thế, cài trực tiếp và tự kiểm. [ADR-041](../decisions/041-king-m2.md) · [Lệnh kiểm](../../README.md#king-m2) · [Bước chỉnh tay áo trước đó](royal-m2.md).

## Đầu ra

- [Khóa M2](../../assets/characters/king/runtime.json) ghi 54.442 tam giác, chín lớp, 63 xương. Dùng `assets/characters/king/runtime.blend` và ba PNG trong `textures/`. Mở `assets/animations/humanoid/king/model.glb` trực tiếp thấy tư thế đứng. Tệp 8.616.436 byte có SHA-256 `e78a71e61b4b54b9d9b78f27501283c0f0e4361fb4c4f66bc11acf5409b505c4`. Lần xuất lại có tiếp tuyến Body lệch tối đa 0,00010002. Giữ nguyên toàn bộ BIN của bản đã chỉnh tay áo, đã so bố cục và dữ liệu từng vùng trước khi thay. Đổi tư thế ở phần JSON của GLB.
- `manifest.json` trỏ đến sáu clip rời. `stage.glb` lưu chuyển động đã lấy mẫu và đạo cụ. 6C lấy ngai và điểm gắn kiếm cùng bao, 6D chỉ tải nhân vật và clip. `20/` giữ nguyên ba tệp Vua 6C cũ. [Khóa 4D](../../assets/characters/king/runtime-4d.json) trùng Git trước khi thay. Hậu và Mã giữ nguyên.
- Xem `artifacts/royal-m2/r2/index.html` và `king/compare.png` cùng lượt. Bên trái là trước chỉnh tư thế, bên phải là sau, F0 và F46. Các tệp BLEND, GLB, PNG, clip và trang ngoại tuyến nằm ngoài Git. Cần sao lưu gói cục bộ khi chuyển máy.

## Tư thế và tiếp xúc

Trước đây góc khép và gập cùng bị nhân với hệ số hoạt động, trở về 0 khi dừng. Hiện hai vai khép 9,5°, khuỷu gập nền 19°, cổ tay và năm ngón thả lỏng, nếp choàng dùng Fall và Cap. Khi đi vẫn giữ độ trễ 3 và 5 khung. Cổ tay trái X ở F0, F120, đầu hai lượt quay và lúc đứng thẳng trong Posture là 22,458 mm, so với 22,194 mm ở Walk F25. Lúc tì ngai, ưu tiên thế đỡ tay. Trong Handle, giữ tay phải nắm chuôi và khép tay trái.

| Clip | Khung Blender | Nội dung xem |
|---|---|---|
| Walk | 0–120 | Đầu, F18, F25, F46, F74, F88 và cuối |
| TurnLeft, TurnRight | 121–210, 211–300 | Khung cục bộ 18, 45 và 74 |
| Posture | 301–497 | Tì, nhả, đứng, trở về và tì lại |
| Handle | 498–618 | Trước khi nâng, siết, nâng và hạ |
| Stand | 619–709 | Hai đầu và giữa nhịp thở |

Kiểm BVH hai ống tay ở 710 khung trong `king/contacts.json`. Không thấy tự xuyên hoặc cắt Robe. Giữ giao ở đường ráp và vai đỡ choàng. Ống tay phải chạm đai trong 99/121 khung Handle như lượt trước, không thấy lộ đai trên mặt ống ở góc kiểm. Ảnh Cycles trong `king/blender/`, Chrome trong `chrome/king-*`. Đã soi chính diện, hai bên, sau, chéo, lòng ống, tay vịn, chuôi kiếm và các lớp ẩn trên Chrome. Viền cổ tay rõ, tay đứng khép hơn và đầu ngón hơi cong. Không chấm điểm mỹ thuật thay chủ dự án.

## Tự kiểm

- Blender 5.3 mở lại bản cài và nhập GLB chưa phát clip. So hai chiều theo đỉnh gần nhất trên từng lớp, lệch tối đa 0,000508 mm ở choàng. Kiểm ma trận và morph tại 16 mẫu so với cảnh điều khiển, sai khác lớn nhất 0. glTF Validator mô hình 0 lỗi và 0 cảnh báo.
- Chrome 159, `artifacts/6c/m2/web-1798344716733/`. So 63 đầu xương trên toàn bộ 710 khung Vua với Blender, lệch tối đa 0,000076 mm. Walk trượt tối đa 0,00375 mm ở mẫu trụ. Kiểm cả hai phe, phát thuận nghịch 1× và 0,25×, thử lỗi 404 rồi phục hồi, đối chiếu 20k và Hậu. Khi dừng bộ trộn, sai khác lớn nhất của phần tử ma trận và morph mặc định với Walk F0 bằng 0, với Stand F0 dưới 0,000002.
- `artifacts/6d/queen-m2/chrome-1798344674490/`. Mỗi quân qua 56 đường đi. Vua trượt chân tối đa 0,260 mm, sai lệch tại mối nối dưới 0,000037 mm, thử rẽ trái và phải. Hai cỡ khung đứng và đi khoảng 60 FPS, p95 16,9 ms trên máy này. Ba tệp trang trực tiếp khớp ngoại tuyến. Không suy rộng số đo này cho cả bàn.
- `artifacts/king-m2/` giữ nhật ký, tọa độ Blender và kết quả kiểm. Ruff, 28 bài Python, 8 bài Node, khóa M2 cả ba quân, đối chứng 4D, `--check-sync` và `--check-studies` của Hậu đều qua. Chưa chạy lại toàn bộ bài tải 32 quân, chưa xem liên tục mọi khung ở mọi góc trong Blender. Xử lý tại máy, 0 credit, chưa mở phát hành.

## Dọn sau đồng bộ

Đã so SHA-256 của bản cài, bản r2, hai trang 6C–6D và các kết quả kiểm trước khi dọn. Chuyển 429 tệp tạm (1.031.476.533 byte) vào Thùng rác, gồm bản dựng trung gian, ảnh trùng, mẫu bake và mã thử. Nhật ký `artifacts/king-m2/cleanup.json` ghi đường dẫn, dung lượng và SHA-256. Giữ bản r2 hiện hành, bề mặt chi tiết `tailored.blend`, cảnh điều khiển, khóa 4D, đối chứng 20k và bằng chứng kiểm.
