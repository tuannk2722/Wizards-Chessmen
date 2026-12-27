# 4F · Tổng kiểm tra Vua và Hậu

Ngày 22/12/2026 · nhánh `feat/king-4f` từ `7e5c847`. Chủ dự án duyệt [4E](king-pipeline.md) và mở 4F. Codex thực hiện, thử và tự rà soát. Chủ dự án đã duyệt 4F tại `5832738` ngày 22/12/2026. Chưa có đánh giá độc lập. Không dùng dịch vụ trả phí. Tham chiếu *tài liệu 2.md* §IV–VII, hai tài liệu gốc về rig và kiểm tra, [đặc tả](../SPEC.md) và [ADR-029](../decisions/029-humanoid.md).

## Tám câu hỏi của 4F

**1. Thực sự dùng chung bao nhiêu thành phần?** Đếm theo module Python trong `blender/pipeline`. Đọc cây import từ các công cụ dựng model, rig, motion, runtime và các bài kiểm tra của hai quân, rồi kiểm tra nơi gọi. Có 16/19 module cùng xuất hiện trong hai cây. Loại `materials/normal_map` vì Vua nhập gián tiếp qua `authoring` nhưng không chạy bước chuẩn hóa bản đồ pháp tuyến của Hậu. Còn **15 module có thao tác dùng ở cả hai bên**. Đây là số module, không phải tỷ lệ công sức tiết kiệm.

| Nhóm | Module |
| --- | --- |
| Nguồn và điểm gắn | `sources`, `interaction/attachments` |
| Xương và trọng số | `rigging/controls`, `rigging/humanoid`, `rigging/master`, `rigging/skin` |
| Chuyển động | `animation/phases`, `animation/stride` |
| Hình học | `geometry/inspect_mesh`, `geometry/reduction` |
| Lưu và xuất | `export/authoring`, `export/motion` |
| Kiểm tra | `validation/limbs`, `validation/runtime`, `validation/static` |

**2. Phần nào vẫn riêng?** Hậu dùng Front, đường ngón theo Digit và Arc, khăn, váy nhiều lớp, hình đế và cách cầm mép ngai. Vua dùng mốc M3B, khoảng cách tới trục ngón, tóc râu, choàng, áo dài, chuôi kiếm, bao và ngai riêng. Tọa độ khớp, cách ép vải, điểm tì và sai số phụ thuộc từng quân. Xem [bảng phân chia](../decisions/028-shared-pipeline.md).

**3. Tạo động tác mới mất bao lâu?** Lệnh `probe_gesture.py` trong [README](../../README.md) tạo thử 61 khung ở 30 Hz. Vua gập khuỷu phải, khép một phần ngón, giữ rồi thả. Chuẩn bị từ rig 4B mất 4,112 s, ghi khóa 0,224 s và tính lại 61 khung 2,501 s. Cổ tay đi 9,566 mm và trở lại vị trí đầu với sai số đo 0 mm. Một lần chạy trên máy đang dựng cảnh, không lưu clip. Thời gian này không bao gồm khởi động Blender, thiết kế, chỉnh tay, xử lý tiếp xúc chi tiết, duyệt hay xuất. Để so sánh, dựng, xuất và nhập lại cả hai bản 4C và 20k từ rig mới mất 112,30 s trong lượt sạch.

**4. Bao nhiêu lần chỉnh tay?** Không sửa tay mesh, trọng số hay keyframe khi tái dựng hai nhân vật ở 4F. Có một lần sửa quy trình dựng ngai. Lịch sử [4C](king-motion.md) có ít nhất năm lượt thử tư thế r1–r5, sau đó còn chỉnh nhấc tay, đỡ gối khi xoay, sửa ngai và choàng theo phản hồi. Nhật ký không đếm từng thao tác của người dựng hoặc giờ lao động. Chưa có cơ sở tính mức tiết kiệm so với Rig 05 hay cam kết thời gian hoàn thiện một clip mới.

**5. Rig và trang phục ổn định đến đâu?** Vua chạy 10 bài, 1.056 khung. Nhập lại GLB Master và 20k, sai số khung bao lớn nhất lần lượt 0,000100 và 0,000103 mm khi làm tròn lên. Mỗi bản có 263 mẫu kiểm tra chân với tà, không phát hiện xuyên ngoài vùng cho phép. Trượt chân dưới 0,000024 mm. Giữ nén cục bộ ở tay vịn, lòng bàn tay, lưng và gấu khi ngồi theo [4C](king-motion.md). Hậu qua các kiểm tra 3A–3E gồm đứng, ngồi, tay, bước, xoay và nâng ngai. Kết luận giới hạn trong các bài và khung đã kiểm tra. Vẫn thấy cạnh ở kẽ ngón, mép vải, phù điêu khi phóng lớn. Chưa chứng minh ổn định cho mọi va chạm hoặc chiến đấu.

