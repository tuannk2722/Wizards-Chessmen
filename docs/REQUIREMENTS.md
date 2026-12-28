# Yêu cầu và ca thử theo mã

Chuyển từ SPEC v0.1.1 tại `ab5e07a`, giữ mã để tra cứu độc lập với kho cũ. [SPEC](SPEC.md) xác định thời điểm triển khai. [ADR](decisions/README.md) xác định phạm vi khi có cập nhật. [QA](QA.md) quy định cách ghi kết quả.

- MUST là yêu cầu bắt buộc tại mốc ghi trong bảng. SHOULD là mục tiêu ưu tiên, MAY là tùy chọn. `all` áp dụng xuyên suốt. Các dòng T là ca thử tối thiểu tại mốc tương ứng.
- SRC ghi xuất xứ ý tưởng. RISK ghi nguy cơ và mức khả năng xảy ra / tác động ước tính ban đầu. Hai nhóm này tự chúng không mở việc. Không suy ra yêu cầu sao chép thiết kế hoặc cảnh tham chiếu. Xem hướng mỹ thuật nguyên bản và phạm vi mẫu nội bộ theo ADR-002.
- Dùng mã trong yêu cầu, báo cáo, lỗi và ca hồi quy. Khi thay yêu cầu, giữ lịch sử mã, dẫn ADR thay thế, sửa ca thử và chỉ dẫn mốc chịu ảnh hưởng.

## Ý định ban đầu

| Mã | Ý tưởng | Nội dung |
|---|---|---|
| SRC-01 | Cờ vua với tượng cổ sống động trên bàn cờ nhỏ | VIS, GAME, ANIM. Yêu cầu cốt lõi |
| SRC-02 | Tập trung đặc biệt vào hình ảnh và chuyển động của bộ cờ nhỏ | VIS, ANIM, DEMO. Không dùng thiết kế bộ cờ khổng lồ cuối phim |
| SRC-03 | Chuyển động tự nhiên, có tương tác vật thể, phá hủy | ANIM, PHYS, QA. Nguyên tắc chất lượng |
| SRC-04 | Phát triển xoay quanh AI | PIPE, NFR. Yêu cầu trực tiếp |
| SRC-05 | Codex, Meshy, Blender, React Three Fiber | Nền tảng web theo [ADR-001](decisions/README.md). Quyền chọn công cụ sản xuất theo [ADR-004](decisions/README.md). |
| SRC-06 | Hậu Crimson dùng ngai đánh Mã Ivory trong một thế cờ riêng | Cảnh mẫu M1/M2. Đề xuất ưu tiên |
| SRC-07 | Phòng sinh hoạt ấm, ánh sáng nến | Bối cảnh đề xuất, phân biệt với vị trí cảnh tham chiếu |
| SRC-08 | Stockfish, giọng nói, chơi mạng, phát lại | Phân kỳ M4 trở đi. Không tự động mở rộng phạm vi |
| SRC-09 | Dựng proxy trước khi dùng asset AI tốn phí | Kiểm tính khả thi ở M1 |
| SRC-10 | Kiểm tra trực quan, không chỉ dựa trên trạng thái hoàn tất tác vụ | QA. Bằng chứng thực tế bắt buộc |

## Mỹ thuật

| Mã | Mức và mốc | Nội dung |
|---|---|---|
| VIS-01 | MUST M2 | Nhận ra Hậu và Mã theo đường bao Lewis, tỷ lệ cách điệu và nét chạm ở nhiều góc. |
| VIS-02 | MUST M3 | Phân biệt sáu loại ở góc chơi. Ivory là trắng, Crimson là đen. |
| VIS-03 | MUST M2 | Vật liệu PBR gợi ngà hoặc đá cổ, có vết mòn nhẹ. Tránh bóng nhựa và ánh kim toàn thân. |
| VIS-04 | MUST M3 | Nghỉ tại tâm ô, chân đế và thân không cản chọn ô bên cạnh. |
| VIS-05 | SHOULD M4 | Phương án chờ duyệt gồm bàn gỗ cổ, nến hoặc lò sưởi, tường đá, tông đỏ nâu ấm. Bàn cờ là trọng tâm. |
| VIS-06 | MUST M2 | Ghi nguồn và phiên bản từng tài nguyên. |
| VIS-07 | SHOULD M3 | Phân biệt bề mặt chạm với mặt gãy. Giữ tỷ lệ, ánh sáng và vật liệu nhất quán giữa sáu quân. |

