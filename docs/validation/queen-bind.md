# Hậu · Lưu trữ lần thử đầu trước khi sửa đường ráp

> Báo cáo lịch sử. Các số liệu, ảnh và điều khiển được mô tả bên dưới thuộc lần thử đầu. Đầu ra cũ đã được thay tại chỗ. Xem [kết quả hiện tại và hướng dẫn](queen-master.md) theo [ADR-013](../decisions/013-queen-master.md).

**Kết luận ngày 19/12/2026** — Cả hai tư thế gốc đều sạch ở trạng thái ban đầu. Khi vận động, T có 13/61 mẫu giao mặt, A có 14/61. Giữ T làm nguồn và chưa chốt bind theo [ADR-012](../decisions/012-queen-bind-study.md). Chỉ đổi tư thế gắn xương chưa khắc phục được nách, viền tay áo và nếp váy.

## Xem kết quả

Mở `validation/latest/queen-bind/index.html` trực tiếp trong Chrome. Chọn **Hai tư thế gốc** để so T với A. Ở các mục khác, hai bên cùng hướng tới một tư thế. Kéo thanh mức thử, quay góc nhìn, ẩn trang phục và bật chấm đỏ để xem vùng lỗi. Mỗi chấm là tâm một mặt bên thứ nhất có giao, hiện cả khi bị che. Số hiển thị đếm cặp tam giác. Một mặt có thể giao nhiều mặt. Khi tắt trang phục, chỉ còn số lần tự giao của Body.

Trong cùng thư mục, mở `T.blend` hoặc `A.blend`. Xem mốc trên Timeline ở Pose Position, chuyển sang Rest Position để xem tư thế gắn. Mỗi bài đi từ dang ngang tới một đích rồi đặt lại. Các khung đặt lại bị loại khỏi thống kê. Trình xem phát qua lại các mẫu đo, 140 ms mỗi mức ở 1× và 560 ms ở 0,25×. Nhịp này chỉ phục vụ quan sát.

## Phép thử và giới hạn

- Kiểm tra SHA-256 của ba mẫu 04 và nguồn 54 mốc. So vị trí, thứ tự mặt, UV và mốc với model. Kiểm tra tương ứng chỉ số mặt và UV trước khi so đỉnh với hai mẫu đích. Dùng 4 mesh, tổng 43.047 tam giác. Giữ tách hai ống tay và váy. Không nhập ngai vào phép thử.
- Mỗi bản có 17 xương FK thử, trọng số chuẩn hóa tối đa bốn xương mỗi đỉnh. Cả hai dùng cùng đích ma trận tuyệt đối. Mỗi tư thế được tính từ nguồn. Thân trên còn cứng theo chậu. Dùng xương phụ kiểm soát phần rủ ống tay, cổ tay áo và hai vùng váy. Không vá đỉnh theo số thứ tự, không dùng biến dạng riêng cho từng bài.
- Bản A hạ tay 40° từ T với cùng phép trộn tuyến tính, sau đó gắn lại vào xương ở góc tương ứng. A có thể mất thể tích do hai lần trộn khi về ngang. Kết quả chỉ áp dụng cho cách chuyển này. Chưa so với A được nghệ sĩ dựng lại vùng vai.
- Một mẫu ngang chung và 10 bài × 6 mức. Xem góc trong [cấu hình thử](../../blender/characters/queen/bind_study.py). Góc được chọn để thử khả năng vận động. Mẫu ngồi gập hông 73°, giữ cẳng chân thẳng, dịch chậu theo gối. Các góc này chưa được duyệt làm dáng ngồi hoặc chuyển động trong game.
- Kiểm tra giao tam giác trên lưới Blender đã biến dạng, bỏ cặp tự giao chung đỉnh. Đây là phép đo rời rạc, có thể bỏ sót nếp gấp chung đỉnh, vật nằm hoàn toàn bên trong và giao giữa hai mức. Cột P95 đo phân vị 95 của độ thay đổi tuyệt đối chiều dài cạnh vùng vai so với nguồn T, tính theo phần trăm. Thước đo này ưu tiên độ trung thành với nguồn T. Không dùng riêng P95 để quyết định.

## Số liệu ở mức cuối mỗi bài