**6. Ngân sách hai rig** · Xem phép đo bên dưới.

**7. Có dựng độc lập được không?** Có. Chạy hai lệnh dựng sạch trong [README](../../README.md) ở thư mục khác nhau. Chỉ sao chép hai BLEND nguồn mỗi quân cùng mã, cấu hình và chỉ mục. Dựng trên Windows, Blender 5.3.0 `02f0899d78e3`, Node 24.22.3, npm 11.19.1. Không chép model, rig, trang web đã dựng hoặc dữ liệu QA cũ làm đầu vào.

- Vua dùng `king_cloak.blend` và `centered/king.blend`. Bảy GLB khớp đối chứng trước 4F, gồm bốn GLB 4A, rig 4B, chuyển động 4C và [20k](../../assets/characters/king/runtime-4d.json). Mã băm BLEND có thể đổi sau lưu. Bản sao QA kiểm tra liên kết nguồn với tệp vừa dựng và chỉ dùng các tệp trong `assets` của bản sao để tạo chuyển động.
- Lượt đầu dùng một luồng cho cả ngai. Bản tĩnh vẫn có 65.432 tam giác nhưng GLB có 46.712 đỉnh thay vì 46.110. Hai luồng cũng khác khóa. Dựng riêng bốn luồng cho đúng SHA-256 `b896cf623eefbda36d3be204a635695f58e0ee2e90bf0c72199a838aa41d5581`. Đã chạy lại toàn quy trình từ thư mục trống với bước này. Không thay dấu đối chứng. Kết quả trên máy và phiên bản khác cần xác minh lại.

**8. Hậu 3F có được bảo toàn?** Có. Dựng từ `retopo04/rest.blend` và `seat.blend` bằng `rebuild_queen.py`. Ba GLB Master vận động, tay và ngồi trùng bản trước 4F. Ba GLB cùng bản đồ pháp tuyến [3B.5](../../assets/characters/queen/runtime-3b5.json) và sáu GLB [3C–3E](../../assets/characters/queen/studies.json) trùng khóa. Đã chạy `--check-sync`, `--check-studies` và `npm.cmd --prefix web-preview run queen:check` trong bản sao. Giữ nguyên Front, xương, trọng số và các nguồn trong kho chính.

## Bằng chứng quan sát

Đường dẫn cục bộ tính từ `artifacts/king-4f/`. Lệnh và đầu ra trong `king-final.log`, `queen.log`, `gesture.log`, `workbench.log`, `unit-final.log` và `benchmark.log`. 22 ca Python đạt, gồm từ chối thư mục có sẵn, thiếu đối chứng và dừng khi dựng lỗi. Ruff và kiểm tra diff sạch.

- **Vua** · `king-final/validation/latest/king-4d/20/motion.blend` trong Blender và `motion.glb` qua Chrome. So với 4D trong `king-b.png`, `king-c.png`. Khung 377 trước, 437 chéo và cận tay vịn, 480 bên phải, 683 phía đối diện, 789 sau, 1000 ngang và cận chuôi. Đường tà, tay tì lên ghế, thời điểm nhả khi nghiêng, gấu ở bước chân và ngón ôm chuôi không thấy đổi. Chrome thử cả hai chiều ở 1× và 0,25×, kiểm tra bước 60 mm và hai góc xoay 90°.
- **Hậu** · `queen/validation/latest/queen-runtime/`, cảnh 20k và hai GLB tay, ngồi. So với 3B.5 trong `queen-b.png`, `queen-c.png`. Khung tay 0 trước, 32 chéo và 107 cận trước, hai bên, sau. Khung ngồi 52 ngang và 196 chéo. Độ mở ống tay, nếp dưới khuỷu, mép khăn và tay trở về đùi cùng tay vịn giữ dáng cũ.
- Tổng cộng đã xem trực tiếp 32 cặp trong bốn bảng. Các lượt kiểm tra tự động có nhiều mẫu hơn. Sau phê duyệt 4E đã so SHA-256 rồi dọn 12 bản trùng trong thư mục tạm 4E, gồm hai bản sao model, một GLB rig Vua, ba GLB chuyển động Vua, ba GLB 3B.5 và ba GLB 20k 3C–3E. Giữ nguyên ảnh, log, nguồn và khóa. Sau duyệt đã dọn các bản dựng tạm theo mục bàn giao.