## Luật và chế độ

| Mã | Mức và mốc | Nội dung |
|---|---|---|
| GAME-01 | MUST M3 | Bàn 8×8, 32 quân chuẩn. Ivory đi trước, a1 tối, h1 sáng, Hậu ở d1/d8. |
| GAME-02 | MUST M3 | Chọn quân đúng lượt, hiện nước hợp lệ, cho chọn đích hoặc hủy. Từ chối nước sai. |
| GAME-03 | MUST M3 | Kiểm di chuyển, ăn quân, chiếu, chiếu hết, pat, nhập thành, bắt tốt qua đường, phong cấp Q/R/B/N và an toàn của Vua. Không ăn Vua. |
| GAME-04 | MUST M3 | Hiện lý do hòa theo bộ máy luật và ADR-006, gồm thiếu vật chất, lặp thế và số nước. |
| GAME-05 | MUST M3 | Hai người cùng máy, hiển thị lượt, lịch sử SAN và kết quả. Xác nhận trước khi chơi lại giữa ván. |
| GAME-06 | MUST M3 | Ghi nước hợp lệ đúng một lần. Khóa nhập nước khác trong đoạn diễn. Bỏ qua luôn trả về đúng trạng thái luật. |
| GAME-07 | MUST M3 | Nhập thành cập nhật Vua và Xe. Bắt tốt qua đường xóa quân đúng ô. Chọn phong cấp trước khi ghi và thay đúng mẫu. |
| GAME-08 | SHOULD M4 | Đấu máy nhiều độ khó với Stockfish WASM/UCI trong Web Worker. Xử lý phản hồi cũ và lỗi Worker. |
| GAME-09 | SHOULD M4 | Lưu cục bộ FEN đầu, lịch sử, phiên bản và cài đặt. Khôi phục lặp thế từ lịch sử, không lưu tư thế vật lý. |
| GAME-10 | MAY M5 | Chơi mạng do máy chủ xác thực nước, hỗ trợ nối lại và đồng bộ đồng hồ. Thiết kế riêng. |
| GAME-11 | MAY M5 | Lệnh giọng nói, phát lại toàn ván, hoàn tác theo chế độ, đồng hồ thi đấu. |

## Thao tác và giao diện

| Mã | Mức và mốc | Nội dung |
|---|---|---|
| UX-01 | MUST M1 | Lab có phát, đặt lại, trạng thái clip, xoay camera, góc cao, cận cảnh và thông báo lỗi tải. |
| UX-02 | MUST M2 | Phát, tạm dừng, tiếp tục, bỏ qua, đặt lại, đổi 0,5×, 1×, 2× và phát lại không tải lại trang. |
| UX-03 | MUST M3 | Góc chơi, góc từ trên, bật tắt điện ảnh, tốc độ, tắt âm, giảm chuyển động và đặt lại camera. |
| UX-04 | MUST M3 | Hiện ô chọn, đích hợp lệ, nước cuối, chiếu, lượt, lựa chọn phong cấp và kết quả bằng cả ký hiệu ngoài màu. |
| UX-05 | MUST M3 | Trong đoạn diễn vẫn cho bỏ qua, tạm dừng ngoại tuyến và chỉnh camera. Chặn nhập nước khác. |
| UX-06 | SHOULD M4 | Điều hướng bàn phím, nhãn hỗ trợ tiếp cận, phóng to và điều khiển bàn cờ 2D dự phòng. |

## Cảnh Hậu ăn Mã

