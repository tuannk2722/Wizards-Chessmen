# Giai đoạn 6 · Chọn phương pháp và hoàn thiện diễn xuất

Từ ngày 27/12/2026, [Hậu M2](validation/queen-m2.md) là mặc định khi xem 6C, ghép 6D và dựng đòn 6E. Các kết quả 20k trong biên bản trước đó vẫn dùng để đối chiếu. Dùng [Vua M2](validation/king-m2.md) ở 6C và 6D. Sáu clip Vua gồm đứng, đi, quay hai bên, ngồi rồi đứng và nắm chuôi.

[ADR-032](decisions/032-animation-workflow.md) ghi phương hướng. Luôn tra [phạm vi được giao](SPEC.md). Mỗi mục dưới đây mô tả kết quả cần chứng minh khi được mở. Chưa có kết quả thử các công cụ ngoài trên hai rig. Dùng [ANIMATION](ANIMATION.md) và [QA](QA.md) xuyên suốt.

## 6A · So phương pháp

Xem [kết quả trên Hậu](validation/stage-6a.md) và [quyết định chọn A01, B02](decisions/033-queen-motion-selection.md). Phần dưới ghi kế hoạch thử ban đầu.

**Câu hỏi quyết định.** Với chất lượng và độ chính xác tương đương hoặc tốt hơn, cách nào giảm thời gian làm và số lần chủ dự án phải tìm lỗi? Có thể chọn cách khác nhau cho chuyển động toàn thân và tương tác cận.

### Hai bài trên Hậu

| Bài | Đầu vào và đích | Giữ cố định | Quan sát chính |
|---|---|---|---|
| A · Đứng lên và đi một ô | Khởi đầu ngồi trên ngai, đứng, đi thẳng 60 mm tính từ điểm bắt đầu đi, dừng ổn định. Tách dịch chuyển lúc đứng khỏi quãng bước. | Master Front, 20k, ngai, hướng, sàn, đầu cuối và điểm đo Root theo [5D](validation/motion-join.md) | Đổi tải, tay nhả, quỹ đạo hông, gót và mũi trụ, nhịp nối, độ trượt, sai số đích |
| B · Tương tác khi ngồi | Chọn một biến thể chống má để so được với [5C](validation/queen-cheek.md), hoặc phe phẩy tay nếu muốn đo khả năng tạo hành động mới. Ghi lựa chọn trước và giữ nguyên giữa các cách. | Cùng bên, tư thế đầu cuối, tham chiếu, ý đồ và khoảng giữ | Đường nâng, điểm tì nếu có, cổ tay, ngón, vai, mặt, vải và nhả |

**Mốc đối chiếu cụ thể.** Trong 5D ở 30 Hz, xem 0–92 để đánh giá đứng lên, 92–212 để đo bước 60 mm. Đoạn xoay 212–301 và dừng 301–316 dùng khi kiểm nối tiếp, không cộng vào thời gian đi của bài A. Clip khác nhịp so theo sự kiện tương ứng. Với bài B chống má, xem ca hồi quy 5C trong [ANIMATION](ANIMATION.md).

Không so hai hành động khác nhau như cùng một phép thử. Nếu dùng clip 5C đã hoàn thiện làm đối chứng, tách thời gian tái dựng khỏi thời gian sáng tạo. Không gán thời gian lao động lịch sử bằng 0.

### Cách tiến hành

