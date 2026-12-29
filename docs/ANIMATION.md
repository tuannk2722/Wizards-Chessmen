# Sản xuất chuyển động cho tượng chạm cổ

Trong [ván F](validation/scale-runtime.md), Vua trượt và xoay nguyên cụm theo [ADR-055](decisions/055-king-lap.md). Mã dùng cùng hệ số 0,87 × 1,02 ở K01, K03, tư thế chịu đòn và lúc vỡ. Hậu giữ 94% khi ngồi, đứng lên, đánh, ngồi lại và vỡ cùng ngai. Đọc điểm chạm từ [Hậu ăn Mã](../assets/animations/scale-knight.json) và [hai chiều Hậu với Tốt](../assets/animations/scale-pawn.json). Giữ số đo cũ cho bản đối chứng.

[Tốt M3.3A r2](decisions/048-pawn.md) dùng một gốc cứng cho cả hai phe. Đế đạt đỉnh bằng cao độ chạm cộng 46 mm ở F38, chạm F44 và dừng F49 ở 30 Hz. Trong [cảnh Blender](validation/m33a.md#chot) tương ứng F76, F88 và F98 ở 60 Hz. Đòn rời mang sẵn dịch chuyển gốc cho mục tiêu Tốt. Dùng [quỹ đạo theo chiều cao](../web-preview/pawn/attack.ts) để dựng lại với mục tiêu khác.

Dựng chuyển động Hậu trên Master Rig Front. Duyệt hiển thị mới ở [Hậu M2](decisions/040-queen-m2.md) với 16 clip 6C gốc. Dùng 20k cho hồi quy các bài đã khóa.

Với [Vua M2](decisions/041-king-m2.md), dùng tư thế tay khép 9,5° và khuỷu gập 19° làm nền. Chỉ cộng dao động và trễ pha khi di chuyển. Chuyển dần về tư thế này sau khi nhả tay vịn, giữ tay phải theo chuôi trong Handle. Tư thế gắn xương ở 4B vẫn dùng để tính trọng số. Khi kiểm dáng mặc định, xem F0 trong runtime.blend và mở GLB riêng khi chưa phát clip.

Áp dụng [ADR-032](decisions/032-animation-workflow.md) trong phạm vi [SPEC](SPEC.md). Đọc [hợp đồng tài sản](ASSETS.md) và ADR riêng của quân trước khi mở cảnh. Ghi kết quả theo [QA](QA.md). Hậu Front có [cảnh làm việc 6B](../README.md#work6b). Xem [giới hạn đã thử](validation/stage-6b.md) trước khi dùng.

## 1. Chốt ý đồ và giới hạn của clip

Agent tự điền bản mô tả dưới đây từ yêu cầu, mẫu đã duyệt và tham chiếu. Chỉ hỏi phần thiếu ảnh hưởng bản sắc, phạm vi hoặc dữ liệu được duyệt. Không bắt chủ dự án chỉ định góc xương.

| Trường | Nội dung phải xác định |
|---|---|
| Hành động | Quân, phe, tình huống, cảm xúc, góc chơi, ý nghĩa người xem phải nhận ra |
| Nguồn | Tệp, phiên bản, quyền, khung tham chiếu, phần bị che hoặc phải suy đoán |
| Đầu và cuối | Tư thế, ô, hướng, Root, chân trụ, tay đang giữ gì, vị trí đạo cụ và trạng thái nối tiếp |
| Pha | Thứ tự chuyển trọng tâm, lấy đà, dẫn động, chạm, chịu lực, theo đà, nhả và hồi phục khi phù hợp |
| Ràng buộc | Cặp bề mặt, hướng, điểm tựa, khoảng thời gian, không gian đo, phần được ép và phần phải tránh |
| Đánh giá | Mẫu đối chứng, góc và tốc độ xem, điều kiện loại, phép đo, trường hợp biên và hạn chế |

Dùng video cho trình tự và nhịp. Dùng ảnh cho hình khối, đường bao và điểm tựa. Nếu cần quay mới, ưu tiên toàn thân thấy chân và đạo cụ từ bên và chéo, ánh sáng rõ, máy ổn định. Dùng vật nhẹ an toàn. Hai góc quay riêng không tự tạo dữ liệu mocap đa camera đồng bộ. Ghi rõ thiếu tham chiếu và dùng mẫu tương đương đã cho phép khi đủ căn cứ.

## 2. Chọn cách tạo chuyển động

| Tình huống | Bắt đầu từ | Hoàn thiện trên nhân vật đích |
|---|---|---|
| Chống má, vịn, rút kiếm, cầm ngai | Tư thế chính trực quan, Pose Library, video | IK điểm tì, hướng lòng tay, từng ngón, áo và vùng bị che |
| Đứng lên, đi, xoay, vẫy | So keyframe, thư viện và video mocap | Sửa chuyển trụ, khoảng bước, đường cung và thần thái |
| Đòn có lực, ngã, bật ngược | Video mẫu, thử hỗ trợ vật lý khi khả thi | Sửa đà, quán tính, tiếp xúc, điểm dừng và an toàn với quân bên cạnh |
| Thở, nhìn, điều chỉnh tay chân | Lớp chuyển động bổ sung, IK hoặc hướng nhìn có giới hạn | Giảm hoặc tắt ảnh hưởng khi đang khóa tiếp xúc. Không đổi logic |
| Kỵ sĩ, ngựa, Tốt | Chuyển động riêng theo họ và gốc chung khi cần | Kiểm yên, bàn đạp, tiếp đất hoặc độ cứng của khối |

Mocap, chuyển động tạo từ văn bản và thư viện đều là đầu vào thử. Không gán trước phần trăm hoàn thành. Nếu cân nhắc thuê animator, đề xuất một clip mẫu, tệp chỉnh sửa được, phụ thuộc, quyền sử dụng và bài kiểm trước khi quyết định. Không tự gửi tài sản.

## 3. Dựng và sửa trong Blender

1. **Chuẩn bị.** Xác minh đường dẫn, rig, lớp, phiên bản, tỉ lệ, fps và dấu khóa. Dùng bản làm việc mới. Không sửa trực tiếp BLEND chuẩn. Nếu dùng MCP, xác minh đúng phiên, cảnh và dữ liệu chưa lưu. Không thay cảnh của người dùng. Nếu MCP không dùng được, dựng và kiểm qua CLI. Ghi rõ phần chưa xem trực tiếp.
2. **Tư thế chính.** Đặt camera kiểm tra và góc bàn cờ. Làm trên controller của Master, mở nhóm Fingers hoặc Cloth khi cần. Đặt Root, hông, chân trụ, thân, vai, đầu, khuỷu, cổ tay và ngón theo quan hệ chịu lực. Dùng nội suy Constant để duyệt đường bao và nhịp từng tư thế. Số tư thế phụ thuộc hành động.
3. **Tư thế trung gian.** Quyết định phần dẫn và phần theo. Đặt thời điểm nhả điểm tựa cũ, tránh vật, đổi hướng lòng tay, đón tải và hãm. Xem Motion Paths ở cổ tay, khuỷu, đầu, hông, gót và mũi. Kiểm trục xoay, cực khuỷu/gối và tính liên tục khi đổi IK/FK.
4. **Đường cong.** Chỉnh nhịp và quãng dịch giữa khung trong Graph Editor. Dùng Bézier khi hợp, kiểm vượt đích và xoay vòng ngoài ý muốn. Tránh cùng nhịp cho mọi khớp. Giữ lực ghìm và độ trễ vừa phải để không làm tượng biến dạng như cao su.
5. **Chi tiết.** Kiểm cả lúc chịu tải lẫn sau khi nhả. Tinh chỉnh ngón, cổ, vương miện, vạt áo và ống tay. Giữ biến dạng dùng chung theo tư thế và áp lực. Không vá đỉnh, tạo morph chữa riêng mỗi clip hay thay hình thể đã duyệt.
6. **Tái sử dụng.** Lưu tư thế theo nhóm xương để có thể thay tay mà giữ chân và thân. Thử đảo trái phải rồi kiểm bất đối xứng của tư thế ngồi và đạo cụ. Không tạo chuỗi phụ thuộc Rig 02 → 05. Giữ Action nguồn có thể chỉnh, đặt tên theo mẫu `AN_Queen_SeatedCheek`. Xác minh Action/slot, NLA nếu dùng và kênh thực được xuất. Không ghi đè bản nguồn bằng bản bake từng khung.

Python có thể sinh tư thế, giải IK, tính đường đi, điều phối và kiểm thử. Khi phải đoán liên tục nhiều góc, quay lại tư thế chính, tham chiếu và điều khiển trực quan. Đừng lặp lại chu trình chỉnh số và xuất toàn bộ để tìm dáng.

## 4. Chuyển rig và tỷ lệ

- Kiểm đơn vị nguồn, fps, trục lên và trước, chiều hệ tọa độ, Root, Pelvis, rest pose, trục xương cục bộ và chuỗi tay chân. Ánh xạ theo chức năng. Giữ tên `Root/Pelvis/Spine/Chest/Neck/Head`, hậu tố `_L`, `_R` và ngón như `Thumb_01_L` theo rig thật.
- Nếu cần T/A, dùng tư thế hiệu chỉnh hoặc bộ xương trung gian riêng. Không đổi Front, bind, trọng số hay dùng kết quả nghiên cứu T/A làm nguồn. Tách chuyển động toàn cục và chuyển hông tương đối. Chuyển hướng xoay qua hệ cơ sở tương ứng.
- Chỉ đổi kích thước khi công cụ yêu cầu. Đo theo cùng mốc giải phẫu, ghi có tính vương miện hay không. Dùng tỷ lệ chiều dài đích chia chiều dài nguồn cùng đơn vị. Xử lý đồng bộ cơ thể, Root, quãng dịch, ngai, sàn và mốc cầm. Đảo biến đổi khi nhập lại. Không mặc định ×20, không nhân trực tiếp góc xoay, không bù tỷ lệ hai lần.
- Thử vòng đi và về với dáng nghỉ, một bước 60 mm và một điểm cầm trước clip dài. Kiểm chiều trái phải, tầm với, chân trụ, đầu gối, hướng ngón, trang phục và tốc độ sau khi đổi tỷ lệ. Chỉ bake sang xương xuất sau khi xem lại.

## 5. Kiểm theo tiếp xúc

| Vùng | Trước → giữ → nhả | Lỗi phải chủ động tìm |
|---|---|---|
| Chống má | Rời đùi/tay vịn → đưa tay tránh thân → khuỷu có điểm đỡ → đầu tựa → nhấc tải và tách | Mu tay chạm thay lòng tay, ngón chạm sai vùng, che mũi, mất cằm, khuỷu lơ lửng, cổ gãy, tay dính sau nhả |
| Ngồi và đứng | Đế có điểm trụ → đổi tải giữa ghế, tay và chân → hông rời hoặc về ghế | Chân trượt, hông bật, váy lộ qua ghế, vạt choàng bị kéo căng |
| Hai tay nâng ngai | Tiếp cận → nắm → nâng và đổi hướng → đặt đế → mở ngón | Hai tay kéo ngai biến dạng, ngón xuyên mép, thả trước khi đặt, đạo cụ nhảy khi đổi cha |
| Đi và xoay | Gót hoặc mũi nhận tải → giữ vùng trụ → lăn chân, đổi trụ | Khóa cả đế mọi lúc, chân trượt khi trộn, gối đảo, lệch hướng hoặc tâm ô |
| Đánh | Lấy đà → đạt đúng mặt mục tiêu → theo đà và hồi phục | Va trước marker, chạm không tới, đập quân kề, mảnh vỡ sai tư thế |

Đo bàn tay tương đối với vùng má hoặc grip chuyển động. Đo chân trụ trong thế giới. Kiểm cả vị trí, hướng bề mặt, diện tích tì phù hợp, độ trượt khi giữ và khoảng tách sau nhả. Phân biệt ép tự nhiên ở nách, vải, đùi và tay vịn với xuyên lộ, mất thể tích, nhấp nháy. Không tạo khe để đưa số giao về 0. Khoanh ngoại lệ theo vùng, bên, tư thế, pha và lý do. Tiếp tục kiểm ngoài vùng.

**Ca hồi quy 5C.** So [ảnh và nhận xét 5C](validation/queen-cheek.md), cả hai bên Palm và Lewis. Ở khung 90 xem cận mặt, ngón, cằm và điểm đỡ khuỷu. Xem thêm 48, 65, 78,5, 111,5, 120, 135 và phát liên tục. So khi ẩn khăn và khi mặc lại. Đo hướng lòng tay và phần cằm nhìn thấy, đừng chỉ đo đỉnh gần nhất. Khung và ngưỡng 5C thuộc đúng clip đó.

## 6. Xuất và chuyển giao

Ghi khoảng khung, fps, thời lượng, đầu cuối, vòng lặp, Root có tiến hay đứng tại chỗ, đạo cụ, tiếp xúc và marker theo thời gian clip. Xác nhận một nơi sở hữu dịch chuyển, tránh cộng hai lần giữa Root và trình phát. Xuất chuyển động đã tính của xương biến dạng, morph và đạo cụ cần thiết. Không dựa vào controller hoặc ràng buộc Blender khi phát GLB.

Đối chiếu bản nhập lại và trình phát theo [QA](QA.md), kể cả khung lẻ, đầu cuối, đường nối và playback thật. Giữ manifest và clip cùng phiên bản. Với clip rời, kiểm tên node, tương thích rig, morph, thời lượng và mẫu sau giải nén. [Bước 0](validation/step0.md) là thử nghiệm. Chưa chốt định dạng thư viện phát hành.