| Mã | Mức và mốc | Nội dung |
|---|---|---|
| DEMO-01 | MUST M1 | Hậu thử có thân điều khiển được, ngai riêng, hai tay nắm đúng và chân trụ khi cần. Dựng được clip liên tục. |
| DEMO-02 | MUST M1 | Mã thử có mẫu nguyên và ít nhất một bộ mảnh. Kích hoạt va chạm đúng một lần. |
| DEMO-03 | MUST M1 | GLB có hoạt ảnh xương và đạo cụ hoặc kênh rời đồng bộ. Trình duyệt phát độc lập với Blender. |
| DEMO-04 | MUST M2 | Duyệt hình thể, vật liệu, tư thế ngồi và khung tiếp xúc của cảnh Hậu–Mã. Động tác có sức nặng, không xuyên nghiêm trọng. |
| DEMO-05 | MUST M2 | Hậu tiếp cận, đứng, nắm, nâng, vung, chạm và làm vỡ Mã, đặt ngai, ngồi ổn định đúng ô. Xem [điểm kết thúc riêng của đoạn lab](GAME.md). |
| DEMO-06 | MUST M2 | Camera, âm thanh, bụi và mảnh đồng bộ va chạm. Cho xoay góc kiểm chứng 3D thật. |
| DEMO-07 | MUST M2 | Đặt lại, bỏ qua và tạm dừng giữ đúng tư thế, âm thanh và mảnh. Phát nhiều lần không tích lũy sự kiện hoặc vật thể. |
| DEMO-08 | MUST M2 | Bàn giao video xem trước, bảng ảnh tiếp xúc, manifest, biên bản kiểm tra và bản thử trình duyệt. Chủ dự án duyệt trước khi mở rộng. |

## Tài sản

| Mã | Mức và mốc | Nội dung |
|---|---|---|
| ASSET-01 | MUST M1 | Quản lý phiên bản BLEND, script và GLB thử. Giữ nguyên đầu vào. |
| ASSET-02 | MUST M2 | Hậu có thân và ngai độc lập. Phục dựng vùng khuất cần thiết, đủ tay chân để gắn rig. |
| ASSET-03 | MUST M2 | Vương miện, vũ khí, khiên và đạo cụ cứng hoặc có trọng số kiểm soát. Khớp không biến dạng cao su. |
| ASSET-04 | MUST M2 | Clip đã bake có tên, thời lượng, thông tin tư thế, manifest marker và kiểm tra phát glTF. |
| ASSET-05 | MUST M2 | Mã có mẫu nguyên, mẫu tách mảnh trước, vật liệu mặt gãy và biến đổi từng mảnh. |
| ASSET-06 | MUST M3 | Sáu loại, hai bộ vật liệu, từng quân phát độc lập với xương riêng khi có. Chia sẻ ảnh, lưới, clip khi an toàn. |
| ASSET-07 | MUST M2 | Xác thực GLB, đủ ảnh, xương, clip, biến đổi hữu hạn, đúng gốc, tỷ lệ và nguồn gốc. |
| ASSET-08 | SHOULD M4 | Bổ sung LOD và nén ảnh, hình học khi có số đo và trình tải hỗ trợ. |

## Chuyển động

| Mã | Mức và mốc | Nội dung |
|---|---|---|
| ANIM-01 | MUST M1 | Thử phát, lặp, dừng, tua. Đồng bộ xương với đạo cụ và thu hồi tài nguyên. |
| ANIM-02 | MUST M2 | Bake liền mạch các pha nghỉ, xoay, tiến, đứng, nắm, nâng, lấy đà, đánh, hồi phục và ổn định. |
| ANIM-03 | MUST M3 | Mỗi loại có dáng nghỉ, cách đi, ăn và bị ăn đặc trưng cho hai phe. Vua không bị ăn theo GAME-03. |
| ANIM-04 | MUST M3 | Theo [ADR-044](decisions/044-board-motion.md) và [ADR-046](decisions/046-near-and-check.md), trượt trên ô 70 mm, dừng tại tâm. Khi đi chéo, mọi quân sát góc nhường rồi về. Hướng theo phe, quay về Vua đối phương khi đang chiếu hoặc ở hàng cuối. Chỉ xoay chiếu tại đích, Vua bị chiếu nhìn lại quân chiếu. Hậu tấn công Mã sát ô tại chỗ. Trong [M3.2 r6](decisions/047-duel-presentation.md), Mã đón theo góc đã đo gần hướng nghỉ nhất, quân nhường giữ hướng nếu đủ chỗ. |
| ANIM-05 | MUST M3 | Mã trượt theo chữ L, thử cả hai lối. Chỉ nhảy khi cả hai bị chặn, vượt đủ cao và hạ đúng ô luật cho phép. |
| ANIM-06 | MUST M2 | Đo được điểm nắm, chân trụ và tiếp xúc. Không xuyên nghiêm trọng hay nhảy tư thế. |
| ANIM-07 | MUST M2 | Marker theo thời gian phát, đúng một lần khi rớt khung hoặc đổi tốc độ. Không dùng hẹn giờ thực để kích Impact. |
| ANIM-08 | MUST M3 | Trộn trạng thái tương thích, giữ tiếp xúc và tư thế cuối đúng ô. |
| ANIM-09 | SHOULD M3 | Biến thể nghỉ, phản ứng theo khoảng cách, giới hạn góc và tần suất nhìn. Không lấn át ván cờ. |
| ANIM-10 | SHOULD M4 | Thêm lớp chuyển động phụ, LOD hoạt ảnh, đòn rút gọn và phát lại điện ảnh. |
| ANIM-11 | MUST M3 | Quân chắn đường đi hoặc động tác được mờ hoặc ẩn tạm rồi phục hồi theo ADR-038. Thiếu clip hoặc vẫn thiếu chỗ diễn thì dùng phương án nhanh, ghi lý do và đồng bộ lại. Chưa đạt mỹ thuật bằng phương án này. |

