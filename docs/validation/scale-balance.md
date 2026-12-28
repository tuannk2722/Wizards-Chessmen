# E · Cân đối sáu quân trên ô 70 mm

Ngày 29/12/2026, nền `f566619`. Chủ dự án mở E và yêu cầu xét cả Vua và Hậu đứng lên. Áp dụng §4.2, §5, §9–13 của `Downloads/plan.md`, SHA-256 `a8714836f223ad3add5fe08c46ebc59379c98b2c5c37079bd61994462f6b8112`. Git, [SPEC](../SPEC.md) và [ADR-053](../decisions/053-scale-rook.md) xác nhận D đã đóng dù kế hoạch còn mô tả việc làm Xe. Phạm vi VIS-02–04, VIS-06 và CAM-01 trong phòng duyệt.

## Chủ dự án đã chốt E ngày 29/12/2026

[Mở phòng chuẩn E](../../artifacts/scale-review/e-approved/index.html) · [Ảnh chủ dự án gửi](../../artifacts/scale-review/e-approved/selection.png) · [Bảng sau khi đặt mặc định](../../artifacts/scale-review/e-approved/balance/scale.png) · [Ngồi](../../artifacts/scale-review/e-approved/balance/rest-front.jpg) · [Đứng](../../artifacts/scale-review/e-approved/balance/stand-front.jpg)

Chủ dự án chọn trực tiếp sáu mức trên ảnh, SHA-256 `af5e344e6cfef3b25d5b22864ee0f2cc3ca62603d2c5ad0271d108ba2767d156`. [ADR-054](../decisions/054-scale.md) và [khóa E](../../assets/scale.json) thay đề xuất E2. Phòng mới mở đúng bộ này. Đổi thanh chỉ ảnh hưởng phiên xem. Đặt lại và tải lại đều trả về bảng đã duyệt.

| Quân | Tỷ lệ | Rộng | Sâu | Cao nghỉ | Cao đứng F92 | Dư xoay khi nghỉ |
|---|---:|---:|---:|---:|---:|---:|
| Tốt | 100% | 33,97 | 23,52 | 59,00 | — | 17,46 |
| Mã b7 | 102% | 44,40 | 59,75 | 93,69 | — | 5,05 |
| Tượng c4 | 100% | 38,20 | 33,39 | 97,00 | — | 12,72 |
| Xe d4 | 100% | 42,47 | 42,86 | 94,00 | — | 11,41 |
| Hậu | 94% | 37,94 | 45,76 | 76,81 | 94,10 | 6,63 |
| Vua | 95% | 44,32 | 46,77 | 80,28 | 105,46 | 4,53 |

Đơn vị mm, làm tròn sau khi nhân. Dùng một hệ số cho cả cụm và giữ nguyên tâm nghỉ. [Kết quả E](../../artifacts/scale-review/e-approved/balance/result.json) và [393 mẫu mỗi quân](../../artifacts/scale-review/e-approved/balance/sweep.json) đã tính tỷ lệ. [Đo nguồn](../../artifacts/scale-review/e-approved/metrics/result.json) và [Blender](../../artifacts/scale-review/e-approved/blender-balance/body.json) ở 100%. Mã có hệ số tổng 0,8874 so với GLB b7. Đã kiểm tỷ lệ gốc cụm ở đầu, giữa và cuối chuyển tiếp K03 tại chỗ trên cả hai phe.

