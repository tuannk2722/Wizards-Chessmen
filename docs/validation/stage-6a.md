# 6A · Thử cách dựng chuyển động Hậu

Ngày 23/12/2026, từ `06bc5a9`. Chủ dự án mở cả A và B theo [ADR-032](../decisions/032-animation-workflow.md), PIPE-03–09, ANIM-06 và RISK-01–05. Codex dựng và tự kiểm. Chủ dự án đã nghiệm thu và đóng 6A ngày 23/12/2026. Chưa có phản biện độc lập. Các mẫu là thử nghiệm cục bộ. Giữ nguyên nguồn, khóa 3F và 4D, trọng số xương, hình thể và bản game-ready. Chưa mở 6B.

## Kết luận nghiệm thu ngày 23/12/2026

Theo [ADR-033](../decisions/033-queen-motion-selection.md), chủ dự án **giữ A01 ở 30 Hz** vì lợi ích nhìn thấy của A02 chưa đáng thêm 1.574.924 byte cho GLB 20k và A03 chưa đủ khác biệt. **Chọn B02** cho Lewis_R. Các đề xuất bên dưới ghi nhận đánh giá trước khi duyệt.

Đối chiếu SHA-256 tại thời điểm đóng. Đường dẫn tính từ `artifacts/6a`.

| Thư mục | motion.blend | motion.glb |
|---|---|---|
| `A1/final/20` | `44013f67b0546f770e74c5886a3736d6714ee434a68b47b5d60997ad1129f9d1` | `7e588275e1a5100b2d56170463a4d93718b215fb36ce5bbb00023f9d2d17e9e9` |
| `A1/final/Master` | `a4fd2538a5bea1f5b9ee8f40b672279f15c3606af950cde46db9af356285a8c2` | `f63c2a01c77adb9b47aa5e4180e712b2160bf9e6cb32695438918fbe625b6311` |
| `B2/r3/20` | `875d6effc43a8d153a7a97c6c075e5a695e738f8811fd7eea342274c99a19af0` | `a217771b9f4ae47b7d8a09b6d99313f8ef3830aacfddc98b77077bacc931bf7d` |
| `B2/r3/Master` | `3cda14d323bd97fa2e205856dd391cfcfc3900e172958aa3dbbaa3911eb7a91c` | `87a3d5ca105a96d5b2d2f59f1470242cd090b8e2ddf943ad8acdf6dc0c68b4ff` |

## Xem lại các phương án

Mở **artifacts/6a/index.html** trong Chrome, giữ các tệp JS kề bên. Mặc định so 01 và 02 ở 20k. Chọn thêm 03 trong bài A. Phát ở 1× trước, tắt Cùng pha. Kéo trên hình để xoay. Tua hoặc chọn mốc, bật Cùng pha để bỏ khác biệt nhịp khi soi dáng. Thanh thời gian lúc đó tính theo 01. Chọn Master khi cần soi cận. Chuyển động có Root nên khi lặp bài A, tượng trở lại ngai ngay lập tức. Tắt Lặp để dừng ở đích.

- **A** · Dùng góc chéo xem Hậu lấy đà, nhả tay, rời ngai và hãm. Chọn Cố định để thấy toàn quãng. Xem ngang ở Bước, chọn Chân trụ và Ẩn vải. So độ nặng khi đứng ở 01/02, sau đó so tay và vai khi đi ở 01/03.
- **B** · So lúc vào và ra ở 48, 65, 78,5, 111,5, 120 và 135. Xem Má và tay ở 90 rồi ẩn khăn. Cả hai cố ý dùng cùng dáng giữ. Đánh giá nhịp suy tư và độ tự nhiên của cú nghiêng đầu.
- Chọn riêng 01 ở bài A và 02 ở bài B để xem hai bản đã duyệt. Trang vẫn giữ đủ phương án đối chứng.

## Mẫu và phương pháp