## Vật lý

| Mã | Mức và mốc | Nội dung |
|---|---|---|
| PHYS-01 | MUST M2 | Mẫu tách mảnh trước, dùng vật rắn khi chạy. Đòn đặc trưng phải thể hiện vỡ thật trong cảnh. |
| PHYS-02 | MUST M2 | Mảnh khớp tư thế và biến đổi thế giới tại Impact, không bật về dáng nghỉ. |
| PHYS-03 | MUST M3 | Mảnh không dịch chuyển hay loại bỏ quân còn chơi. Vật lý không thay trạng thái luật. |
| PHYS-04 | MUST M2 | Xung theo hướng đòn, khối lượng và khoảng cách. Chỉnh trọng lực, ma sát và độ nảy theo tỷ lệ bàn. |
| PHYS-05 | MUST M2 | Giới hạn số mảnh, thu hồi khi ngủ hoặc hết hạn và dọn hết khi hủy. Không che lâu ô cờ. |
| PHYS-06 | SHOULD M4 | Hạt trên GPU, giới hạn âm va, tái dùng mảnh và chế độ giảm chuyển động. |

## Hiệu ứng và âm thanh

| Mã | Mức và mốc | Nội dung |
|---|---|---|
| FX-01 | MUST M2 | Bụi nhỏ, mảnh vụn và nhấn va chạm đồng bộ marker. Không che động tác bằng vụ nổ nhiều màu. |
| FX-02 | MUST M2 | Theo [ADR-042](decisions/042-m2.md), chỉ dùng `Queen_Move.wav` cho đoạn trượt, hãm và dừng, `Queen_Impact.wav` cho va, vỡ và lắng. Đỉnh va trùng Impact. Trong ván, bỏ tiếng trượt đầu khi đánh sát ô theo [ADR-046](decisions/046-near-and-check.md) và bảo vệ đoạn va khi đổi tốc độ theo [ADR-047](decisions/047-duel-presentation.md). |
| FX-02 · M3 | MUST M3 | Theo [ADR-049](decisions/049-pawn-combat-sound.md), dùng `Queen_Move.wav` cho các quân khi di chuyển, có khởi động, hãm và dừng. Với PAWN_ATK_01 cần nghe rõ bật, chạm, vỡ và tiếp đất. Giữ bản phối Hậu ăn Mã. |
| FX-03 | MUST M3 | Tắt và chỉnh âm lượng. Mở âm qua thao tác người dùng. Vẫn chạy khi thiếu âm thanh. |
| FX-04 | SHOULD M4 | Âm thanh định vị, biến thể cao độ, âm nền theo phòng, giới hạn tần suất tiếng va. |

## Camera

| Mã | Mức và mốc | Nội dung |
|---|---|---|
| CAM-01 | MUST M1 | Xoay, giới hạn thu phóng, đặt lại và góc chiến thuật từ trên. Từ [M3.1 r5](decisions/043-game.md), mặc định chính diện. Chuyển qua hai góc cận rồi từ trên, giữ góc từng phe và tự đổi hướng theo lượt. |
| CAM-02 | MUST M2 | Góc chiến đấu ôm hai quân, chuyển mượt, thấy điểm va và diễn biến sau đó. |
| CAM-03 | MUST M3 | Lấy khung động theo trung điểm và biên hai quân trong thế giới, dùng được nhiều ô và hướng. |
| CAM-04 | MUST M3 | Tránh bị che hoặc cắt gần. Với [Hậu ăn Mã trong ván](decisions/047-duel-presentation.md), xét cả cạnh ngai và điểm chạm trên ngựa qua nhiều thời điểm. Trở về góc cao hoặc góc chơi khi cần. |
| CAM-05 | MUST M3 | Bật tắt điện ảnh, giảm chuyển động, bỏ qua và trả camera đúng trạng thái. |