- [Chu kỳ Vua, Hậu](../../artifacts/scale-review/e-approved/balance/pairs.jpg) giữ hai ngai cố định. Hậu đứng cao hơn Xe 0,11 mm và thấp hơn Tượng 2,90 mm. Ở F92, Hậu vươn trước 34,89 mm, Vua 38,33 mm. Cực đại khi chuyển tiếp là 35,39 mm ở Hậu F55 và 41,40 mm ở Vua F132. Bán kính lớn nhất 40,73 và 43,90 mm. Đáy thấp nhất −0,0059 và −0,0084 mm ở mẫu nội suy. So kích thước thân trong Chrome với 197 khung nguyên Blender đã nhân tỷ lệ, sai lệch dưới 0,00005 mm.
- [Đầu ván](../../artifacts/scale-review/e-approved/balance/start.jpg), giữa ván và cụm đông, hai phe, bốn góc, tổng cộng 24 tổ hợp. Khoảng hở giữa các hộp bao theo trục tách tối thiểu lần lượt 16,84, 13,18 và 18,45 mm. Không cắt vương miện. Ở 30°, Tốt che khoảng một phần tư diện tích hàng sau phía xa. Cần xét hướng và hàng xóm thực khi F được mở. Ví dụ Vua vươn trước 41,40 mm cộng nửa chiều sâu Mã 29,88 mm đã vượt cạnh ô. Chưa kết luận va chạm từ hộp bao.
- Codex kiểm lại theo [README](../../README.md#scale-balance). Bốn phòng b7, c4, d4 và e-approved khớp khi dựng trong bộ nhớ. Sáu tệp trang ngoại tuyến của lượt kế thừa mới trùng từng byte. Đã kiểm khóa runtime, khóa ván, TypeScript, Ruff và 28 bài Node. Giữ nguyên M3.3C–D r1, chưa mở F. Chi phí 0 credit.

Sau khi chốt, đã chuyển năm thư mục tạm e-dev, e-r1, e-final, e-seal và e-rebuild vào Thùng rác Windows sau khi kiểm đường dẫn và các bản sao nguồn. Giữ e-approved, e-r2, e-check, các phòng đã khóa và đối chứng r1.

## Lịch sử thử trước khi chốt · e-r2

Tất cả số đo và đánh giá bên dưới thuộc lượt so ba ứng viên trước khi nhận ảnh. E2 là đề xuất cũ. Dùng bảng đã duyệt ở đầu biên bản cho các lượt kế tiếp.

[Mở e-r2](../../artifacts/scale-review/e-r2/index.html) · [Chính diện](../../artifacts/scale-review/e-r2/balance/compare.jpg) · [Góc 63°](../../artifacts/scale-review/e-r2/balance/compare63.jpg) · [Đầu ván 30°](../../artifacts/scale-review/e-r2/balance/compare30.jpg) · [Cách thử và tái dựng](../../README.md#scale-balance)

### Ba phương án đã thử

Tỷ lệ trong bảng là phần trăm của từng mẫu kế thừa, áp dụng chung cho cả hai phe. Ba bộ do Codex đề xuất. Bấm E1, E2, E3 khi đang xem cùng một khung để so.

| Bộ | Tốt | Mã | Tượng | Xe | Hậu | Vua | Đánh đổi |
|---|---:|---:|---:|---:|---:|---:|---|
| E1 | 96 | 100 | 100 | 98 | 102 | 102 | Giữ độ lớn Mã, Tượng. Tốt che nhiều hơn ở góc thấp. Đỉnh mũ Tượng cao hơn vương miện Vua ngồi 10,81 mm. |
| **E2** | **92** | **97** | **97** | **94** | **103** | **102** | Mã, Tượng, Xe có diện tích nhìn từ sau gần nhau nhất. Hai ngai nổi rõ, khi đứng cả hai vương miện đều cao hơn Tượng. |
| E3 | 86 | 90 | 87 | 88 | 104 | 102 | Hậu ngồi cao hơn Tượng 0,58 mm. Tốt che ít nhất nhưng hàng quân thưa hơn và Tượng nhỏ đi rõ ở góc trên. |

E2 giữ rõ ngựa và giáo của Mã, sách và trượng của Tượng, mặt khiên và kiếm của Xe. Khi ngồi, cả hai vương miện thấp hơn đỉnh mũ Tượng. Đỉnh trượng ở 86,42 mm, gần ngang vương miện Vua. Khi đứng, Hậu cao hơn Tượng 9,02 mm, Vua cao hơn Hậu 10,11 mm. Tăng mạnh Vua để vượt Tượng khi ngồi sẽ thu hẹp khoảng xoay của ngai và làm Vua đứng quá lớn so với nhóm còn lại. Với bán kính gốc 32,071 mm, hệ số tối đa để còn 2 mm là 102,90%. Cả ba bộ thử dùng 102%. Dự phòng 2 mm là mục tiêu thử.

### Số đo E2 khi nghỉ

Rộng × sâu × cao và dư xoay tính bằng mm. Diện tích hình chiếu trực giao từng quân lấy Tốt E2 ở cùng góc làm 100%. Cột trước và sau đo ở 63°. Đo đủ trang phục và đạo cụ đi cùng.

| Quân | Rộng | Sâu | Cao | Dư xoay | Trước | Sau | Đỉnh |
|---|---:|---:|---:|---:|---:|---:|---:|
| Tốt | 31,25 | 21,64 | 54,28 | 18,86 | 100% | 100% | 100% |
| Mã | 42,22 | 56,82 | 89,10 | 6,52 | 141% | 163% | 240% |
| Tượng | 37,06 | 32,39 | 94,09 | 13,39 | 133% | 162% | 155% |
| Xe | 39,92 | 40,29 | 88,36 | 12,83 | 144% | 161% | 200% |
| Hậu | 41,57 | 50,14 | 84,16 | 3,92 | 238% | 196% | 318% |
| Vua | 47,59 | 50,21 | 86,20 | 2,29 | 273% | 227% | 347% |

[Đo gốc](../../artifacts/scale-review/e-r2/metrics/result.json) dùng `candidate` cho Mã b7, `n` cho Mã r1. [Kết quả ba bộ](../../artifacts/scale-review/e-r2/balance/result.json) dùng `n` cho b7. Kích thước và độ lệch nhân hệ số, diện tích nhân bình phương. Đáy nghỉ ở mặt bàn, hình học hai phe khớp. Tâm hộp bao ở tâm ô. So thêm tâm hộp đỉnh thấp trong 0,25 mm và trọng tâm ảnh đỉnh của thân theo phương pháp A–D. Ở E2, lệch trước/sau của hai tâm này lần lượt là +5,34 và −1,16 mm ở Tượng, −6,83 và −4,17 mm ở Xe. Trượng, áo và khiên làm hai phép đo khác nhau. Giữ gốc đã duyệt để so cùng điều kiện. Không dịch chân hay bù tâm theo từng tư thế.

### Vua và Hậu rời ngai ở E2

Dùng [Hậu M2](../decisions/040-queen-m2.md) StandUp F0–92 và SitDown F0–104 tiếp nhau, [Vua M2](../decisions/041-king-m2.md) Posture F0–196, cùng 30 Hz. Ở Blender, Hậu 210–302 rồi 423–527, Vua 301–497. Hai quân dùng chung đồng hồ để so. Đây là thao tác duyệt, chưa đưa vào ván. Tỷ lệ đặt ở gốc cả cụm, không đổi theo khung. Giữ ma trận ngai của tư thế ngồi. Vua trong Posture không mang kiếm hay bao của bài Handle.

| E2 | Thân đứng F92, rộng × sâu × cao | Sâu cả ngai F92 | Tầm trước F92 | Vươn trước xa nhất | Bán kính lớn nhất |
|---|---:|---:|---:|---:|---:|
| Hậu | 47,91 × 33,71 × 103,11 | 63,30 | 38,23 | 38,78 ở F55 | 44,63 ở F55 |
| Vua | 56,76 × 32,14 × 113,23 | 66,26 | 41,16 | 44,45 ở F132 | 47,14 ở F108 |

Mốc đo từ tâm ô lúc ngồi, +Z ra trước, đơn vị mm. **Vượt mép trước tối đa 3,78 mm ở Hậu và 9,45 mm ở Vua.** Bán kính khi nghỉ chỉ bảo đảm xoay trọn vòng ở tư thế nghỉ. Không dùng nó làm khoảng trống khi đứng. Ví dụ nếu Vua hướng thẳng vào Mã kề, 44,45 + 28,41 vượt bước ô 70 mm. Hai hộp bao chồng theo chiều sâu chưa chứng minh hai lưới chạm. F cần xét hướng thật, độ cao và thời điểm, nhất là khi nhường đường, nhập thành và chiến đấu.

[393 mẫu mỗi quân](../../artifacts/scale-review/e-r2/balance/sweep.json) từ F0 đến F196, cách nửa khung, có cả xương và morph. So kích thước thân tại 197 khung nguyên với [Blender](../../artifacts/scale-review/e-r2/blender-balance/body.json). Sai khác lớn nhất mỗi chiều dưới 0,00005 mm ở tỷ lệ gốc. Hai đầu cụm khớp hộp nghỉ trong 0,001 mm. Ma trận ngai giữ nguyên. Đáy thấp nhất giữa các khóa ở E2 khoảng −0,0064 mm và −0,0090 mm, chưa thấy xuyên lộ. Giữ sai số nội suy, không nâng cả cụm để né số đo.

Đã xem F0, 55, 92, 132, 196 ở chính diện, hai bên, chéo, sau trong Blender và [Chrome](../../artifacts/scale-review/e-r2/balance/pairs.jpg). Cổ tay nhả tay vịn, thân rời ghế, chân và gấu tiến ra trước, trở về ngai ở cuối. Từ sau, tựa lưng che chân khi ngồi và lúc mới đứng. Đã xem riêng từng quân, [đơn sắc và ẩn ngai](../../artifacts/scale-review/e-r2/balance/motion.jpg), phát thuận nghịch 1× và ¼× trong Chrome. Chưa xem bằng mắt từng nửa khung hoặc thử mọi hướng tiếp cận.

### Bàn và máy quay ở lượt thử

Kiểm 72 tổ hợp gồm ba bộ, [đầu ván](../../artifacts/scale-review/e-r2/balance/start.jpg), [giữa ván và cụm đông](../../artifacts/scale-review/e-r2/balance/boards.jpg), hai phía và bốn góc 63°, 48°, 30°, 89,99° ở 1440 × 900. Dùng máy phối cảnh của game ở hai góc cận. Hộp bao toàn chu kỳ của hai quân hoàng gia cùng hộp nghỉ bốn loại còn lại nằm trong khung, trị tuyệt đối tọa độ chiếu X/Y lớn nhất 0,9351 nếu làm tròn lên. Không thấy cắt đỉnh giáo hay vương miện. Khoảng cách tối thiểu theo trục tách hai hộp trên mặt bàn ở E1, E2, E3 lần lượt 10,60, 11,08, 11,99 mm, đều giữa Hậu và Xe ở giữa ván. Riêng E2 đầu ván còn ít nhất 14,12 mm. Chỉ kết luận trong ba thế và hướng mẫu.

Đầu ván đủ 32 quân, 16 Tốt. Tách hai hàng của phe xa máy và đo phần ảnh hàng sau bị hàng Tốt che bằng diện tích giao hai mặt nạ alpha. Số dưới đây là phần trăm lớn hơn giữa hai hướng chơi, theo cặp ngồi / đứng F92. [Bố cục hai phe](../../artifacts/scale-review/e-r2/army.jpg) giãn hàng để xem hình thể, không dùng đo che khuất.

| Bộ | 63° | 48° | 30° | 89,99° |
|---|---:|---:|---:|---:|
| E1 | 0 / 0,17 | 2,99 / 5,71 | 21,28 / 21,38 | 0 / 0 |
| E2 | 0 / 0,02 | 2,28 / 4,94 | 19,09 / 19,29 | 0 / 0 |
| E3 | 0 / 0 | 1,41 / 4,02 | 16,23 / 16,60 | 0 / 0 |

### Kiểm tra và giới hạn của lượt thử

- Codex thực hiện và tự rà soát. Hai lượt phân tích độc lập đối chiếu nguồn clip và đề xuất tỷ lệ. Chưa có nghiệm thu mỹ thuật. Hai tài liệu gốc trùng SHA trong [biên bản nền](foundation.md). Công cụ tại máy, 0 credit. Giữ nguyên các khóa 3F, 4D, b7, c4, d4 và ván r1.
- [Lệnh E](../../README.md#scale-balance) trên Blender 5.3.0, Python 3.14.2, Node 24.22.3, npm 11.19.1, Three.js 0.187.0, Vite 7.3.8, Playwright Core 1.65.2, Chrome 159.0.8154.113. TypeScript, Ruff, 28 bài Node, khóa ván và hai runtime qua. Dựng lại trong bộ nhớ ba phòng đã khóa trùng từng byte. Lượt `e-check` chạy lại [nhóm D](../../README.md#scale-rook) trên bản kế thừa 100%, gồm Blender và Chrome cả ba quân.
- Lượt e-r1 đọc tầm trước khi ma trận xương chưa cập nhật. E-r2 cập nhật trước khi đo và kiểm lại số hiển thị F92 với đỉnh thật của cả ba bộ. Kiểm bảng điều khiển, chuyển bố cục, đổi phe, tua, phát, đặt lại và tải lại. Thử chặn candidate.js, thấy báo thiếu và nạp lại thành công khi bỏ chặn. [Ảnh phòng](../../artifacts/scale-review/e-r2/balance/room.jpg), [960 × 720](../../artifacts/scale-review/e-r2/balance/laptop.jpg) và [390 × 844](../../artifacts/scale-review/e-r2/balance/narrow.jpg). Màn hẹp cần cuộn. Ảnh và dữ liệu nhị phân nằm ngoài Git.
- Giữ [ADR-051](../decisions/051-scale-knight.md), [052](../decisions/052-scale-bishop.md) và [053](../decisions/053-scale-rook.md). Chưa đổi hình thể, clip, bản xuất, tỷ lệ trong ván hay thông số camera. Chưa đồng bộ K03, va chạm, đòn, mảnh vỡ, âm thanh, phong cấp hoặc đo hiệu năng toàn ván ở các tỷ lệ mới. Các việc đó thuộc F sau khi chủ dự án chọn bộ và mở mốc.