## Đo lại hiệu năng

Chạy `node web-preview/tests/king-runtime.mjs closure-4f` sau khi kết thúc các lượt dựng. Dùng bộ trang thử tải 4D trong kho chính với các GLB đã đối chiếu. Chrome 159.0.8154.108, Intel UHD Graphics, ANGLE D3D11. Kết quả đầy đủ ở `artifacts/king-4d/closure-4f/measurements.json`. 44 cấu hình × 240 mẫu, tổng 10.560 khung. Không ghi nhận lỗi trang. Đã thử tải sai dữ liệu và phục hồi.

| Vua và Hậu 20k | Chất lượng | FPS gần | FPS xa | p95 gần, ms | p95 xa, ms |
| --- | --- | ---: | ---: | ---: | ---: |
| Hai rig | Vừa | 59,5 | 60,0 | 17,2 | 17,0 |
| Bàn 32 quân, hai rig | Vừa | 60,0 | 60,0 | 17,0 | 17,0 |
| Bàn 32 quân, bốn rig nghỉ | Vừa | 60,0 | 59,8 | 17,0 | 17,0 |
| Đổi nghỉ và chuyển động | Vừa | 60,0 | 60,0 | 17,0 | 17,0 |
| Bàn 32 quân, hai rig | Thấp | 60,0 | 60,0 | 17,0 | 17,0 |
| Bàn 32 quân, hai rig | Cao | 38,6 | 42,4 | 33,7 | 33,5 |

Mức Vừa giữ gần 60 FPS trên máy đo, không có mẫu trên 50 ms trong các bài 20k ở mức này. Bàn 32 quân gần với [lượt 4D](king-runtime.md) ở 59,8 và 60,0 FPS. Mức Cao vượt ngưỡng p95 33,3 ms ở cả hai góc. Khuyến nghị mức Vừa trên máy thử. Chưa đo điện thoại thật, môi trường hoàn chỉnh hoặc 32 rig đồng thời.

## Bàn giao

Chủ dự án đã chốt phạm vi tái sử dụng trong [ADR-029](../decisions/029-humanoid.md). Giữ Vua và Hậu 20k cho kiểm tra hiển thị. Không thay tệp nguồn, khóa đã duyệt hay đưa bản thử vào game-ready. Chưa mở giai đoạn chuyển động tiếp theo.

Ngày 22/12/2026, đóng giai đoạn 4 với tag cục bộ `stage-4-stable`. Theo yêu cầu của chủ dự án, dùng kết quả 4F đã duyệt, không chạy lại kiểm thử. Đã dọn 1.751.335.238 byte BLEND, bản sao lưu và GLB trong ba thư mục dựng tạm `king`, `king-final`, `queen` thuộc `artifacts/king-4f`. Ảnh, số đo, nhật ký và các bản chính vẫn còn. Hệ thống chặn dọn hàng loạt nên giữ các thư mục phụ thuộc tạm. Dùng lệnh trong README với thư mục mới nếu cần tái tạo các tệp đã dọn.

## Dọn sau khi gộp vào main

Theo yêu cầu chủ dự án, đã dọn thêm các bản dựng sạch và bản xuất thử có thể tạo lại từ 4A–4F, dữ liệu tạm khi chỉnh ngai, cache Python và Ruff. Dung lượng trong `artifacts` giảm từ 5,15 GB xuống 2,04 GB. Đã bỏ hai bản sao lưu kiếm và bao trùng từng byte với tệp chính. Giữ bảy bản sao lưu có nội dung khác, ảnh, log, số đo, trang đối chiếu dùng trong báo cáo và các nguồn chính. Hệ thống chặn xóa hai thư mục phụ thuộc của bản sao 4F và một số bản nháp 4A. Các đường dẫn tới bản dựng tạm ở biên bản cũ ghi nhận lịch sử và có thể đã được dọn.

Đã bỏ 10 nhánh cục bộ có lịch sử nằm trong `main`. Giữ tag `stage-4-stable` tại bản bàn giao, không thay nhánh từ xa và không chạy lại kiểm thử 4F.

Lượt dọn bổ sung đã bỏ 28 tệp tạm của 4A, các lần thử đạo cụ và 4C, giảm thêm 164.355.641 byte. Giữ ảnh đối chiếu, nhật ký, dữ liệu thử phục hồi và các bản sao lưu có nội dung khác. Hai thư mục `web-preview/node_modules` trong `artifacts/king-4f/queen` và `artifacts/king-4f/king-final` là bản cài tạm có thể xóa thủ công. Hệ thống chặn thao tác xóa đệ quy.