1. Chốt mô tả, tệp tham chiếu, phiên bản, quyền, góc chơi, máy, ánh sáng, tiêu chí và lỗi loại. Dùng cùng video cho các cách khi có thể. Ghi rõ khác biệt. Không buộc chủ dự án diễn thử nếu đã có nguồn phù hợp.
2. Kiểm nguồn và dấu khóa. Tạo thư mục riêng dưới `artifacts/` theo bài, phương pháp và lượt. Tái dựng từ nguồn sản xuất. Chỉ dùng mẫu đã xuất của 5C–5D để đối chiếu QA. Không sửa bản chuẩn.
3. Chạy đối chứng và các phương pháp khả thi dưới đây. Thử đường nhập–xuất ngắn trước khi làm cả đoạn. Nếu bị giới hạn quyền, thiết bị, dữ liệu hoặc định dạng xuất, ghi cụ thể phần bị chặn, tiếp tục các cách độc lập. Không chấm 0 cho phương pháp chưa thử.
4. Lưu bản thô, bản đã sửa và thời gian từng bước. So ở nhịp gốc để đánh giá diễn xuất rồi cùng pha để xem tư thế. Kiểm Master và 20k ở cả Blender và Chrome. Xem cùng góc, cùng tỉ lệ, không dùng rung máy, âm thanh hoặc hiệu ứng để che lỗi.
5. Trình bày phương án có thể so trực tiếp, ưu tiên nhãn trung tính. Agent báo lỗi đã tự tìm, giới hạn và đề xuất. Chủ dự án đánh giá thần thái, sức nặng, mức phù hợp và công sức duyệt. Phân biệt tự đánh giá với đánh giá độc lập.
6. Kết luận riêng theo từng bài. Nếu chưa thể phân định, nêu phép thử nhỏ nhất còn thiếu. Thử lại trường hợp quyết định nếu khác biệt có thể do thiết lập lần đầu hoặc tải máy. Dẫn biên bản và quyết định trước khi nhân rộng.

| Phương pháp | Phần cần chứng minh |
|---|---|
| Quy trình hiện tại | Dựng lại, tách thời gian máy với chỉnh dáng. Không dùng thời gian xuất thay cho toàn bộ công sức |
| Blender trực quan | Agent thao tác trên controller qua môi trường khả dụng, tạo tư thế chính, kiểm ngay, sửa trung gian rồi bake. Ghi mức can thiệp của người dùng |
| Video mocap | Thử nguồn hợp lệ như Rokoko hoặc công cụ tương đương. Đo cả quay, xử lý, chuyển rig, khử rung, sửa tay và chân |
| Thư viện | Chọn chuyển động tương đồng, ghi giấy phép, đo tìm kiếm, hiệu chỉnh tư thế cơ sở, chuyển rig và sửa sai lệch tỷ lệ |
| Hỗ trợ vật lý | Thử Cascadeur khi khả thi, ghi kích thước, trọng tâm, cách đưa về rig, quyền xuất và mức sửa. Bản chỉ xem trong công cụ chưa chứng minh được toàn quy trình |

Ưu tiên công cụ sẵn có và thử được trước khi mua. Kiểm giá, quyền thương mại, hạn mức, định dạng, điều khoản video và quyền cung cấp dữ liệu tại thời điểm dùng. Không đưa video cá nhân hoặc tài sản nội bộ lên dịch vụ ngoài khi chưa có quyền. Ghi rõ công cụ nào chỉ dùng tham khảo.

### Phiếu đo một lượt

| Bản ghi | Đơn vị và quy ước |
|---|---|
| Nhận diện | Bài, phương pháp, lượt, Git, tệp và SHA, công cụ, cấu hình, nguồn và quyền |
| Thời gian | Phút thiết lập một lần, phút tạo thô, chuyển rig, sửa, xuất, QA, tổng từ đầu tới cuối. Tách thời gian máy, agent và chủ dự án. Đánh dấu phần chồng nhau |
| Sửa lỗi | Lượt agent tự sửa, số lần gửi duyệt, lỗi chủ dự án phát hiện, lỗi mới, lỗi còn mở theo mức độ. Phân biệt thay ý đồ và lỗi triển khai |
| Kết quả | Sai số, quỹ đạo, trượt chân, điểm tì, dung lượng clip và tổng tải, bằng chứng các góc, phiên bản đạt hoặc bị loại |
| Chi phí | Tiền, đơn vị tiền, credit, quyền xuất, công sức học công cụ và chi phí lặp lại. Chưa biết thì ghi chưa biết |

