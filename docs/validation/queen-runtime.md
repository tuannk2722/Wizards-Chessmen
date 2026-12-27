# Hậu · Chi phí hiển thị 3B.5

> Sau 5E · [Kiểm tra lại vùng tì ghế và điều khiển hậu xử lý](step0.md). Giữ nguyên kết quả lịch sử bên dưới.

Ngày 20/12/2026, chủ dự án mở phép thử theo [ADR-018](../decisions/018-queen-runtime.md) trên nhánh `feat/queen-sit-stand`, nền `10bace2`. Codex thực hiện và tự kiểm tra. Chưa có rà soát độc lập. Chủ dự án duyệt bản 20k để tiếp tục phát triển. Không dùng dịch vụ trả phí. Giữ nguyên nguồn 04, Front, Master Rig, ngai và các bài 3A, 3B. Tại thời điểm đo chưa mở 3C. Xem [biên bản 3F](queen-sync.md) để đối chiếu các bài sau.

**Đã chốt 20k có pháp tuyến cho Hậu hoạt động. Trình xem mặc định dùng mức Vừa.** Giữ mức Thấp làm phương án dự phòng. 10k mất nhiều chi tiết và có cảnh báo dưới tay áo. 40k giữ đường bao tốt hơn nhưng chưa có atlas riêng. Chưa chốt khoảng cách tự đổi lưới.

## Đóng mốc và bàn giao

- Dựng lại 20k từ model Front trong thư mục tạm độc lập. Ba GLB, normal map và báo cáo 20.json trùng từng byte với lượt đã duyệt. BLEND khác thông tin lưu tệp. [Bảng khóa](../../assets/characters/queen/runtime-3b5.json) lưu SHA-256 của các bản xuất và số tam giác từng lớp. Lệnh `runtime:check` đối chiếu riêng 20k với bảng khóa và các kênh chuyển động gốc.
- 3C chờ chủ dự án mở và xác định phạm vi. Khi mở, giữ 3A và 3B làm bài hồi quy, dựng trên Master Rig rồi thử trên 20k. Kiểm tra lại ngón và hông khi chịu lực, vùng váy tì mép ghế và đốm pháp tuyến ở cận cảnh. Không mở rộng vùng cho phép để che cảnh báo. Đo lại toàn bàn khi Mã có rig thật.
- Kiểm tra khi đóng mốc gồm Ruff, 5 bài Python, 3 bài Node, đồng bộ rig, build web, smoke trình xem chung, điểm tựa, 3A, 3B và 11 cảnh runtime. Thử GLB sai trong thư mục tạm đã chặn thay thế và giữ tệp cũ. Chrome mở mặc định 20k/Vừa, khôi phục sau 404 và tải đủ bốn ảnh đối chứng. Lượt kiểm tra lại lúc 16:17 ghi 60,0 FPS và p95 17,0 ms trên bàn 32 quân mức Vừa. Mức Cao có FXAA vẫn vượt ngân sách ở p95 33,6 ms. Khi xem chính diện lúc ngồi còn thấy một vệt nhỏ ở bên trái gấu váy trên màn hình.
- Số liệu dưới đây thuộc lượt chọn mẫu 16:03 ngày 20/12/2026, giờ Việt Nam. Trang Số đo hiển thị lượt kiểm tra thành công gần nhất, có thể khác do tải máy.

## Cách tái lập

Chạy [quy trình 3B.5](../../README.md) từ gốc. Chrome mở http://127.0.0.1:8770/results.html sau khi khởi động máy chủ. Thư mục `validation/latest/queen-runtime` chứa `10.json`, `20.json`, `40.json` với nguồn, số tam giác từng lớp, cảnh báo và mã băm GLB. `browser.json` chứa 11 lượt đo, thời gian từng khung, mã băm 14 GLB, thống kê từng lần tải và tài nguyên. Xem `20-seat.blend` để kiểm tra tư thế, `20.blend` để kiểm tra lưới nghỉ.

Windows, Core i7-1255U, RAM 8 GB, Chrome 159.0.8154.108 qua Playwright, WebGL2 ANGLE Intel UHD Graphics 0x4628 D3D11. Blender 5.3.0 02f0899d78e3, Three.js 0.187.0, Vite 7.3.8. Máy chủ loopback. Chưa đo tốc độ Internet, VRAM thực, nhiệt độ dài hạn, điện thoại hoặc GPU yếu hơn.