## Chất lượng hệ thống

| Mã | Mức và mốc | Nội dung |
|---|---|---|
| NFR-01 | MUST M2 | Dựng hình 3D thời gian thực. Video chỉ để xem trước. |
| NFR-02 | MUST M3 | Luật độc lập đồ họa và vật lý, kiểm thử được không cần cửa sổ. |
| NFR-03 | SHOULD M3 | Mục tiêu 60 FPS trên máy tính theo cấu hình đã ghi, dự phòng 30 FPS. Chỉ kết luận khi có số đo. |
| NFR-04 | MUST M3 | Không lệch trạng thái sau bỏ qua, lỗi tải, chơi lại, chuyển tab hay ăn nhiều quân. |
| NFR-05 | MUST M2 | Tái dựng được bằng script và manifest, giữ nguồn. Không đưa thông tin xác thực vào kho. |
| NFR-06 | MUST M3 | Chơi ngoại tuyến sau khi tải tài sản không cần gọi dịch vụ AI. |
| NFR-07 | MUST M3 | Báo lỗi tài sản và bộ máy luật trên giao diện, xử lý dự phòng có kiểm soát. Log không chứa bí mật. |
| NFR-08 | MUST M2 | Đối chiếu mã băm tài nguyên với hồ sơ nguồn trước khi phát hành. |
| NFR-09 | SHOULD M4 | Hỗ trợ tiếp cận, bàn phím, giao diện co giãn, chỉnh âm thanh, chuyển động và mức chất lượng. |

## Quy trình

| Mã | Mức và mốc | Nội dung |
|---|---|---|
| PIPE-01 | MUST M0 | Kiểm phiên bản, quyền và khả năng MCP, Blender Python, Node, Git. Ghi bằng chứng thực. |
| PIPE-02 | MUST M0 | Tại M0 chỉ thực hiện smoke miễn phí. Khi sản xuất trong phạm vi công việc đã giao, áp dụng quyền dùng công cụ, credit và thử lại theo [ADR-004](decisions/README.md). |
| PIPE-03 | MUST M1 | Bảo toàn bản gốc và tái dựng được từ nguồn, script trong giới hạn công cụ. |
| PIPE-04 | MUST M1 | Xem bản dựng thật và xác thực GLB trước khi xác nhận sẵn sàng. |
| PIPE-05 | MUST M2 | Chuyển động AI còn là bản nháp đến khi kiểm chuyển rig nếu có, tiếp xúc và hình ảnh. |
| PIPE-06 | MUST M0 | Quyền tối thiểu, máy chủ Blender cục bộ, kiểm add-on. Không chạy mã từ xa tùy tiện hay lộ bí mật. |
| PIPE-07 | MUST all | Ghi đúng phần đã chạy, đạt, lỗi và bỏ qua. Không bịa kiểm thử, tài sản hay số đo. |
| PIPE-08 | MUST all | Dừng tại cổng nghiệm thu. Chủ dự án duyệt trước khi mở rộng phạm vi. Quyền dùng credit trong phạm vi đã giao được ghi tại [ADR-004](decisions/README.md). |
| PIPE-09 | SHOULD M2 | Ghi lỗi cần sửa, so sánh các bản thử và lưu mẫu bị loại. Có thể thử lại theo nhu cầu chất lượng. |

## Ca thử tối thiểu