Chấm mỗi tiêu chí từ 1 đến 5, điểm cao tốt hơn. Với thời gian, công sức và chi phí, dùng số đo gốc và công bố cách quy đổi nhất quán trước so sánh. Điểm quy đổi trên 100 bằng tổng từng điểm nhân trọng số phần trăm rồi chia 5. Đây là cách vận hành bảng trọng số, không phải ngưỡng duyệt mỹ thuật M2.

| Tự nhiên | Phong cách | Tiếp xúc | Mượt | Thời gian | Công sức chủ dự án | Tái sử dụng | Chi phí |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 20% | 15% | 15% | 10% | 15% | 10% | 10% | 5% |

Không xếp hạng tổng khi thiếu dữ liệu cần thiết. Lỗi nghiêm trọng, sai điểm kết thúc hoặc mất tiếp xúc bắt buộc phải sửa trước khi chọn. Một đến hai lượt duyệt nghệ thuật cho clip đơn giản là mục tiêu thử. Không cam kết thời gian hay tỷ lệ tiết kiệm trước khi đo.

## 6B–6E · Từ cách đã chọn đến đoạn chơi thử

| Mốc | Công việc | Điều kiện trình duyệt |
|---|---|---|
| 6B · Cảnh làm việc | Bản làm việc độc lập, sàn, ngai, camera kiểm tra và góc chơi, nhóm điều khiển, thao tác ngón và vải, chuyển IK/FK, đảo bên, Pose Library, xem nhanh, nhập chuyển động theo kết quả 6A | Mở lại được, tạo và sửa một tư thế, thử đổi IK/FK không nhảy, thử áp tay đối diện, xuất rồi đối chiếu. Giữ nguyên rig chuẩn |
| 6C · Thư viện | Dựng từ nguồn đã duyệt. Tổ chức Locomotion, Posture, Hands, Interaction và Combat khi có clip. Ưu tiên đứng, ngồi, đổi hai chiều, đi, xoay, nhìn, nâng tay, nắm, thả, cầm và nâng ngai | Mỗi clip có đầu cuối, Root, marker và điều kiện nối. Kiểm một trường hợp tái dùng trên Vua khi phù hợp, ghi khác biệt. Chỉ tạo `animation.blend` và thư mục dưới `assets/animations/{humanoid,quadruped,rigid}` cho họ có clip thật. Tận dụng `blender/pipeline/animation` hiện có |
| 6D · Ghép runtime | Kế thừa thử nghiệm Bước 0. Kiểm pha chân trụ, hướng, quãng đường, chuyển giữa bước, tiếp xúc khi gắn và nhả, tạm dừng, đổi tốc độ, thiếu clip, hiệu năng | Không trượt hoặc bật rõ ở điểm nối, đích và hướng đúng, phục hồi được. Bằng chứng nhiều hướng và hai nhân vật. Phân biệt lệnh thử với luật cờ |
| 6E · Đòn hoàn chỉnh | Chốt hành động và mục tiêu trong phạm vi mở. Ghép tiếp cận, lấy đà, chạm, phản ứng, camera, âm thanh, hiệu ứng và hồi phục. Xem trước khi thêm hiệu ứng | Điểm chạm và marker khớp, phản ứng đúng một lần, không đánh trúng quân kề, bỏ qua và đặt lại sạch. Báo riêng những yêu cầu M2 chưa có |

Các ý tưởng Hậu phe phẩy, đứng lên tát, vung ngai và Vua chém kiếm cần phiên bản tham chiếu và tình huống riêng. Không coi danh sách này là lệnh dựng đồng thời. Khi đổi hợp đồng lưu clip, API, rig hoặc tiêu chí duyệt, ghi quyết định theo [sổ ADR](decisions/README.md).

## Camera chiến đấu từ 6E

Áp dụng [ADR-038 · Ba mức trình diễn và ba tầng xử lý che khuất](decisions/038-combat-camera.md). Kiểm riêng quân chắn đường đi và động tác. Che tạm, phục hồi cả bóng, kiểm Impact một lần dù vướng cung. Hoãn chỉnh âm va chạm.
