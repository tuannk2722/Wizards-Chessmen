# 6B · Cảnh làm việc Hậu Front

Ngày 23/12/2026, từ `f231692` trên main. Chủ dự án mở [6B](../STAGE-6.md) theo [ADR-032](../decisions/032-animation-workflow.md) và [ADR-033](../decisions/033-queen-motion-selection.md). PIPE-03–09, ANIM-06, RISK-01–05. Codex thực hiện và tự kiểm. Chưa có phản biện độc lập. RISK-04 về ngựa và kỵ sĩ chưa có đối tượng kiểm ở mốc Hậu.

**Nghiệm thu ngày 23/12/2026.** Chủ dự án duyệt kết quả triển khai 6B, yêu cầu chốt và dọn dữ liệu tạm. Đóng mốc với bốn cảnh r3 và các giới hạn thao tác, quan sát ghi dưới đây. Giữ lựa chọn A01 và B02 ở 30 Hz. Chưa mở 6C hoặc chuyển tài sản sang game-ready.

## Mở kết quả

Từ `artifacts/6b/r3/`, mở `index.html` bằng Chrome, hoặc mở `motion.blend` trong từng thư mục dưới đây. [Lệnh dựng và thao tác](../../README.md#work6b). Dữ liệu lớn nằm ngoài Git. Dùng tên lượt mới để khôi phục, giữ riêng mọi tệp đã chỉnh tay.

| Thư mục | SHA-256 của motion.blend |
|---|---|
| A1/final/20 | `71775cb84d05d81a6f5073ffd593bc5ff296d536b47f1489699c92ed408c456e` |
| A1/final/Master | `9d4f3901c9f36668daa17b725cef838b715b850a63f3419ce1b3bed76362da85` |
| B2/r3/20 | `50a5aa9bcb287ebd8b9600d596662cf61a6c8c6aad02df65dc9056427c24153f` |
| B2/r3/Master | `baaf996c6b9269a9efb39505d2d4044924b2dba13eef02cccac5e21c4ead8f17` |

Nguồn nội bộ đã duyệt, model Hậu `4037c673d16efdeb69eb9e32e9e697dc6351e9ef7e471c7fecf8faed668d0ac8`, ngai `d31c85a006d7d79827a5476e1cd7a9eb91344351a78a22a3d6a4c14bc7fa4010`. Dựng lại bằng mã sản xuất của hai phương án 6A, giữ Action và slot trên controller. Không lấy tệp thử 6A làm nguồn. Giữ Front, trọng số, hình thể, driver, khóa 3F và 4D. Không ghi vào game-ready. Không gửi tài sản ra ngoài, không dùng credit dịch vụ tạo chuyển động.

Mỗi cảnh có ngai riêng, mặt sàn ô 60 mm, sáu camera trực giao và ảnh đóng gói. Góc chơi là góc cao thử trên một quân. Chia lại nhóm hiển thị trong bản làm việc, gồm Body 6, FK 14, IK 12, Fingers 30 và Cloth 10. Mỗi tệp giữ hai Action tư thế ngón phải. Bảng 6B chạy thủ công trong phiên, không cài add-on. Việc chuyển khớp là thao tác tạo dáng tại một thời điểm. Không tự tạo đoạn chuyển có khóa IK theo thời gian.

## Các lỗi đã xử lý

- Đặt đích và cực chưa giữ được xoắn cẳng tay trái B02 ở 90, lệch khoảng 0,76 rad. Khởi tạo hướng xoắn trên xương cơ cấu trong tư thế thử và hiệu chỉnh mặt phẳng gập. Không sửa rest pose hoặc ràng buộc.
- Lượt r1 dừng khi tách hàm xuất vì còn tham chiếu tên phương án cục bộ. Sửa nhánh lấy mẫu A02, dựng lại từ đầu. Lượt r2 kiểm ảnh chạy trước khi ghi xong kết quả B02 Master, đã chạy riêng phần này sau xuất. Lệnh bàn giao chạy tuần tự.
- Lượt r2 qua phép đổi tại chỗ nhưng khi nâng đích IK 0,3 mm, ống tay phải A01 ở 138 lệch 0,10311 mm khi về FK. Nách, khăn và khuỷu dùng góc FK ngay cả khi IK hoạt động. Lượt r3 có bước đồng bộ các góc này ngay khi chỉnh ở IK. Nếu còn lệch góc, thao tác chuyển trả lại trạng thái trước và yêu cầu đồng bộ. Đo độ lệch khi chuyển **sau** đồng bộ, tách khỏi thay đổi hình do chỉnh đích và cập nhật vải.
- Ảnh A01 20k r3 khung 69 góc sau lặp ảnh khung 53 góc bên. Giữ lượt lỗi trong `review-rejected`, thêm kiểm trùng theo pixel và chạy riêng `review A120`. Đã xem lại góc sau. Cả 68 ảnh Blender cuối trùng pixel hiển thị với r2. Không sửa chuyển động.

## Kiểm chứng

Windows, Blender 5.3.0 build 02f0899d78e3, Python ngoài Blender 3.14.2, Node 24.22.3, Three.js 0.187.0, Vite 7.3.8, Playwright Core 1.65.2, Chrome 159.0.8154.113. Chạy các lệnh [6B](../../README.md#work6b) với tên lượt `r3`, Ruff và `rig_queen.py -- --check-sync` một luồng. Nhật ký `artifacts/6b/r3-*.log`. Đồng bộ qua các cảnh đến 3B. Không đổi phần dùng chung với Vua, không chạy lại 4F, 3F toàn bộ hay thử tải bàn cờ.

| Phép thử | Kết quả |
|---|---|
| Mở lại và đổi tại chỗ | `review/pose.json`. A01 ở 0, 37, 92, 138, 212. B02 ở 0, 48, 78,5, 82, 90, 105, 111,5, 120. Bốn chi, hai chiều, hai mức. 208 lượt, sai lệch đỉnh lưới tối đa 0,000132 mm. Kiểm cả ba trục từng khớp. |
| Sau khi dịch đích | `edit/result.json`. Dịch từng đích lên 0,3 mm ở A01 khung 138 và B02 khung 90. 16 lần về FK, lệch lưới dưới 0,000124 mm. Thử bỏ đồng bộ tay phải 20k ở cả hai bài, công cụ chặn và giữ IK. Ảnh `*-guard-0…3.png` lần lượt là ban đầu, sau khi chặn, đồng bộ và FK. Render có thể đọc lại khóa gốc nên đã ghi góc FK vào bản trong bộ nhớ trước ảnh 2 và 3. |
| Ngón và vải | Tăng góc đốt hai ngón trỏ phải 0,12 rad trên bản thử. Lưu `Test_R`, mở lại `edit/pose.blend`, áp ở 0 và chép sang trái. Đúng dấu góc, giữ hai cổ tay, hai chân, hông và ngai. Thử thêm Grip, chép cả hai chiều và áp lại pose gốc. Xoay ống tay phải 0,1 rad làm lưới tay áo dịch khoảng 0,57–0,58 mm. Không dùng tư thế thử thay tiếp xúc đã duyệt. |
| Xuất và nhập lại | A01 0–212, B02 0–180 ở 30 Hz. So hộp bao và morph từng khung sau nhập lại. 62 xương skin, một animation mỗi GLB. Bốn SHA-256 GLB khớp [bảng 6A](stage-6a.md), cả 20k và Master. Validator 0 lỗi, 0 cảnh báo. Từng cặp có `result.json` ghi mã băm và thời gian. |
| Chrome | `web-1797962743360/result.json` và 64 ảnh. Bốn trường hợp không lỗi trang, kiểm thời lượng và sáu mốc xương tại các khung nguyên được lấy mẫu. Sai số lớn nhất dưới 0,000050 mm. Kiểm thêm trang 6A với mã xem mới trên A và B ở 20k. |

**A01.** Root tiến 60 mm từ 92 đến 212. Ngai ở lại. Trong bảy khoảng trụ giữa bước lấy mẫu mỗi ¼ khung, dịch đế tối đa 0,06925 mm ở Blender và 0,00470 mm ở Chrome. Không suy rộng sang lăn gót. Ở 33–53 thấy thân nghiêng, tay rời tựa và hông ra trước. Góc sau 69 có ngai che chân. Ở 138 so chân khi mặc và ẩn vải, không thấy gấu mắc ngai. 20k ít nếp dọc hơn Master.

**B02.** So 48, 65, 78,5, 90, 111,5, 120 và 135, cận 90 mặc đủ và ẩn khăn. Lòng tay phải tì má, tay trái đỡ khuỷu. Giữ 82–105. Ở 90 có 17/129 cặp tam giác lòng tay với má và 94/585 cặp tay trái với khuỷu trên 20k/Master. Cằm còn thấy, không giao cổ áo ở mẫu này. Vải ép ở vùng tay áo và khăn. Ở 111,5 tay đã rời má, còn giao khăn gần ngón cái, hết ở 120. Số cặp giao không cho biết độ sâu. Không thấy lỗi xuyên lộ mới so với mẫu 6A ở các góc đã xem.

**Giới hạn quan sát.** Đã mở cảnh trong phiên Blender riêng và GLB trong Chrome, so chính diện, hai bên, chéo, sau và góc chơi. Thử phát thuận/ngược 1× và 0,25× quanh 92 của A và 105 của B, xem ảnh lấy mẫu và nhật ký phát (`ui/`, `ui-*.log`, thư mục web). Không quan sát liên tục trọn hai clip ở mọi góc. Không xác nhận mỹ thuật từ ảnh tĩnh. Các thao tác bảng được thử qua operator và API, chưa kiểm từng nút bằng chuột. Không đổi thân hoặc quần áo nên không làm lại kiểm từng lớp như khi dựng hình.

**Công sức.** Khoảng 00:51–01:08 giờ máy gồm đọc, thử, sửa và kiểm. Lượt r3 chuẩn bị Master và 20k khoảng 16 giây. Bốn cảnh mất tổng khoảng 95 giây cho dựng, đo và xuất kèm nhập lại, riêng phần kiểm giao và xem ảnh tính ngoài. Các tiến trình có chồng nhau. Chủ dự án không cần thao tác rig khi triển khai. Chưa đo thời gian duyệt, chưa kết luận tiết kiệm.

## Dọn sau nghiệm thu

Ngày 23/12/2026, sau commit `2fc0255`, đã chuyển 233 tệp tạm, tổng 366.236.784 byte, vào Thùng rác Windows. Danh sách đường dẫn, kích thước và SHA-256 nằm tại `artifacts/6b/cleanup.json`. Phạm vi gồm probe, r1, r2, phiên UI thử, các bản nền và phục hồi tạm của r3 cùng ảnh, mã và log trung gian. Giữ bốn bộ bàn giao r3, bản thử chỉnh tư thế, trang ngoại tuyến, ảnh kiểm tra, mẫu lỗi và nhật ký đối chiếu. Dung lượng trên là tổng kích thước tệp đã chuyển. Chưa làm trống Thùng rác.

Trước và sau khi dọn, Blender 5.3.0 mở được cả bốn `motion.blend` và bốn `edit/pose.blend`. Ảnh đã đóng gói, đường dẫn nguồn ngai còn tồn tại trong `assets`. Bốn cặp BLEND/GLB khớp mã băm nghiệm thu, các gói JS chứa đúng dữ liệu GLB. Sau dọn, Chrome tải lại trang ngoại tuyến, đổi được bài và mức lưới, xem A01 ở 138 và B02 ở 90 trên cả hai mức, không ghi nhận lỗi tải hoặc lỗi trang.