| Mã | Mốc | Nội dung |
|---|---|---|
| T-01 | M1 | Dựng proxy Blender với ngai riêng. Kiểm ràng buộc, xuất và nhập lại GLB, phát cả thân và đạo cụ. |
| T-02 | M1 | Đo nắm và chân trụ qua các khung. Không xuyên nghiêm trọng. Hai đầu clip tương thích. |
| T-03 | M1/M2 | Impact đúng một lần ở 0,5×, 1×, 2× và khi mô phỏng rớt khung. Reset không phát trùng. |
| T-04 | M2 | Thay quân nguyên bằng mảnh đúng vị trí tại va chạm. Mảnh ổn định rồi được thu hồi. |
| T-05 | M2 | Xoay camera xác nhận 3D thật. Điểm chạm rõ, tắt âm và tạm dừng hoạt động. |
| T-06 | M2 | Chạy 20 lượt liên tiếp. Kiểm callback cũ, số vật thể, bộ nhớ nếu đo được và tư thế cuối. |
| T-07 | M3 | FEN chuẩn, chọn hợp lệ, từ chối nước sai, thử quân bị ghim và thoát chiếu. |
| T-08 | M3 | Nhập thành hai phía cả hai màu, cấm khi đang hoặc đi qua chiếu. Đồng bộ Xe. |
| T-09 | M3 | Bắt tốt qua đường đúng ô khác đích. Kiểm thời hạn và việc xóa đúng Tốt. |
| T-10 | M3 | Bốn lựa chọn phong cấp hai màu, cả khi ăn. Hủy chọn không ghi nước. |
| T-11 | M3 | Chiếu hết, pat, thiếu vật chất, lặp thế, hòa 50 nước. Kiểm ưu tiên chiếu hết. |
| T-12 | M3 | Thử đi, bỏ qua, chơi lại ở từng pha, dừng, tiếp tục, ẩn tab và lỗi hiển thị. Lịch sử đúng một lần, cảnh khớp trạng thái. |
| T-13 | M3 | Sáu loại tấn công × năm loại có thể bị ăn. Sinh thế hợp lệ, thử gần, xa, chéo, cạnh, góc và ô chật. |
| T-14 | M3 | Thử Mã đi hai ô trước, đổi sang một ô trước khi bị chặn, nhảy khi cả hai lối đều bị chặn. Kiểm khoảng cao, đích hợp lệ và hạ đúng tâm. |
| T-15 | M3 | Lỗi tải, thiếu clip. Đường dự phòng xác định, không sai luật hay kẹt điều khiển. |
| T-16 | M3 | Đo cả bàn, ăn quân liên tiếp, tải và đặt lại nhiều lần ở mức cao và thấp, ghi môi trường và số đo. |
| T-17 | M4 | Worker Stockfish trả muộn, sai luật hoặc lỗi. Loại phản hồi cũ, xác thực nước, giao diện vẫn đáp ứng. |
| T-18 | M4 | Lưu và tải với lịch sử lặp thế, sai phiên bản hoặc tệp hỏng. Khôi phục trạng thái đã ghi cuối cùng. |
| T-19 | M2/M4 | Kiểm tra tệp nguồn và đối chiếu mã băm của bản xuất. |

## Rủi ro sản xuất

High là cao, Med là trung bình. Giữ số thứ tự bản gốc, không có dòng RISK-10.

| Mã | Khả năng / tác động | Nội dung |
|---|---|---|
| RISK-01 | High/High | Hậu dính ngai. Kiểm thân độc lập và ngai riêng trên Front trước khi làm diễn xuất. |
| RISK-02 | High/High | Áo che chi hoặc rig lỗi. Tách lớp, kiểm rig và các tư thế cực trị. |
| RISK-03 | High/High | Thiếu tiếp xúc hoặc trọng lượng. Thử thô, dùng IK, điều khiển đạo cụ và chỉnh tư thế. |
| RISK-04 | High/High | Mã nhiều cơ thể. Tách chuyển động người và ngựa, dùng chung gốc, kiểm trước đòn phức tạp. |
| RISK-05 | Med/High | Mất ràng buộc khi xuất. Bake kết quả đã tính và so khung chạm trong trình duyệt. |
| RISK-06 | High/High | Kiểm vùng quét và đường đi, ẩn tạm quân vướng cùng bóng, phục hồi đúng trạng thái. Không đổi thế cờ. |
| RISK-07 | Med/High | Mảnh không khớp tư thế. Thử ghép lại và lấy mẫu đúng thời điểm va chạm. |
| RISK-08 | Med/High | Tụt khung, lệch mô phỏng. Dùng bước cố định, đồng hồ chung, chống lặp marker và đồng bộ lại. |
| RISK-09 | High/Med | Tốn credit hoặc hết hạn. So lỗi từng lượt, ghi chi phí và lưu bản gốc theo ADR-004. |
| RISK-11 | Med/High | Thay đổi phụ thuộc hoặc MCP. Dùng localhost, kiểm quyền, phiên bản và đường CLI dự phòng. |
| RISK-12 | High/High | Mở rộng quá sớm. Chốt mốc, ghi ADR và hoãn tính năng tùy chọn. |