Cùng Hậu Front trên ngai với thước thời gian 30 Hz, mm, gốc thế giới, hướng −Y trong Blender. Đối chiếu [5D](motion-join.md) và [5C](queen-cheek.md), không đọc clip QA để sản xuất. Chọn Lewis_R trước khi dựng theo tượng Lewis được chỉ định ở 5C, tay phải tì má, tay trái đỡ khuỷu. Không có video diễn xuất đồng bộ. Giữ phong thái tượng chạm, không rung máy hoặc thêm âm thanh. Workbench dùng ánh sáng studio, Chrome dùng hai đèn hướng và nền sáng bán cầu. Giữ cùng thiết lập giữa các bản trong mỗi môi trường.

| Mẫu | Cách làm và phạm vi đã thử | Thư mục trong artifacts/6a |
|---|---|---|
| A01, B01 | Dựng lại tư thế, bước và cử chỉ bằng bộ giải sản xuất. Đối chứng đã hoàn thiện ở mốc trước | A1/final, B1/final |
| A02, B02 | Blender CLI trên bản riêng, xem tư thế Constant, điều chỉnh đầu dẫn, nhịp vào và hồi, thêm trung gian Bézier trên controller, giữ cơ chế tiếp xúc. Đây là thử nghiệm kết hợp trên nền đã có. Chưa đo dựng thủ công từ đầu | A2/r5, B2/r3 |
| A03 | Dùng một chu kỳ đi từ thư viện cho vai, tay và thân trên. Giữ bước, đứng, Root và chân theo bộ giải Hậu. Chưa chuyển toàn bộ bộ xương hoặc chứng minh mô phỏng lực | A3/final |

Mỗi thư mục có `20` và `Master`, mỗi mức có `motion.blend` với controller, `motion.glb` đã bake, `result.json` chứa SHA-256, thời gian và quỹ đạo, cùng ảnh Workbench. Bản thô của 02/03 ở `raw`. Ở 02, giữ lượt đầu `final`, lượt `r2` và A02 `r4` chỉ để chẩn đoán. 01 tái dựng trực tiếp, không có lượt sửa thô riêng. Mở bảng kê `manifest.json` để tra bản được đưa lên trang xem.

### Nguồn ngoài và chi phí