| Đích | Cặp giao T | Cặp giao A | Vai T P95 | Vai A P95 |
|---|---:|---:|---:|---:|
| Dang ngang | 0 | 0 | 0,0% | 10,5% |
| Hạ tay 40° | 0 | 0 | 25,1% | 25,1% |
| Đứng hạ tay | 141 | 138 | 39,1% | 40,5% |
| Giơ tay | 29 | 20 | 36,1% | 38,4% |
| Gập khuỷu 100° | 0 | 0 | 0,7% | 10,9% |
| Gập, duỗi và xoay cổ tay, ba bài riêng | 0 | 0 | 0,0% | 10,5% |
| Xoay cánh tay | 3 | 6 | 22,7% | 27,2% |
| Gập nhẹ | 0 | 0 | 5,9% | 10,1% |
| Ngồi thử | 754 | 775 | 38,4% | 39,7% |

**Các vùng cần sửa**

1. Nách và chỗ nối vai áo còn gập chồng khi nâng tay. Khi đứng, 110 cặp ở mỗi bản là giữa váy và hai ống tay. Khi ẩn áo, thân vẫn còn 1 cặp ở T và 2 ở A. Thử tách điều khiển phần vai áo, kiểm tra lại hướng cạnh vùng nách trước khi quyết định dựng lại cục bộ.
2. Mở rộng vùng chuyển trọng số khuỷu cho cả tay và ống tay đã loại giao ở bài gập 100°. P95 vùng khuỷu vẫn là 44,5%. Kiểm tra mất thể tích và bổ sung hỗ trợ xoắn dọc cẳng tay. Xoay cổ tay ở đây chỉ tác động quanh trục cẳng tay gần bàn tay.
3. Khi ngồi, mỗi bản có 12 cặp váy tự giao, 236 cặp thân với váy và 356 cặp hai ống tay với váy. Sai số căn trung bình bình phương so với các đỉnh của mẫu ngồi khoảng 2,90 mm ở thân, 7,48 mm ở váy, 3,80 và 3,72 mm ở tay áo trái và phải. Đây là sai lệch cả tư thế lẫn biến dạng. Cần kiểm tra riêng vạt trước, sau, vùng tiếp xúc đùi và độ mở ống tay.
4. Các vùng đo trên thân gồm vai 2.562 đỉnh, khuỷu 652, cổ tay 471, vùng đầu ngón 1.382, hông 618, gối 633, cổ chân 357. Vùng đo dựa vào tọa độ nguồn. Chưa đánh giá chuyển động từng đốt ngón, ngón cái đối diện, gót và mũi chân. Chưa kiểm tra giữ ngai, chuyển động liên tục, IK/FK, retarget lên Vua hay hiệu năng toàn bàn.

## Bằng chứng

Xem [lệnh chạy](../../README.md). Dùng cùng môi trường và hai tài liệu có mã băm trong [báo cáo nền](foundation.md). Blender 5.3.0, Three.js 0.187.0, Chrome 159.0.8154.108. Hai GLB có một chuỗi mẫu kiểm tra mỗi tệp. Validator báo 0 lỗi và 0 cảnh báo. Sau khi nhập lại Blender và đọc trong Chrome, kiểm tra tọa độ cực trị từng lớp với dung sai 0,001 mm ở toàn bộ 122 mẫu. Sai lệch lớn nhất đo trong Chrome dưới 0,0002 mm. Kiểm tra này không đảm bảo trùng từng đỉnh sau xuất.

- `measurements.json` ghi SHA-256, các mức, số cặp giao, tâm mặt, sai lệch so với mẫu, biên hình học và độ co giãn. `failedSamples` liệt kê các khung còn giao. `validator.json` và `browser.json` ghi kiểm tra bản xuất.
- `T.glb` 5.034.456 byte, `A.glb` 5.034.836 byte. Các ảnh Cycles có tiền tố T hoặc A. Chrome có ảnh hai tư thế gốc, thân khi giơ tay, gập khuỷu, đứng, ngồi ở năm góc và màn hình hẹp.
- Đã sửa lệch một khung khi nhập GLB và loại node cha armature thừa lúc xuất. Kiểm thử hồi quy bảo vệ các bài đang sạch. Lệnh chạy thành công cho biết đã tạo và kiểm tra được bằng chứng, không tự duyệt rig.
- Chủ dự án quyết định phạm vi. Codex thực hiện và tự kiểm tra. Chưa có đánh giá độc lập hay phê duyệt mỹ thuật cho lần thử này. Công cụ cục bộ, 0 credit dịch vụ. Chưa đưa bản thử vào nguồn sản xuất hay game-ready.
