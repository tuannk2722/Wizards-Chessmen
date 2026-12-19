# Hậu · Đứng lên và ngồi xuống 3B

Chủ dự án yêu cầu làm phẳng chân đế, giữ ngai đứng yên, cho Hậu bước ra trước rồi lùi về. Codex thực hiện và tự rà soát theo [ADR-016](../decisions/016-throne.md) và [ADR-017](../decisions/017-queen-posture.md). Chưa có rà soát kỹ thuật độc lập hoặc duyệt mỹ thuật 3B. Dùng công cụ cục bộ, không dùng credit dịch vụ.

## Cách xem

Chạy [quy trình 3B](../../README.md) nếu chưa có tệp cục bộ. Mở `validation/latest/queen-posture/index.html` trong Chrome. Dùng **Toàn bộ** để xem nhịp chuyển động. Chọn từng đoạn và **0,25×** khi kiểm tra điểm tựa. Mở `motion.blend` cùng thư mục để xem các mốc trên Timeline hoặc chỉnh điều khiển.

| Góc | Chi tiết cần xem |
|---|---|
| Nghiêng, có trang phục | Hậu cúi trước khi rời ghế. Vạt sau rời chân đế, khép về phía chân khi đứng và mở lại khi lùi. |
| Nghiêng, ẩn trang phục | Hai chân lần lượt nhấc và đặt xuống. Đối chiếu vị trí lòng bàn chân với lưới sàn. |
| Trước và chéo | Tay phải rời đùi, tay trái thu khỏi tay vịn. Nhìn nách, đường ráp ngực và độ ép của hai ống tay khi đặt tay trở lại. |
| Sau | Ngai đứng yên, hông rời mặt ghế. Hoa văn lưng và hai bên ngai giữ nguyên. |

## Nhận xét khi xem

- Phiên bản đầu cho gót và vạt sau lọt vào chân đế. Đã thu phần nhô và dùng bước ngắn. Ảnh nghiêng bản mới thấy khoảng hở giữa váy và ngai khi đứng. Mặt trước chân đế còn đường viền mảnh. Mã băm bản ngai lần này là `d31c85a006d7d79827a5476e1cd7a9eb91344351a78a22a3d6a4c14bc7fa4010`.
- Đã sửa tình trạng tay áo quệt tay vịn, đầu gối xuyên vạt trước và vạt sau quệt đế khi đổi chân. Khi xem chậm còn thấy nét ráp ở vai và ngực. Tay trái giữ gần tay vịn lâu hơn tay phải. Sau khi nhả, bàn tay đi theo cánh tay, chưa có mô phỏng lực chống tay.
- Gấu dài che hầu hết bàn chân. Bước ngắn giữ đế gần ngang, còn cứng khi xem riêng chân. Nhịp về dùng lại đường đi với thời gian và độ cúi khác. Đây là bài chuyển tư thế trên sàn phẳng, chưa kiểm chứng dáng đi đường dài, cân bằng vật lý, chuyển động trên dốc hoặc tương tác cầm ngai.

## Bằng chứng kỹ thuật

Dùng Blender 5.3.0, Three.js 0.187.0 và Chrome 159. Chạy lệnh trong README cho kiểm thử Python và Node, dựng model, rig, bản ngồi, 3A và 3B. Đã thử tạo lại bài 3B ở thư mục riêng và đối chiếu hộp bao cùng trọng số hình dạng. Bản dựng web tĩnh có cảnh báo kích thước gói Vite. Chưa đánh giá tải toàn bàn.

- `motion.json` ghi mã băm đầu vào và BLEND, mốc thời gian, hộp bao, trọng số và lỗi. Mở lại cảnh để kiểm tra giao tam giác, sàn, chuyển động chân, vị trí ngai và sự trùng khớp hai đầu với dáng ngồi cùng dáng giữa với 3A sau tịnh tiến. Kiểm tra theo khung, chưa bao phủ mọi thời điểm nội suy.
- `export.json` lưu kết quả sau khi đọc lại `motion.glb`. Kiểm tra hộp bao và mức hiệu chỉnh ở mỗi khung. Bản xuất ban đầu tách nếp áo khỏi chuyển động xương. Đã gộp chung và kiểm tra phát lại. Hộp bao không chứng minh mọi đỉnh đều giống nhau.
- `browser.json` ghi kiểm tra Khronos và mẫu đối chiếu Three.js. Hai ghi chú nút trống ứng với Grip_L và Grip_R. Playwright thử các góc, tốc độ, thanh thời gian, hiển thị trang phục, khung nhìn di động và phục hồi sau dữ liệu lỗi.
- Xem `frame-*.png` từ Cycles, `playback.png` khi Chrome đang phát, `clothed.png` và `unclothed.png` theo mốc. Ảnh riêng của ngai trong `validation/latest/throne`. Tệp BLEND, GLB và ảnh nằm ngoài Git.

**Kết luận** — Sẵn sàng duyệt chuyển tư thế 3B. Chưa chuyển vào game-ready.