## Hình thể và chuyển động

| Mẫu | Tam giác Hậu | GLB 3B kèm ngai (byte) | GPU p95 một Hậu mức Thấp (ms) |
|---|---:|---:|---:|
| Master | 697.896 | 35.136.904 | 10,70 |
| 10k | 10.036 | 1.721.760 | 0,97 |
| 20k | 20.148 | 3.430.112 | 1,35 |
| 40k | 39.924 | 2.850.848 | 1,31 |

Ngai thêm 6.900 tam giác. Mức 20k giảm 97,1% tam giác Hậu và 90,2% dung lượng 3B. 20k tốn nhiều byte hơn 40k do UV, tangent, tách đỉnh theo đường nối và normal map nhúng. Atlas thử 1.024 × 1.024, PNG ngoài 645.869 byte, chiếu từng lớp bằng Cycles. Bản 10k và 40k dùng pháp tuyến đỉnh cho Hậu. Các bài QA đóng gói hình thể riêng, chưa tối ưu tải chung giữa các bài.

- Đối chiếu dấu hình học đã chốt, kiểm cạnh hai mặt, đế giày, lỗ gấu và miệng tay. Giảm lưới tự động toàn bộ ban đầu làm lệch đế và kéo tà sâu qua ngai. Đã đặt lại vùng đế thấp, lấy mẫu lại tiết diện vải gốc và tăng khoảng cách lót tại ngực và khuỷu. Giữ lưới riêng, tối đa bốn ảnh hưởng mỗi đỉnh.
- Sau nhập lại Blender, đối chiếu biên từng lớp với lưới thử trước xuất trong 0,005 mm và trọng số hình dạng trong 0,0001. Mỗi mức có 908 khung 3A, 151 khung bài tay, 197 khung 3B. Ba mức tổng cộng 3.768 khung. So từng dãy thời gian và giá trị GLB với bài gốc qua SHA-256, trùng 186 kênh xương và thêm sáu kênh hình dạng ở 3B. Chrome dựng lại từng khung và kiểm tra ma trận xương hữu hạn. glTF Validator trả 0 lỗi, 0 cảnh báo trên chín tệp Hậu và năm quân thử tải. Kiểm tra này không chứng minh các bề mặt trùng Master.
- Ảnh `b-*` từ Blender Workbench và `c-*` từ Chrome. So Master, 10, 20, 40 ở bài tay 0 chính diện, 32 và 130 góc 45°, 107 chính diện, hai bên và sau. Xem 3B ở 0 và 196 góc 45°, 25 và 177 góc −90°, 52 và 146 góc 90°, 92 từ sau. Cùng góc trong từng môi trường. Chrome chạy 20k cả hai chiều ở 1× và 0,25×, lấy thêm ảnh quanh khung 17, 37, 55, 92, 140, 165, 181, 194. Kiểm tra khi ẩn trang phục và đổi hướng sáng.
- 20k giữ được khoảng trống cổ tay, đường cuộn gấu và ngón tay tách nhau khi gập. Bật normal map giúp hiện lại đường chéo váy, rãnh ngực và nếp khuỷu. Tắt đi thấy vùng ngực trơn hơn rõ. Khi phóng gần, rìa khăn và ngón vẫn góc cạnh, có đốm nhỏ ở ngực, cổ tay. Bước nhìn ngang còn hơi phẳng khi bỏ áo. 10k làm tròn mất nếp lưng, mép tay gãy rõ hơn. 40k giữ nếp dọc tốt hơn 10k nhưng thiếu nét chạm xiên.

### Tiếp xúc và giới hạn

Đầu và cuối bài đều có tay phải tì đùi, ống trái ép tay vịn, váy tì mặt ghế. Cho phép ép cục bộ khi chịu lực theo vùng 3B. Giữ nguyên phép kiểm ngoài vùng. Bảng ghi số khung có cảnh báo trên 197 khung, có thể trùng nhau.

| Mẫu | Thân tự giao | Khăn | Váy tự giao | Ống phải | Thân với ống trái | Váy với ngai ngoài vùng |
|---|---:|---:|---:|---:|---:|---:|
| 10k | 93 | 63 | 197 | 30 | 49 | 70 |
| 20k | 91 | 0 | 0 | 0 | 0 | 70 |
| 40k | 42 | 33 | 0 | 0 | 0 | 8 |