- A03 dùng [CMU Graphics Lab](https://mocap.cs.cmu.edu/), [07_01.bvh](https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/master/data/007/07_01.bvh), bản chuyển của Bruce Hahne theo [READMEFIRST](https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/master/READMEFIRST.txt), cho phép nghiên cứu và thương mại. SHA-256 `f8d82ea6ed1aab0cb7d9ee680f476b65471e2322e1da84add8a8527a2cb0b9a2`. Bỏ dáng hiệu chuẩn, lấy mẫu 59–185 ở khoảng 120 Hz. Dữ liệu Y lên, tiến +Z, kênh xoay ZYX. Lấy biến thiên góc gập đùi và hai góc Hips, khử lệch hai đầu, lọc chín mẫu, chuẩn hóa theo biên độ và đồng bộ hai bước trong 28 khung đích. Không chuyển chiều dài chi. Lượt thô lệch pha, dịch nửa chu kỳ và giảm còn 55% biên độ bổ sung. Chưa xác định clip thư viện phù hợp hai tay Lewis.
- [Rokoko Vision](https://www.rokoko.com/products/vision) công bố Starter 0 USD, 30 giây xử lý mỗi tháng và FBX. [Chính sách video](https://www.rokoko.com/privacy-policy) mô tả lưu tạm khi xử lý. Không có video người thật đúng động tác đã xác minh quyền gửi. Không yêu cầu chủ dự án quay, không tải dữ liệu lên. Chưa xác minh quyền thương mại cho một đầu ra cụ thể, chưa đo quay, lọc, chuyển rig hay sửa mocap video.
- [Cascadeur](https://cascadeur.com/plans) Free chỉ xuất .casc, thiếu FBX/DAE cho vòng chuyển về. Chưa có giấy phép xuất phù hợp được xác minh. Không mua gói, chưa thử trọng tâm hay chấm điểm. Chi phí trực tiếp ngoài dự án của lượt 6A là 0 USD, 0 credit dịch vụ ngoài. Không tính tiền máy hoặc thuê bao có sẵn. Không suy ra chi phí lặp lại từ số này.

## Quan sát, sửa lỗi và kết luận tạm thời

**A · Đứng 0–92, đi 92–212, tổng 7,067 giây.** Root tiến 23 mm khi đứng và 60,000008 mm theo −Y khi đi, không cộng lại vào trình phát. Đích Root ở −83 mm. Không xoay. Không đưa đoạn quay 5D vào bài. Ở góc chéo 33 và ngang 37 thấy tay nhả, thân đổ trước khi rời ngai. Lưng tách ghế ở 69, thân thẳng ở 92. Ở 138 váy che gần hết hai chân, cần ẩn vải để thấy đổi trụ. Nhìn sau, ngai che phần dưới ở đầu đoạn. Giữ tiếp xúc tay và đùi, nếp váy với ghế như tư thế 3B. Chưa quét toàn bộ va chạm vải khi đứng.

- A02 lượt đầu dồn lực quá nhanh, vận tốc đỉnh hông 2,548 mm/khung. Lượt r2 giảm tốc nhưng đổi thời gian từng kênh gây lệch đế tới 0,107 mm ở bước đầu. Ở r4, giải dáng đứng trước khi ghi khóa, trả nhịp bước về gốc. Vận tốc đỉnh hông 1,039 mm/khung so với 1,125 ở 01. Tại khung nguyên độ dịch đế trong khoảng trụ đã kiểm dưới 0,00004 mm.
- Đo thêm ¼ khung trong Blender phát hiện cả ba bản 30 Hz còn lệch đến 0,0693 mm. Giữ nguyên A01, A03 làm đối chứng. A02 r5 tính lại bộ giải bước mỗi ¼ khung, giữ thước 30 Hz khi chỉnh và xuất bản sao ở 120 Hz. Đổi phép nhập kiểm trong export_motion.py để lấy đúng fps của cảnh đã xuất. Không thay rig, cách tính bước hay thời lượng. Mỗi bước i từ 0 đến 6, xét chân đối diện chân vung, lấy 25 mẫu từ 103 + 14i + 4 đến 103 + 14i + 10. Blender đo hai vùng đầu và cuối đế dưới 1 mm. Chrome đo toàn nhóm đế ở cùng thời điểm. Đây là cửa sổ đặt phẳng giữa bước, chưa đại diện lúc lăn gót hoặc mũi.
- A03 tăng chuyển động vai và tay. Đỉnh sai phân bậc hai cổ tay phải 0,494 so với 0,322 mm/khung² ở 01. Phần thay đổi nhỏ khi nhìn xa. Chưa thấy lợi ích đủ rõ để lấy thư viện làm mặc định. Số đo vận động chỉ giúp tìm khung cần soi, không thay nhận xét nghệ thuật.

**B · Ngồi 0–180, 6 giây.** Hậu giữ nguyên ghế và chân. So tại 48, 65, 78,5, 90, 111,5, 120, 135 và đầu cuối. Tại 90 nhìn trước và chéo phải, ngón xòe dọc gò má, cằm vẫn đọc được, không thấy tay quay ra. Góc đối diện bị khăn che một phần. Ẩn khăn thấy rõ chỗ tiếp giáp vai. Khuỷu ép trên tay trái, lòng tay và đệm ngón ép má, mép khăn sát ngón cái. Chấp nhận chồng cục bộ ở các điểm này trong thử nghiệm, chưa xác nhận độ sâu ở nách và nếp ống tay.

- Ở 82–105, 01 và 02 cùng tư thế giữ, biến thiên lưới từng khung trong 0,001 mm. Pháp tuyến lòng tay hướng về đầu 0,9675. Ở 90, 20k có 17 cặp tam giác lòng tay với má, 94 cặp tay kia với khuỷu. Kiểm 28 mốc 20k và 12 mốc Master mỗi bản bằng bộ đo 5C. Chiều cao cằm nhỏ nhất ở B02 là 1,641 / 1,739 mm tương ứng. Không phát hiện cằm giao cổ áo hay khăn giao ngoài vùng ngón cái trong các mẫu. Ở 111,5 B02 còn 14 / 114 cặp tay với khăn, hết ở 120. Tại 125 tay cách má ít nhất 6,948 mm. Số cặp khác biên bản 5C cũ, dùng phép đo hiện hành chạy lại cho cả hai bản.
- B02 đổi nhịp bằng dịch khóa gây giật cổ tay. Lấy mẫu lại từng góc ở r2 vẫn có đỉnh 0,244 mm/khung² tại 66. Lượt r3 tính cả hai tay cùng thời điểm trước khi chuyển sang Euler. Đỉnh còn 0,0747 so với 0,0858 ở B01, đồng thời giữ nguyên điểm tì. Đề xuất B02 để duyệt nhịp vào sớm và thả chậm hơn. Nếu ưu tiên nhịp cũ có thể giữ B01.

## Phiếu đo

Windows, i7-1255U, Intel UHD, khoảng 8 GB RAM. Blender 5.3.0, Python 3.14, Node 24.22.3, Three.js 0.187.0, Chrome 159.0.8154.113. Thời gian dưới đây là giây máy, chia 60 để ra phút. Cộng 20k và Master cho từng lượt. Thiết lập nền dùng chung 2,74 giây Master và 14,54 giây 20k. Thử vòng xuất 0–3 trước đoạn dài. Cột thô gồm ảnh xem, cột khóa tính tới lưu BLEND, cột đo gồm mở lại và lấy mẫu, cột xuất gồm nhập kiểm. Lọc và chuyển tín hiệu A03 nằm trong khóa. Không cộng các cột thành thời gian lao động.

| Bản | Thô | Khóa | Đo | Xuất | Lượt sửa sau thô | Byte GLB 20k / Master |
|---|---:|---:|---:|---:|---:|---:|
| A01 | Dựng lại | 8,89 | 32,98 | 63,11 | 0 | 3.488.196 / 35.195.688 |
| A02 | 22,23 | 5,48 | 49,04 | 69,45 | 4 | 5.063.120 / 36.770.612 |
| A03 | 11,59 | 3,59 | 15,29 | 32,76 | 1 | 3.488.196 / 35.195.688 |
| B01 | Dựng lại | 7,58 | 36,61 | 39,89 | 0 | 3.386.036 / 35.093.524 |
| B02 | 15,82 | 3,53 | 21,45 | 26,03 | 3 | 3.386.036 / 35.093.524 |

Thời gian thực từ khoảng 00:01 đến 00:22 ngày 23/12, gồm đọc kho, nghiên cứu nguồn, viết công cụ, sửa lỗi và chờ máy. Tìm và kiểm dữ liệu CMU khoảng 1 phút chồng với dựng nền. Các tiến trình Blender chạy 1 hoặc 3 luồng và có chồng nhau. Không dùng chênh lệch tốc độ giữa bản 01 và 02 để suy ra tiết kiệm. Chi phí học, phút thao tác riêng từng clip của agent, thời gian sáng tạo lịch sử và tổng phút sửa chủ động không có đồng hồ tách riêng. Xem raw-A2.log, final-A1.log, final-B2.log, r2-*.log, r3-B2.log, r4-A2.log, r5.log và các result.json để tra từng lượt. Kiểm giao bổ sung B01 và B02 lần lượt 22,91 và 22,17 giây, gồm cả hai mức. Thời gian kết xuất ảnh nằm riêng ở dòng shots.

Chủ dự án chưa phải quay, tìm lỗi hay chỉnh xương trong giai đoạn dựng. Một lần trình duyệt chung. Chủ dự án chọn A01 và B02 ngay lượt đầu, không yêu cầu trả lại sửa và không báo lỗi mới. Chưa có số phút duyệt thực. Không có yêu cầu đổi ý đồ. Không cho điểm tổng khi thiếu các số này. Quy ước cho lần đo đồng điều kiện tiếp theo theo [phiếu 6A](../STAGE-6.md) là so tổng phút lao động, phút chủ dự án và USD riêng từng tiêu chí trong từng bài. Tỷ lệ so với đối chứng lần lượt ≤ 0,5 / ≤ 0,8 / ≤ 1,1 / ≤ 1,5 / cao hơn nhận 5 / 4 / 3 / 2 / 1. Chi phí trực tiếp đều bằng 0 cho cùng 5 điểm, thiếu dữ liệu để trống. Chưa áp dụng quy đổi cho thời gian. Nếu cần nghiên cứu thêm chi phí, có thể đo cùng một yêu cầu sửa nhịp trên hai bản được ưa thích, tách thời gian chủ động và thời gian máy.

## Tái dựng và kiểm chứng

Từ thư mục gốc trên bản làm việc mới với phụ thuộc README. Không ghi lên thư mục bàn giao. Cần có nguồn Hậu đã đồng bộ. Lấy BVH từ liên kết trên vào artifacts/6a/walk.bvh. Mã kiểm SHA trước khi dùng. Mã dựng lại phiên bản đang trình, không tái tạo các lỗi trung gian.

~~~powershell
$flags = @('-b','-t','3','--factory-startup','--disable-autoexec','--python-exit-code','1')
blender @flags -P blender/tools/rig_queen.py -- --check-sync
if ($LASTEXITCODE) { throw 'sync' }
foreach ($run in 'base','probe A1','raw A2 B2 A3','final A1 B1 A3','r5 A2','r3 B2','check','summary') {
    $items = $run.Split(' ')
    blender @flags -P blender/tools/trial_6a.py -- @items
    if ($LASTEXITCODE) { throw $run }
}
node web-preview/scripts/trial.mjs
if ($LASTEXITCODE) { throw 'build' }
node web-preview/tests/trial.mjs
~~~

- Nguồn model.blend SHA-256 4037c673d16efdeb69eb9e32e9e697dc6351e9ef7e471c7fecf8faed668d0ac8 và ngai d31c85a006d7d79827a5476e1cd7a9eb91344351a78a22a3d6a4c14bc7fa4010. Kiểm bind Front, số tam giác theo lớp và normal 20k trong prepare_rig. Đã chạy sync trước và sau, xem base.log, sync.log và final-sync.log. Lặp thử đoạn 30 Hz A01 20k sau sửa nhập kiểm, SHA GLB giống lần đầu theo repeat.log. Vua dùng nhánh xuất riêng trong join_motion.py, không dựng lại Vua.
- Ruff đạt, 25 ca Python và 8 ca Node đạt. Lệnh python -m ruff check blender, python -m unittest discover -s blender/tests và npm.cmd --prefix web-preview test. Không chạy toàn bộ QA game hoặc nghiệm thu M2. Không có thay đổi hợp đồng clip phát hành. Không áp dụng thử nghiệm cho bất cứ quân nào khác.
- Ảnh BLEND đặt tên theo thứ tự, khung và góc. Đã xem trước, hai bên, chéo, sau, toàn thân và cận. Xem từng tư thế Workbench và đo bằng Blender CLI, chưa xem chạy liên tục trong giao diện Blender. Chrome thử tua, đổi góc và lớp, cùng pha, phát hai chiều 1× và 0,25× qua điểm nối 92 hoặc nhả 105. Lượt đầu bộ thử tìm giá trị 0.25 trong khi HTML ghi .25 nên hết thời gian. Đã thống nhất giá trị rồi chạy lại. Chưa kiểm mọi khung ở mọi góc, hiệu năng máy đích hoặc tương tác trên bàn. Nhận xét tự kiểm này có trước quyết định nghiệm thu của chủ dự án.

## Kết quả bản trình

- Đã mở lại BLEND và nhập kiểm GLB theo từng khung xuất, so biên lưới và trọng số morph. Validator 10/10 tệp có 0 lỗi và 0 cảnh báo, một animation và 62 khớp mỗi tệp. Xem pack.log, summary.log, manifest.json và web-1797960106322/result.json. Tổng GLB 196.160.620 byte. Toàn bộ trang và dữ liệu JS 262.193.169 byte vì dùng base64 để mở ngoại tuyến. Chỉ nạp các bản được chọn. Đây là gói so sánh có lặp lưới.
- Chrome không báo lỗi trong lượt cuối. Sai lệch vị trí lớn nhất dưới 0,00005 mm tại các mẫu khung nguyên của Root, hông, hai cổ chân, tay phải và đầu so với Blender. 64 ảnh chụp trong web-1797960106322, bảng xem nhanh review.jpg. Ảnh 0–8 theo thứ tự A 0/37/69/90/92/94/138/210/212, B 0/48/65/78,5/90/111,5/120/135/180. Ảnh a/b đổi lớp, c cùng pha và play theo tốc độ. Xem thêm r5.jpg cho Workbench.
- **Đề xuất trước nghiệm thu của agent là A02 để duyệt cận. Chủ dự án chọn A01**. Ở các mẫu ¼ khung, độ dịch đế tối đa dưới 0,00004 mm trong Blender và 0,000049 mm trong Chrome ở cả hai mức. 01/03 đạt khoảng 0,00469 mm trong Chrome và 0,0693 mm trong Blender. Hai môi trường nội suy khác nhau. Xem quarters.log, dense.log, chrome.log. A02 20k tăng 1.574.924 byte so với A01. Nếu nhìn ở góc chơi không phân biệt được, vẫn có lý do giữ 30 Hz cho bản nhẹ. Chưa chốt tần số phát hành. Không suy rộng kết quả sang mọi điểm giữa hai mẫu.
- Phương pháp đáng giữ là dựng dáng trên controller, giải lại chuỗi chịu tải tại thời điểm mới và tự kiểm cả khung lẻ trước khi trình. Thử nghiệm chỉ bao phủ hai động tác Hậu có nền sẵn. Chưa chứng minh chi phí của hành động hoàn toàn mới hoặc khả năng chuyển sang Vua.

## Kiểm tra khi đóng và dọn dữ liệu

Ngày 23/12/2026, chạy lại `node web-preview/tests/trial.mjs` trên trang đã trình. Cả bốn tổ hợp bài và mức lưới qua kiểm tra Chrome, xem `artifacts/6a/web-1797961244921/result.json`. Không dựng lại hoặc thay đổi chuyển động sau duyệt.

Đã dọn 26 BLEND và GLB trung gian, 366.602.475 byte, sau khi đối chiếu đường dẫn và SHA-256 với result.json của từng lượt. Xem `artifacts/6a/cleanup.json`. Các bản thử ngắn, A02 trước r5 và B02 trước r3 có thể chỉ còn ảnh, số đo và nhật ký. Giữ bản thô, năm bản đã trình ở cả hai mức, nguồn và trang xem. Sau dọn đã đối chiếu lại 10 cặp BLEND/GLB với manifest và so từng GLB với gói JS tương ứng. Các tệp trong artifacts chỉ có trên máy làm việc, không được lưu trong Git.

### Dọn bổ sung ngày 23/12/2026

Đã chuyển 414 tệp tạm và ba thư mục trống vào Thùng rác Windows theo yêu cầu tinh gọn. Danh sách tệp và SHA-256 nằm ở `artifacts/6a/cleanup-extra.json`. Dung lượng theo kích thước tệp trong thư mục giảm từ 712.764.495 còn 654.963.403 byte, gồm cả nhật ký mới. Bản sao 20.blend trong repeat là liên kết cứng. Không dùng chênh lệch này làm số đo dung lượng ổ đĩa đã giải phóng.

Đã bỏ các ảnh kiểm tra cũ, bản nháp công cụ và cảnh dựng nền có thể tạo lại bằng bước `base`. Giữ sáu cảnh thô, năm phương án ở cả hai mức, 64 ảnh nghiệm thu trong `web-1797960106322`, số đo và nhật ký. Blender đã mở 16 cảnh để kiểm phụ thuộc. Sau dọn, 10 cặp BLEND/GLB khớp manifest, dữ liệu JS khớp từng GLB. Chrome mở lại đủ phương án trong trang ngoại tuyến ở khung 138 của A và 90 của B trên cả 20k và Master.
