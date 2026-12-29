# Kiểm tra, bằng chứng và nghiệm thu

Với [ván F đã chốt](validation/scale-runtime.md), chạy `npm.cmd --prefix web-preview run game:check` để kiểm f-r4, bằng chứng, f-r2 và các mốc trước. Lệnh `node web-preview/tests/scale-f.mjs` kiểm f-r4 mặc định, bao gồm lưới, vật liệu Vua, hai phe và cú nhảy. Dùng `game:check -- <lượt>` để so chín tệp vừa dựng với f-r4. Các bài ghi kết quả cạnh gói ván phải chạy trên bản dựng mới. Đo các lượt Chrome lần lượt khi lấy hiệu năng. Tách chuyển động, âm thanh, vật lý và kiểm bằng mắt. Các lệnh so byte M3.3C–D dưới đây dùng bản dựng từ `871046b`.

Với [M3.3C–D](validation/m33cd.md), chạy [nhóm kiểm cặp](../README.md#m33cd). Kiểm SHA đầu vào, đo tiếp xúc từ GLB trong Blender, ghép và so mặt ngoài Hậu cùng ngai, kiểm 30 cặp từ thế hợp lệ và 4 cặp đã có đòn. Quay và đo hình riêng với phép đo thời gian thật. Kiểm lại hai chiều, rìa bàn, tạm dừng, tua nhanh, khôi phục và mất từng bộ mảnh. Chạy từng lượt Chrome riêng khi đo hiệu năng. Dùng `game:check -- <lượt>` để so chín tệp với r1. Giữ lệnh so byte M3.3B cho mã ở `3704e66`.

Ở commit `3704e66` của [M3.3B](validation/m33b.md), chạy [nhóm kiểm Tốt trong ván](../README.md#m33b). Dùng `game:check` kiểm các khóa và `game:check -- <lượt>` so chín tệp dựng lại với r2. Kiểm hai phe và hai hướng, bắt qua đường, ô rìa, thế đông, xoay chiếu, từng đỉnh âm ở 48 kHz, trạng thái sau bỏ qua, ẩn tab, mất âm và thiếu mảnh. Đo độ lệch hình tại thời điểm gửi khung vẽ trong lượt thật. Tách video lấy mẫu đều và trang đối chiếu âm. Dùng mã ở `24f1418` khi cần dựng lại đúng từng byte các gói A và M3.2 bên dưới.

Với [Tốt M3.3A r2](validation/m33a.md#chot), chạy [`pawn:check`](../README.md#m33a) rồi dựng từ nguồn sang lượt mới. So `pawn:check -- <lượt>` trước khi ghi ảnh Chrome ở lượt đó. Kiểm 169 mẫu, F44 và F49 ở 30 Hz, ba cao độ, hai phe, thứ tự vỡ, tua ngược, tốc độ thường và chậm, 16 Tốt trên bàn tĩnh. Giữ ảnh, video, cảnh Blender đã duyệt và số đo cũ để đối chiếu.

Với [M3.2 r6](validation/m32-r6.md#chot), chạy `game:check` để kiểm các bản chuẩn. Dựng vào thư mục mới rồi dùng `game:check -- <lượt>` so chín tệp với [khóa r6](../assets/m32.json) trước khi chạy [kiểm tích hợp](../README.md#m32). So marker với BVH, kiểm giao với quân kề, khớp 16 tâm mảnh, xung với Tốt, đỉnh âm, chiếu camera, chuyển lượt, ván mới và lỗi dữ liệu. Tách đo Chrome thời gian thật khỏi thử bước dài, video theo khung và phép thử vật lý không dựng hình.

Khi sửa trình diễn, kiểm góc Mã theo thế, giữ hướng quân nhường, tia vùng va hai mặt, thời gian vào và trả máy. Đo năng lượng sau tăng giảm âm khi ngắt đồng hồ hoặc khựng hình. Đếm chương trình WebGL trước và sau lần vỡ đầu trên bàn đủ quân.

Với [M3.1 r6b](validation/m31-70.md), chạy [kiểm khóa](../README.md#m31) để xác minh cả bản 70 mm và [đối chiếu r5](validation/m31.md#r5). Giữ nguyên ảnh và số đo gốc. Ở commit `88ea006`, dựng vào thư mục mới, so bảy tệp với r6b, đo 81 đỉnh và bao hình thể, thử hướng, đường đi, chuyển lượt và thao tác Chrome trên bản dựng mới. Khi thử lại, so hành vi và bố cục, không yêu cầu thời gian tải hoặc từng điểm ảnh giống giữa các máy.

Với [cảnh M2 đã duyệt](validation/m2.md), chạy [kiểm khóa r3](../README.md#m2). Dùng lượt mới để dựng, ghi ảnh và chạy 20 lần phát. So cùng lúc mốc va, quãng trượt, âm thanh, bán kính văng và tài nguyên sau mỗi lượt. Giữ nguyên chứng cứ r3.

Với Vua M2, chạy [kiểm tư thế mặc định, 6C và 6D](../README.md#king-m2). So cả chín lớp sau khi nạp lại GLB với F0 của Blender, đối chiếu từng khung của 63 xương, kiểm nối đi và quay hai bên. Dùng khóa 4D riêng cho kiểm thử 20k.

Với Hậu M2, chạy [kiểm khóa, 6C, 6D và 6E](../README.md#queen-m2) theo phần đổi. Kiểm cả hai vật liệu, ngai và clip. Giữ kiểm tra 3F với khóa 3B.5 riêng.

Dùng [README](../README.md) cho lệnh PowerShell, [yêu cầu](REQUIREMENTS.md) cho mã và [SPEC](SPEC.md) cho phạm vi. Chỉ chạy nhóm liên quan, ghi rõ điều kiện thiếu. Phân biệt kết quả quan sát ở lượt này với bằng chứng kế thừa.

## Chọn đường kiểm tra

| Thay đổi | Kiểm tra tối thiểu phù hợp |
|---|---|
| Tài liệu, quy tắc, skill | Mở bản mới, kiểm mục lục, liên kết, mã yêu cầu, trạng thái, dấu khóa được nhắc tới, lệnh với tệp và script thật. Kiểm ví dụ không tạo quyền mới. So diff gồm tệp mới |
| Nguồn, cấu hình, schema | [Nhập và kiểm toán](../README.md#setup) khi phù hợp, kiểm SHA, dữ liệu sai/thiếu, bộ đọc Python và Node, dựng sạch hai quân khi đổi phần chung |
| Hậu | [Master](../README.md#master), 3A, bài tay, 3B, 3B.5 và các bài 3C–3E bị ảnh hưởng. Khi đổi model, rig, tư thế hoặc xuất, chạy `rig_queen.py -- --check-sync` sau khi đủ cảnh. Đóng 3F dùng thêm `--check-studies` và `queen:check` theo [lệnh 3F](../README.md#3f) |
| Vua | [4A–4D](../README.md#4a) theo phần đổi, kiểm cả ngai 4A và 4C, 20k và đạo cụ riêng. Kiểm [4E](../README.md#4e) và [4F](../README.md#4f) khi thay phần dùng chung |
| Clip và tương tác | [5C–5D](../README.md#stage5), [Bước 0](../README.md#step0) theo dữ liệu bị ảnh hưởng. Kiểm chuyển tiếp, khung lẻ, clip thiếu, gắn và nhả. Kế hoạch 6A chỉ dùng các lệnh này đúng phạm vi đối chứng |
| Web | Đọc [script hiện có](../web-preview/package.json). Chạy build, Node, smoke liên quan và tự thao tác Chrome. Thử tải lại, lỗi 404, khôi phục, đổi tốc độ, vòng lặp, bố cục và tài nguyên sau khi đặt lại |
| Game | [M3.2](../README.md#m32) dùng `game:check`, `game:test`, `game`, `game:combat` và `game:smoke`. T-01–19 theo mốc. Kiểm logic riêng rồi thử cảnh tích hợp cả khi mất khung, ẩn tab, bỏ qua, phát lại, đổi phiên, tải thiếu và lỗi hiển thị. Không báo đã chạy khi chưa có mã |

## Liên hệ giữa việc thử và yêu cầu sản phẩm

| Bằng chứng | Mã cần đối chiếu | Giới hạn kết luận |
|---|---|---|
| 6A và 6B | PIPE-03–09, ANIM-06, RISK-01–05 | Chứng minh cách làm và công sức. Chưa xác nhận nước đi trong game |
| 6C và 6D | ASSET-04, ANIM-01, 04, 06–08, 11, T-02, 03, 12, 15 | Chỉ ghi đạt cho trường hợp đã chạy. Bài chưa có bộ máy luật không thể xác nhận GAME-06 |
| 6E và M2 | DEMO-04–08, ANIM-02, 06–07, PHYS, FX, CAM, UX-02, T-03–06, 19 | Phân biệt đòn thử với cảnh Hậu ăn Mã đầy đủ |
| Ván M3 | GAME-01–07, UX-03–05, ANIM-03–05, 08, 11, T-07–16 | Cần thế hợp lệ, hai phe và bàn thật |
| Ứng viên M4 | GAME-08–09 khi được mở, NFR, T-17–19 | Xem thêm điều kiện của từng tính năng và quyền phân phối |

Đây là bảng tra nhanh. Khi nghiệm thu, lọc toàn bộ MUST của mốc trong [danh mục](REQUIREMENTS.md), gồm yêu cầu xuyên suốt. Ghi trạng thái theo từng mã và bằng chứng, hoặc lý do chưa kiểm.

## Ba mức kiểm tra khi sửa hình và chuyển động

1. **Từng điều chỉnh.** Xem nhanh ngay trong cảnh làm việc. Trước khi sửa, đối chiếu vùng lỗi với tham chiếu. Sau mỗi lượt chỉnh, so trực tiếp trước và sau từ cùng góc, cùng tư thế hoặc pha, cùng tỉ lệ, ánh sáng, toàn thân và cận. Đánh dấu lỗi mới. Giữ ảnh trước để so lại.
2. **Từng đoạn.** Kiểm tư thế chính, khung lẻ, ngay trước, trong và sau tiếp xúc, đoạn vào và ra. Xem trực tiếp chuyển động hai chiều ở 1× và chậm, thường 0,25×. Kiểm nhịp, độ nặng, giật, trượt, biến dạng, đường bao, nếp gấp và khe hở. Không dùng ảnh tĩnh để xác nhận đã xem liên tục.
3. **Trước bàn giao.** Tự mở cảnh thật trong Blender và bản xuất trong Chrome. Đối chiếu Master với bản hiển thị đã chọn. Kiểm đủ góc, lớp, phát lại, tiếp xúc và lỗi từng ứng dụng. Dựng từ nguồn sạch khi đổi tài sản, so khóa, kiểm Validator, nhập lại, đối chiếu xương, morph, hình học và phụ thuộc. Chạy hồi quy phù hợp. Tách bước nhanh khỏi bước đầy đủ, không bỏ bước cuối.

**Góc và lớp trong cả hai môi trường.** Xem chính diện, trái, phải, chéo, sau và góc chơi. Khi sửa cơ thể hoặc quần áo, ẩn từng lớp để theo vai → khuỷu → cổ tay → ngón và thân → hông → gối → bàn chân. Mặc lại, xem từ đáy, dưới gấu và vào lòng ống tay. Kiểm độ dày mép, khoảng rỗng, bề mặt bị che và vị trí tiếp xúc. Xem cả vùng ngoài ngoại lệ. [Quy trình tiếp xúc](ANIMATION.md) quy định cách phân biệt ép tự nhiên với xuyên lộ.

Ghi tên tệp, phiên bản, ứng dụng, góc, lớp, khung hoặc thời gian, chiều, tốc độ, quan sát cụ thể và giới hạn. Nếu không xem được hoặc còn lỗi nhìn thấy, báo rõ và không kết luận đạt mỹ thuật. Không yêu cầu chủ dự án tìm lỗi kỹ thuật thay agent.

## Đo để hỗ trợ quan sát

Mục tiêu khởi điểm từ đặc tả v0.1.1 §7.7 quy đổi theo ô 60 mm. Không dùng để thay ngưỡng riêng đã duyệt hoặc hợp thức hóa lỗi thấy được.

| Phép đo | Mục tiêu tham khảo | Cách đo |
|---|---:|---|
| Tâm nghỉ | ≤ 0,6 mm | Sai lệch Root trên mặt bàn sau đồng bộ |
| Trượt chân trụ | ≤ 1,2 mm đỉnh | So điểm chịu lực trong thế giới với lúc nhận tải. Đổi điểm đo khi lăn gót |
| Tay và grip | ≤ 1,8 mm đỉnh | Hai tay riêng, từ khóa nắm đến trước nhả, đo tương đối với vật |
| Điểm va | ≤ 3 mm | Khoảng đến bề mặt mục tiêu tại Impact, không đo tới tâm tùy ý |
| Thời điểm va | ≤ 1 khung hiển thị khi ổn định 60 FPS | So log với hình. Khi rớt khung vẫn xử lý đúng marker, không thiếu hoặc trùng |

Mốc 0,01 mm của điểm Grip trên bề mặt ngai là phép kiểm đạo cụ riêng. Tự giao đếm theo cặp không cho biết độ xuyên. Đo sai số đỉnh kèm khung và vùng. Không chấp nhận xuyên nghiêm trọng hoặc nhảy tư thế ngoài tình huống phục hồi đã ghi.

**Hiệu năng.** Ghi CPU, GPU, hệ điều hành, trình duyệt, độ phân giải, mức chất lượng, số quân thật và thay thế, rig động, khởi động, số lượt, tải nền, FPS, p95 khung, GPU nếu đo được, lượt vẽ, dung lượng tải và bộ nhớ. So cùng góc gần và rộng, nghỉ và di chuyển. Chạy riêng khi tranh tài nguyên. Mục tiêu desktop 60 FPS, dự phòng 30 FPS với p95 ≤ 33,3 ms ở cấu hình phù hợp. [Đo Bước 0](validation/step0.md) còn 28 quân thay thế. 4D gần mức Cao tắt hậu xử lý vẫn có p95 33,5 ms. Chưa chứng minh hiệu năng toàn bàn thật hay điện thoại.

## Xử lý lỗi và bàn giao

- **Nghiêm trọng** gồm sai ván, sập ứng dụng hoặc lộ bí mật. **Cao** gồm thiếu tài sản bắt buộc, mất hoặc lặp Impact, xuyên rõ, sai đạo cụ hay tư thế không dùng được. Sửa và kiểm lại trước khi trình nghiệm thu.
- **Vừa** là lỗi thấy được nhưng chưa chặn sử dụng. Muốn hoãn phải ghi lý do và quyết định của chủ dự án. **Thấp** là phần tinh chỉnh nhỏ. Lưu ca tái hiện, mức độ, cách sửa và bằng chứng hồi quy.
- Chủ dự án đánh giá nhận diện, vật liệu, tư thế, tiếp xúc, trọng lượng, nhịp, liền mạch, va chạm và tổng thể. Thang 1–5 với ngưỡng 4/5 từng mặt của M2 còn là đề xuất. Không dùng điểm so phương pháp 6A để thay nghiệm thu.
- Cập nhật biên bản hiện có trong `docs/validation/`, tạo mới khi thật sự có mốc mới. Dùng [mẫu bàn giao](../.github/pull_request_template.md). Với mốc hình ảnh, đính ảnh so, khung tiếp xúc, video xem trước và trang thử khi áp dụng. Kiểm từng đích bằng đúng ứng dụng. Ghi rõ tệp cục bộ ngoài Git.
- Ghi riêng agent tự rà soát, người kiểm độc lập nếu có, chủ dự án duyệt và quyết định mở tiếp. Sau duyệt, ghi giới hạn và dọn đúng lượt theo [AGENTS](../AGENTS.md). Giữ nguồn, khóa, chứng cứ cần dùng và ca hồi quy.