Ở 20k khung 0, các tam giác bị đánh dấu ở thân tập trung quanh bàn tay và hông. Ba cặp váy với ngai có tâm mặt váy ở cao độ 20,64–20,78 mm, sát mép vùng đặt ghế. Không thấy tà thò ra ngoài ngai trong các ảnh đã xem. Chưa loại trừ xuyên cục bộ. Cần xử lý bằng vòng cạnh và trọng số trước khi phát hành. Chưa kiểm giao tự động toàn bộ 3A trên lưới giảm. Chưa nghiệm thu UV sản xuất.

## Hiệu năng toàn cảnh

Viewport 1.280 × 720. Thấp dùng 960 × 540 và bóng tiếp xúc giả, Vừa dùng 1.152 × 648 và bóng 1.024, Cao dùng 1.280 × 720 và bóng 2.048. Mảnh vỡ tái sử dụng lần lượt 10, 18, 30. Mức Cao trên trang xem mặc định bật FXAA. Thêm `&fx=0` vào địa chỉ đã có tham số để tắt chuỗi hậu xử lý.

Sau 35 khung khởi động, mỗi lượt quét bài 3B trong 120 khung hiển thị, hai vòng, riêng bàn 10k năm vòng. Đây là phép đo tải lấy mẫu theo khung, độc lập với phát lại 30 khung tác giả mỗi giây. Cột thời gian tính bằng ms. CPU đo phần gửi lệnh, GPU đo bằng truy vấn thời gian mỗi năm khung. Số lượt vẽ và tam giác là cực đại qua các lượt kết xuất.

| Cảnh | FPS | p50 | p95 | Max | CPU p95 | GPU p95 | Lượt vẽ | Tam giác |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Hậu và Mã 20k Thấp | 60,0 | 16,7 | 17,0 | 17,3 | 2,7 | 1,45 | 13 | 39.730 |
| 32 quân 10k Thấp | 60,0 | 16,7 | 17,0 | 17,4 | 4,6 | 3,13 | 22 | 215.092 |
| 32 quân 20k Thấp | 60,0 | 16,7 | 17,0 | 17,2 | 2,6 | 2,40 | 22 | 235.316 |
| 32 quân 40k Thấp | 60,0 | 16,6 | 16,9 | 17,3 | 3,1 | 3,29 | 22 | 274.868 |
| 32 quân 20k Vừa | 60,0 | 16,7 | 17,1 | 17,3 | 5,5 | 5,34 | 38 | 469.692 |
| 32 quân 20k Cao tắt hậu xử lý | 60,0 | 16,7 | 17,2 | 17,5 | 8,0 | 10,82 | 38 | 470.124 |
| 32 quân 20k Cao bật FXAA | 40,9 | 17,0 | 33,7 | 50,3 | 14,3 | 22,84 | 40 | 470.126 |

- Bàn 20k tải 4.190.120 byte GLB. Thời gian đến lệnh vẽ đầu tiên mức Thấp khoảng 289 ms. Mức Vừa khoảng 966 ms trong lượt đo này. Thứ tự chạy, biên dịch shader và bộ nhớ đệm ảnh hưởng kết quả. Không suy ra 20k luôn nhanh hơn 10k. Mức Cao có chuỗi hậu xử lý vượt p95 33,3 ms. Ưu tiên tắt chuỗi này trước khi hạ độ chi tiết.
- Thử năm lượt đặt lại, phát lại từ lưới nghỉ, xoay, tải lại và phục hồi HTTP 404. Bàn 10k giữ 21 tài nguyên hình học và 9 texture qua năm vòng, heap JS tại các mốc dao động khoảng 15,8–36,5 MB. Chưa chứng minh không rò bộ nhớ dài hạn.
- Tốt 3.000, Xe 7.000, Tượng 8.000, Mã 11.998, Vua 12.000 tam giác mỗi quân. Dùng vỏ ngoài giản lược từ cảnh M3B centered. Một Hậu chạy rig, Hậu kia là hình học nghỉ gộp. Mã nghiêng và thu nhỏ theo hiệu ứng thử. Khi đặt lại và dừng, Hậu chuyển sang lưới tĩnh chung, có thể khác sắc độ vì vật liệu gộp. Chưa có rig Mã, luật cờ, đòn 3C hay môi trường game đầy đủ. Cần đo lại khi có hai rig thật và trước khi chốt ngân sách sản phẩm.
