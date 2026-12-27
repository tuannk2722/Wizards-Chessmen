# M3.2 r5 · Điều tra Hậu ăn Mã ngày 28/12/2026

[Trở về bàn giao](m32.md#r5) · [Mở so sánh ảnh và âm trên máy dự án](../../artifacts/m32/audit-r5/index.html) · [Ràng buộc camera](../decisions/038-combat-camera.md)

Chủ dự án yêu cầu kiểm tra hiện tượng chỉ còn đuôi tiếng va, đổi hướng khi vào cảnh, khựng lúc vỡ và cách chọn góc. Codex đo trên r5, có hai lượt kiểm riêng về hướng trong Chrome và che khuất trong Blender. Chưa thay bản chơi, dữ liệu đã chốt, quyết định sản xuất hoặc trạng thái duyệt. Các phương án so sánh chỉ chạy trong bộ nhớ. Không tạo âm mới, 0 credit.

## Kết luận theo mức ưu tiên

1. **FX-02–03, UX-05.** Có đường lỗi phần mềm có thể làm mất đầu tiếng. Chưa biết điều gì đã khởi phát trên máy người chơi. Nên sửa cơ chế đồng bộ trước khi quy cho loa hoặc cấu hình máy.
2. **PHYS-01–05, NFR-04, T-04.** Giữ bước chuẩn bị r5. Bổ sung đúng biến thể vẽ bóng trước ván. Tách chi phí dựng bóng khỏi thời gian Rapier. Chỉ tính trước vật lý nếu cải thiện cả cảnh.
3. **ANIM-04, 07–08, 11.** Tách xoay để đánh, xoay của quân nhường và xoay biểu kiến do camera. Ưu tiên loại các cú xoay lớn có phương án tiếp xúc khác. Bảo toàn xoay chiếu ở đích của [ADR-046](../decisions/046-near-and-check.md).
4. **CAM-02–05.** Chọn góc theo phần nhìn thấy của cả Hậu, Mã và cạnh ngai qua nhiều nhịp. Giảm góc xoay máy khi hai quân kề nhau. Giữ cùng phía trục đánh, tắt điện ảnh, thao tác tay và trả đúng góc người chơi.

## Tiếng va bị cụt

**Đường âm.** [Bản phối](../../web-preview/scripts/m2-sound.mjs) giữ hai WAV gốc. Bản nhúng khớp SHA-256 trong manifest. PCM stereo 48 kHz, bắt đầu chèn va ở mẫu 179.773 (3,74527 s), đỉnh 183.732 (3,82775 s). Khoảng 95% năng lượng kênh trái của tiếng va nằm trong 500 ms đầu. Mất khoảng này có thể chỉ còn tiếng mảnh nhỏ. [Đòn sát](../../web-preview/game/combat.ts) cho phép phát từ 9 khung trước đỉnh. Khoảng đệm đến đầu WAV va là khoảng 218 ms thời gian cảnh, còn 109 ms ở 2×, trước khi trừ thời gian đợi tới khung cập nhật. Các lượt sát đo được đều bắt đầu trong khoảng lặng, đúng yêu cầu bỏ tiếng trượt.

**Đo trên Chrome.** Bấm thật từ khai cuộc và từ trang b8e5. Gắn nhánh AudioWorklet vào sau GainNode, ghi kênh trái cạnh đường ra mặc định. Tách thao tác ghi khỏi các đo hiệu năng bên dưới. Bảy lượt bình thường gồm b8e5 lần đầu và lặp, c5c6 ở 1× và 2×, d5c6 ở 1× và 0,5×, f3f6 ở 1×. Đủ đỉnh ở cả bảy, biên độ tuyệt đối 0,616–0,618 sau mức âm 0,8. Có lượt đầu b8e5 báo running nhưng currentTime vẫn 0 trong năm lần lập lịch đầu, nguồn mở bảy lần khi trượt. Chưa thấy tự mất đầu tiếng va trong bảy lượt đó.

| Cùng nước c5 ăn c6, 1× | Số lần mở nguồn | Đỉnh tuyệt đối | Năng lượng so với bình thường |
|---|---:|---:|---:|
| R5 bình thường | 1 | 0,618 | 100% |
| R5 ngắt đồng hồ âm gần va | 10 | 0,193 | 1,5% |
| Thử giữ đồng hồ cảnh khi âm bị ngắt | 1 | 0,618 | 100% |
| R5 ép luồng chính đứng 350 ms | 2 | 0,618 | 182,2% |

Các mẫu nghe trong [bảng so sánh](../../artifacts/m32/audit-r5/index.html#sound) dài 2 giây, từ −0,5 tới +1,5 giây theo đồng hồ âm tại khung vỡ, cùng hệ số, không chuẩn hóa. Năng lượng là tổng bình phương mẫu trong cửa sổ này. Dùng cửa sổ ngắn để loại hẳn tiếng trượt sau đòn. Trường power trong nhật ký thô dùng cửa sổ dài hơn, có thể lẫn đầu tiếng trượt khi chủ động ngắt. Bộ hẹn yêu cầu nối lại sau 550 ms. Chênh sự kiện suspended → running thực tế 721 ms ở r5 và 675 ms ở thử giữ hình. Lỗi được tạo có kiểm soát, không phải xác suất gặp trong ván.

**Cơ chế.** [duelAudio.ts](../../web-preview/game/duelAudio.ts) so con trỏ PCM dự đoán với thời gian cảnh ở từng lần vẽ. Lệch quá 65 ms thời gian thực sẽ stop, disconnect và mở nguồn mới ở vị trí hình đang đứng. [Khi ngắt AudioContext](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/suspend), đồng hồ âm dừng. R5 vẫn dịch con trỏ hình. Lượt lỗi nhảy từ 3,533 s qua 3,783 và 3,889 đến 4,328 s khi đồng hồ âm vẫn 2,17067 s. [Độ lệch khi phát](https://developer.mozilla.org/en-US/docs/Web/API/AudioBufferSourceNode/start) bỏ qua phần đầu theo đúng lệnh đó. Phần đuôi vì thế vẫn có thể khớp. Chiều ngược lại, nếu hình đứng mà âm vẫn tiến, [Board.tsx](../../web-preview/game/Board.tsx) giới hạn bước 120 ms. Khi hình trở lại có thể phát lặp đỉnh vừa nghe. Thử b8e5 và c5c6 đều thấy hiện tượng này.

**Phương án.** Lập lịch trước trên [đồng hồ Web Audio](https://web.dev/articles/audio-scheduling) khi đã xác nhận con trỏ tiến. Bảo vệ phần đầu của cú va khỏi việc hủy và phát lại mỗi khung. Tách hiệu chỉnh lệch tự động khỏi yêu cầu thực sự như đổi tốc độ, tắt tiếng, pause, bỏ qua hay hủy ván. Nếu âm bị ngắt ngoài ý muốn, cho phép giữ ngắn có giới hạn trước va rồi phục hồi hoặc đi tiếp khi không có thiết bị. Không chờ vô hạn. Thử giữ hình hiện chỉ chứng minh nguyên nhân, kéo dài cảnh và chưa xử lý trường hợp running nhưng con trỏ đứng. Khi kiểm trên thiết bị thật nên ghi thêm [getOutputTimestamp](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/getOutputTimestamp), độ trễ đầu ra và chuyển thiết bị. Không dùng mốc gl.render trả về làm thời gian loa phát. Chưa kiểm đường loa, Bluetooth, trình điều khiển hoặc mất tín hiệu sau bộ trộn.

## Quân đổi hướng lúc vào cảnh

[planDuel](../../web-preview/game/duel.ts) lấy hướng nghỉ từ thế cờ. [combat.ts](../../web-preview/game/combat.ts) xoay Hậu theo trục tấn công, xoay Mã về góc 100° **tương đối với trục đó** để khớp tiếp xúc và mảnh. Camera được cập nhật sau các phép xoay này. [motion.ts](../../web-preview/game/motion.ts) còn ép quân nhường đường chéo về hướng phe. Có ba hiện tượng khác nhau.

| Bài thử | Quan sát khi bật và tắt điện ảnh |
|---|---|
| b8 ăn e5 | Hậu 0° → 45° → 0°. Mã 180° → 145°. Tốt d5 dịch 4,95 mm. Tốt e4 giữ 180° trong thế giới nhưng hướng trên màn hình thay đổi khoảng 96°. |
| Thêm Tượng Ivory ở c8 | Tượng xoay 90° → 180° → 90° và dịch 8,56 mm để nhường. Đây là xoay thật của quân phụ. |
| e6, d6, f5 lần lượt ăn e5 | Mã từ 180° về 100°, 145° và 10°. Trường hợp cuối quay 170° trong 7 khung, tương đương 233 ms ở 1×. |

426 cặp mẫu đặt cùng thời gian qua năm thế, chênh hướng thế giới 0° giữa bật và tắt. Bỏ năm lần vẽ dư sau điểm cuối của đồng hồ thử, kiểm thế cuối riêng. Nếu chỉ bỏ xoay Mã, dùng marker cũ, khoảng từ điểm va đến bề mặt gần nhất là 4,83 mm ở b8, 3,67 ở d6, 6,31 ở e6 và 0,36 ở f5. Ba trong bốn vượt tham chiếu QA 3 mm. Giữ cả hướng cũ của mảnh có thể làm tâm mảnh bật tới 48,16 mm ở f5.

**Đối chứng đổi hướng trong Blender.** Quét F19–114 bước ¼ khung, chia đôi khoảng giao đầu 12 lần. 8 lớp Hậu, ngai, 12 lớp Mã ở tư thế gắn xương, tỷ lệ 0,87. Cả ba phép đối chứng ở 100° tái lập đúng F93,8322, F93,8746 và F94,4686. Thử giữ Mã nhìn thẳng theo phe. Góc trong bảng đo tương đối với hướng tấn công.

| Tầm | Ngai chạm ngựa trước | Trường hợp khác |
|---|---|---|
| Xa, 69 mm | 90°, 270° | 0° chạm váy, 45° chạm khiên, 135° và 225° chạm giáo, 180° và 315° vướng thân |
| Sát thẳng, 70 mm | 90°, 270° | 0° vướng vải, 180° giáo chạm khăn |
| Sát chéo, 98,995 mm | 135°, 315° | 45° chạm khiên, 225° chạm tay áo kỵ sĩ |

Chỉ **6/16** tổ hợp có đúng cặp chạm đầu trong phép thử. Đây là mẫu hình học từ lúc bắt đầu đứng, chưa xác minh toàn pha xoay, chuyển K01, tư thế ngoại lệ khi chiếu, tầm với mọi hướng hoặc khả năng đọc đòn. Ví dụ f5 ăn e5 ở 270° có thể thử giữ Mã, đo lại marker F93,4839 cùng điểm va, hướng xung và cả 16 mảnh. Ở b8 ăn e5, góc 135° khiến ngai trúng giáo ở F93,3523. Nên tìm góc đón gần hướng ban đầu nhất vẫn qua kiểm tiếp xúc, giới hạn tốc độ xoay và kiểm đồng thời với đường máy quay. Với quân phụ, tính hình chiếu theo đúng hướng đang đứng trước khi quyết định cần xoay để nhường.

## Khựng lúc bắt đầu vỡ

### Cảnh ít quân và ván đủ 32 quân

Đo riêng thời gian thực trong Chrome, không chụp ảnh khi đo. Mốc là khoảng giữa hai lần gl.render trả về trước và sau khi có 16 mảnh. Mỗi lượt bên dưới mở lại trang, chưa xóa cache trình điều khiển. So cả sáu khung đầu vì khung đầu có thể đúng lúc Rapier chưa tiến bước nào. Ba lượt lặp cùng trang ghi riêng trong metrics2. Không lấy lại số M2 cũ làm số hiện tại.

| Thế và thử nghiệm | Khung vỡ đầu (ms) | Tổng sáu khung đầu (ms) |
|---|---|---|
| b8e5, bỏ riêng warm | 115,1 và 92,4 | 292,4 và 204,4 |
| b8e5, r5 | 38,4 · 25,7 · 37,1 | 189,4 · 134,1 · 174,9 |
| b8e5, thử tính trước 48 bước | 35,4 · 23,1 · 34,1 | 153,7 · 152,8 · 147,6 |
| c5c6, r5 trong ba loạt | 69,2 · 90,0 · 97,9 · 99,1 · 94,7 · 106,6 | 184,8–243,4 |
| c5c6, chỉ tính trước 48 bước | 82,7 và 94,0 | 164,3 và 187,0 |
| c5c6, vẽ thử hai lần | 50,3 · 36,0 · 57,2 | 233,5 · 244,9 · 237,4 |
| c5c6, biên dịch nhóm mảnh trước lần vẽ thử | 35,3 · 39,2 · 42,7 | 221,2 · 183,7 · 253,5 |
| c5c6, biên dịch và tính trước 48 bước | 27,5 và 32,0 | 172,9 và 160,4 |

**Việc đã có.** [loadCombat](../../web-preview/game/combat.ts) nạp hình học và bao lồi, tính đường va, chạy thử Rapier 0,2 s, vẽ mảnh và bụi bằng cùng renderer, giữ vật liệu mờ. Khi bắt đầu nước đi, game đã tạo world mới theo thế hiện tại. [ShatterSystem](../../web-preview/study/shatter.js) bước 360 Hz từ lúc va. Bỏ warm vẫn còn các bước chuẩn bị khác. Con số 131–424 ms trong plan.md thuộc thí nghiệm M2 cũ. Thời gian warm của r5 ở b8e5 là 1,06–1,97 s gồm cả lần dựng đầu cảnh, không thể coi toàn bộ là chi phí thêm.

**Điểm còn thiếu.** Tại c5c6, số lệnh vẽ 117 → 190, tam giác 1.590.266 → 1.622.532. Tại b8e5 là 62 → 135 và 602.313 → 634.579. Cùng mức tăng 73 lệnh, 32.266 tam giác. Ở cả sáu lượt c5c6 r5, số chương trình 21 → 22. Chỉ dời vật lý hoặc đổi phe chuẩn bị vẫn gặp bước tạo chương trình ở c5c6. Trong loạt theo dõi WebGL riêng, chương trình thêm là depth với UV. Đọc getProgramInfoLog trong lần đầu sử dụng mất 22 ms ở r5 và 32 ms khi chỉ đổi Mã thử thành Crimson. Các chương trình vẽ màu mặt ngoài, mặt gãy và bụi đã có. Thời gian chờ có thể bao gồm trình điều khiển, không quy toàn bộ cho một phép biên dịch trên CPU. Ở b8e5 chương trình bổ sung đã có trước khi vỡ.

**Nguyên nhân và cách xử lý thử.** Kiểm bản Three.js 0.187.0 cài tại máy. WebGLRenderer.render gọi shadowMap.render trước setupLights. WebGLShadowMap.getDepthMaterial nhận map của vật liệu. Các khóa depth trong lần thử đầu thiếu bộ đếm đèn của những lần vẽ sau. Gọi [WebGLRenderer.compile](https://threejs.org/docs/pages/WebGLRenderer.html) cho nhóm mảnh khi đã gắn vào cảnh, truyền camera thử và scene thật làm targetScene, rồi mới chạy lượt vẽ warm hiện có. Lúc này setupLights đã chạy, chỉ còn 17 chương trình trước và sau vỡ. Xem thêm [chi phí đồng bộ WebGL](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices). Không tắt kiểm shader hoặc bóng.

Trong cùng loạt primed1, hai lượt đối chứng r5 là 94,7 và 106,6 ms. Ba lượt biên dịch riêng nhóm mảnh là 35,3–42,7 ms. Lời gọi compile mất 11,7–21,3 ms trên CPU, không đại diện cho toàn bộ chênh lệch thời gian tải. Vẽ cả cảnh thêm một lần mất 165–418 ms ở ba lượt chỉ vẽ đôi. Ưu tiên thử compile trước vì tác động hẹp. [Đo thời gian GPU](https://developer.mozilla.org/en-US/docs/Web/API/EXT_disjoint_timer_query) ở khung vỡ trong ba lượt compile cho 21,8–24,6 ms. P95 cả đòn 34,7–42,6 ms, vẫn vượt ngưỡng tham khảo 33,3 ms. Không cộng thời gian GPU với khoảng giữa hai khung.

**Giới hạn mô phỏng.** Thử lưu trước 48 bước của chính world vừa dựng, mỗi khung trước đòn tiến tối đa một bước, chỉ hiển thị sau marker. Khi ghép với compile, chi phí vật lý đo trong sáu khung đầu còn 5,2 và 16,3 ms nhưng trước va tăng lên 111–137 ms cộng dồn. Có lượt p95 trước va tới 49 ms. Chưa đề xuất đưa cách này vào ván. Nếu tiếp tục, đặt ngân sách theo thời gian thực còn dư, kiểm tại 0,5×, 1×, 2× và bảo toàn pause, hủy, đúng bước, đúng thế và không lặp xung. Cần đo thêm hình thực được trình bày trên màn hình, nhiều máy và thời gian chơi dài.

## Vì sao camera đôi khi chọn góc khó nhìn

### Tách M2 khỏi game đang chơi

Dùng ba phép thử đơn giản với [framing.js](../../web-preview/study/framing.js) của cảnh riêng. Một tia tới điểm va bỏ qua vật chắn trong Group vì không đi xuống con. Bật đệ quy cho một giao. Hàm đổi độ đục đọc material trên Group gây TypeError. Bốn nhóm cách tâm 210 mm mỗi trục khiến camera nâng lên 50° với 0 vật cản. Đây là thử truyền vật chắn vào mô-đun cũ. M2 r3 bình thường không có danh sách quân phụ này.

Game gọi [shot.ts](../../web-preview/game/shot.ts). Mã đã [dò xuống các mesh con](https://threejs.org/docs/pages/Raycaster.html), gom theo quân, sao vật liệu từng lớp khi mờ, hoàn nguyên và chỉ đếm ô gần trong 1,55 ô khi xét bị vây. [Bài hồi quy](../../web-preview/tests/shot.test.mjs) kiểm nhóm lồng, mảng vật liệu, bóng, bốn quân xa và góc cao. Ba lỗi cũ đã được xử lý trong đường chạy này. Còn các vấn đề sau.

- Hệ thống thử ngang 35°, 35°, 35,5°, 36° với cao 28°, 32°, 36°, 42°. Bằng số quân chắn thì chọn góc đầu. Một tia ở rìa hộp và một tia thẳng vào điểm va cho cùng mức phạt. Khoảng cách máy phụ thuộc chủ yếu vào độ cao Mã, khoảng hai tâm và tỷ lệ khung.
- 31 tia kiểm một điểm và hộp Mã tại một tư thế. Không đo Hậu bị che bao nhiêu, đầu ngựa che mép ngai, hoặc ngai che tay và mặt Hậu. Quân có thời gian ẩn vì vướng đường quét bị loại khỏi danh sách dò cho toàn cảnh. Ví dụ ở c5c6, Tốt d6 chỉ bắt đầu ẩn hoàn toàn tại 2,787 s, sau mốc va 2,729 s. Đây là lỗ hổng trong phép xét, chưa chứng minh Tốt đó che điểm va.
- Bốn phía gần dùng số vùng có quân, không đo trực tiếp độ che của từng vùng. Chỉ tìm góc cao khi bị vây hoặc trên hai quân cản. Một góc không có quân phụ chắn vẫn có thể bị chính hai nhân vật che.
- Với c5c6, phương vị máy quay đi 145° trong 0,5 s khi vào cảnh. Gần nửa vòng này trùng lúc hai quân xoay trong 0,233 s đầu. Đo mô hình camera ở 120 Hz trên 112 nước × 4 góc chơi, không đưa quân chắn vào, hộp Mã cao 80 mm. Không thấy đổi phía trục. Tốc độ đổi hướng camera cực đại xấp xỉ 447°/s với sát thẳng từ góc mặc định, 942°/s ở một ca sát chéo nhìn từ trên. Đây là độ thay đổi toàn bộ hướng camera theo thời gian cảnh, chưa phải tốc độ khung thực. Nhìn từ trên vẫn có thể xoay mạnh cả bàn ngay cả khi vị trí mắt dịch ít.

### Đo mức tự che giữa hai quân

Ba pose tiếp xúc × 1.248 cặp ngang và cao × ba mốc trước va 1, 0,35 và 0,01 khung, tổng 11.232 hàng. Blender đo lớp đầu tiên trên 49 tia trong đĩa bán kính 4 mm quanh từng vùng, hướng tới điểm va trên ngựa và đỉnh cạnh ngai gần nhất. Kiểm bổ sung đường bao trên 33 góc ở bảy thời điểm. Số tia không phải phần trăm toàn nhân vật. Ảnh Chrome dùng quân và bóng thật trên bàn, 9 thế × 5 thời điểm × 2 góc, gồm cả ba thế từ khai cuộc, đường chéo dài nhất và thế đông quân.

| Thế và phía nhìn | Ngang / cao hiện tại → thử | Tia thấy cạnh ngai ở −0,01 khung | Nhận xét |
|---|---|---:|---|
| b8e5, dương | +35° / 28° → +35° / 36° | 25 → 25 | Đã thấy cạnh. Góc cao hơn giảm phần nền ngoài bàn. |
| c5c6, âm | −35° / 28° → −35° / 42° | 2 → 5 | Đầu ngựa vẫn che lúc chạm. Trước 0,35 khung thấy 13 → 24 tia. |
| d5c6, dương | +35° / 28° → +48° / 36° | 25 → 25 | Giữ cả 25 tia trên vùng ngựa. Phần thân Hậu còn thấy trong phép đo đường bao tăng từ 38% lên 54%. |
| f6e5, âm | −35° / 28° → −65° / 60° | 1 → 14 | Tách đường đòn rõ hơn, nhìn xuống đỉnh đầu nhiều hơn. Dùng làm góc dự phòng. |
| h8a1, âm | −35° / 28° → −35° / 42° | 8 → 8 | Vua nằm sau Hậu ở góc thấp. Góc cao tách nền, chưa giải quyết triệt để đầu ngựa che ngai. |

Dấu là phía máy so với trục Hậu → Mã. Hai phía không đối xứng do tay cầm, đầu ngựa, giáo và mặt ngai. Với đòn xa ở +48° / 36°, 47 tia thấy ngai nhưng chỉ 3 tia thấy ngựa. Tối đa hóa một bên sẽ chọn sai. Trên 136 cặp góc mỗi phía đã lấy mẫu trong dải 35–65° và cao 28–42°, phía âm thấy nhiều nhất 8, 6 và 1 tia cạnh ngai ở ba tầm xa, sát thẳng và sát chéo. Đổi vị trí Mã sẽ cần đo lại.

**Cách chọn nên thử.** Dùng mẫu hình học tính trước theo tầm và hướng đón để lập danh sách ngắn cùng phía. Khi đã biết thế cờ, xét cả hai hình chiếu, vùng đầu ngựa và cạnh ngai ở nhịp lấy đà, sát chạm, vỡ. Ưu tiên góc có giá trị thấp nhất trong hai vùng tiếp xúc vẫn đủ rõ. Kiểm quân phụ theo đúng thời điểm ẩn, kiểm cắt mép khung và góc quay từ góc chơi. Khi gần tương đương, ưu tiên quãng quay ngắn và ít quân phải mờ. Nếu góc thấp vẫn tự che, cho phép xét góc cao dù không bị vây. Giữ ổn định trong đòn, tránh đổi góc mỗi khung. Với ô sát, cho Hậu đứng ngay, giảm tốc hoặc kéo dài riêng chuyển động máy theo quãng quay. Tách nhịp đổi phương vị lớn khỏi nhịp xoay người. Phương pháp lấy mẫu bề mặt qua nhiều thời điểm phù hợp với [nghiên cứu camera nhiều mục tiêu](https://research.monash.edu/en/publications/occlusion-free-camera-control-for-multiple-targets/). Góc thử ở đây là các ứng viên để duyệt, chưa có góc tối ưu cho mọi thế.

## Đối chứng và cách xem lại

- Windows 11, i7-1255U, RAM 8 GB, Intel UHD Graphics qua ANGLE D3D11. Chrome 159.0.8154.113 không cửa sổ, Playwright Core, 1280 × 800, vùng vẽ 972 × 664, DPR 1. Kiểm hướng riêng 1100 × 740. Blender 5.3.0, Node 24.22.3, Three.js 0.187.0, Rapier 0.19.3. Chạy qua file cục bộ, có tải nền và dao động bộ nhớ, chưa cô lập toàn hệ điều hành. Số lượt nhỏ, không coi chênh lệch là cam kết tốc độ. Không dùng các lượt có ghi ảnh để đo FPS.
- Đối chiếu [Bước 0](step0.md), [M2](m2.md), [ADR-042](../decisions/042-m2.md), [ADR-045](../decisions/045-game-combat.md), hai tài liệu [nền](foundation.md) và phần 2, M3.2 của plan.md. Mọi thử nghiệm chỉ đánh giá M3.2. Giữ Hậu Front 3F, Vua 4D, quân Mã, hai WAV, luật và hướng chiếu. R5 và đường dẫn r4 đang chơi khớp 9 tệp qua SHA-256. game.js có SHA-256 `2c856b7c3d6c795807f871860cfbb914d757c96934a03688151b49ac4f40e22d`.
- Cách thử trực tiếp ở [README](../../README.md#m32). Trên bàn đủ quân đi e4 Nc6 Qh5 d6 Qc5 a6 Qxc6+ hoặc đổi Qc5 thành Qd5. Bài f3f6 đi e4 Nf6 Qf3 Nc6 Qxf6. Bảng so sánh thay FEN trong bộ nhớ cho năm thế bổ sung. Gốc cảnh thử b8e5 giữ nguyên. Ván chơi không có móc kiểm thử.
- [Phép đo góc trong Blender](../../artifacts/m32/research-angles/evidence.csv), [hướng thật ở năm thế](../../artifacts/m32/research-yaw/pass1/summary.json) và [thử đứng nguyên](../../artifacts/m32/audit-r5/directions.json) nằm ngoài Git. Các thư mục sau tính từ `artifacts/m32/audit-r5/`. `audio2` và `stress1` ghi tín hiệu và thời gian nguồn. `listening` giữ trích đoạn để phát. `metrics2`, `crowded1`, `shadows1`, `primed1` gồm 29 lượt đo, 26 lượt đầu trang và 3 lượt lặp. `programs1` đo lệnh WebGL riêng. `sweep-all.json` kiểm phép chiếu. `pictures1` giữ 90 ảnh so góc. `identical1` so 20 cặp PNG, mỗi thế b8e5 và c5c6 lấy 10 khung trước, trong và sau va. Cả 20 cặp giống từng byte khi chỉ thêm compile. Không suy rộng cho các thử nghiệm khác.
- Tái đo trên đúng bản r5 bằng các lệnh bên dưới, đặt tên đầu ra mới. Các script đo trong thư mục này bám theo gói r5. Khi đổi bản cần kiểm lại vị trí cắm phép đo. Một số khâu chặn tạm game.js trong Chrome để theo dõi lời gọi hay thay đúng một yếu tố. Không ghi đè gói, không dùng phiên bản đo để phát hành.

~~~powershell
Set-Location -LiteralPath artifacts/m32/audit-r5
node audio.mjs audio-next
node audio.mjs stress-next stress
node perf.mjs perf-next
node perf.mjs full-next home
node perf.mjs second-next double
node perf.mjs compile-next compile
node programs.mjs shader-next
node compare-frame.mjs frames-next
node sweep.mjs next
node views.mjs views-next
node review.mjs review4
Set-Location ../../..
~~~

- `npm.cmd --prefix web-preview run game:test` qua 22/22, `npm.cmd --prefix web-preview test` qua 8/8, `game:check` và `m2:check` khớp r5, r6b, M2 r3. [Kiểm trang đối chiếu](../../artifacts/m32/audit-r5/review3/result.json) mở đủ 45 cặp ảnh và phát bốn WAV trong trình duyệt, kiểm chiều rộng 390 px. Đọc ảnh mẫu, đối chiếu số đo và lưới. Chưa trực tiếp nghe loa hoặc kiểm mọi thế trên máy người chơi. Không nghiệm thu mỹ thuật hay mở M3.3.
