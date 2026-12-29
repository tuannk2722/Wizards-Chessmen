# Wizard’s Chessmen · Đặc tả sản phẩm và phạm vi công việc

## Trạng thái điều hành

Cập nhật ngày 29/12/2026 khi chốt F ở f-r4. Đây là nơi duy nhất ghi phạm vi đang mở. Các tài liệu khác mô tả quy trình, yêu cầu hoặc kết quả tại thời điểm ghi.

| Trạng thái | Nội dung và bằng chứng |
|---|---|
| Đã đóng | Nền [ADR-011](decisions/011-foundation.md), [Hậu 3F](validation/queen-sync.md), [Vua 4F](validation/king-closure.md) ở `stage-4-stable`, [5A–5E](validation/motion-comparison.md) ở `stage-5-stable` và [Bước 0 sau 5E](validation/step0.md). Bước 0 này khác bước bảo toàn nguồn ban đầu. |
| Đã duyệt phương hướng | Sản xuất chuyển động kết hợp, agent tự tìm và sửa lỗi, so phương pháp trước khi nhân rộng. [6A–6E](STAGE-6.md) là kế hoạch đã duyệt. |
| Đã duyệt và đóng tài liệu | Ngày 23/12/2026, chủ dự án duyệt toàn bộ hệ thống tài liệu mới. Xem [biên bản](validation/system-docs.md). |
| Đã đóng 6A ngày 23/12/2026 | Chủ dự án duyệt Hậu đứng và đi một ô **A01 ở 30 Hz**, chống má phải **B02**. Xem [biên bản](validation/stage-6a.md) và [ADR-033](decisions/033-queen-motion-selection.md). |
| Đã đóng 6B ngày 23/12/2026 | Chủ dự án duyệt [cảnh làm việc Hậu Front](validation/stage-6b.md) lượt r3 cho A01 và B02 ở Master và 20k. Sau khi chỉnh IK tay cần đồng bộ vải trước khi về FK. |
| Đã đóng 6C ngày 26/12/2026 | Chủ dự án duyệt [thư viện humanoid r2](validation/stage-6c.md) gồm 16 clip Hậu Front và bài đi 60 mm trên Vua ở Master và 20k. Giữ điều kiện nối và giới hạn trong biên bản. |
| Đã đóng 6D ngày 26/12/2026 | Chủ dự án duyệt [ghép runtime r2](validation/stage-6d.md) trên Hậu và Vua 20k bằng lệnh thử. Giữ phạm vi và giới hạn trong biên bản. |
| Đã đóng 6E ngày 26/12/2026 | Chủ dự án duyệt [sáu dáng Constant r8](validation/stage-6e.md#r8). Sau r10, chủ dự án yêu cầu [giữ hai cạnh dọc](decisions/037-queen-locked-grip.md) và cúi sau khi xoay. Chủ dự án đã duyệt [bản thô r12](validation/stage-6e.md#r12) từ F0 đến F114, Hậu Front với khối thử 55 mm. Chủ dự án duyệt [combat2](validation/stage-6e.md) theo [ADR-038](decisions/038-combat-camera.md). Giữ r8, r12 và combat2. Hoãn chỉnh âm va chạm. |
| Đã đóng hình thể Mã ngày 26/12/2026 | Chủ dự án duyệt [Mã tĩnh r6b cho M2](validation/knight-form.md). Lượt r6b chỉnh chụp gối và bắp chân trong `knight_rider.figure`, tạo vòm ôm giày cho `frameL/R`. Giữ giày, giáp eo, yên, dây đạp, ngựa, tay áo, giáo và khiên. Kiểm dáng trên ô 60 mm, kỵ sĩ, ngựa, yên, bàn đạp, dây, giáo và khiên trong Blender và Chrome. Phần Mã tĩnh của VIS-01, VIS-06, DEMO-04, ASSET-03, ASSET-07 và T-19. Chưa mở mốc tiếp theo. |
| Đã đóng ngày 27/12/2026 | Chủ dự án duyệt [rig ngựa và kỵ sĩ cho M2](validation/knight-rig.md), kiểm tư thế và điểm tựa. Phạm vi ASSET-03, ASSET-07, ANIM-06, RISK-04 và T-19. Chưa mở mốc tiếp theo. |
| Đã đóng chuyển động Mã ngày 27/12/2026 | Chủ dự án duyệt [r12](validation/knight-motion.md#r12) thay r11. Giữ K01–K05 và Mane_Toss, đồng nhất tư thế khom sớm, thu và nhả tay kỵ sĩ ở K02–K05. Giữ phiên bản này cùng hình thể và rig đã duyệt trước đó. Phần Mã của ASSET-03, ASSET-07, ANIM-02, ANIM-05, ANIM-06, RISK-04 và T-19. Giữ các [giới hạn khi tự kiểm](validation/knight-motion.md#limits). Chưa mở mốc tiếp theo. |
| Đã đóng Mã runtime ngày 27/12/2026 | [Mã runtime và PBR](validation/knight-runtime.md) cho M2 theo [ADR-039](decisions/039-knight-runtime.md). Đo ngân sách toàn cụm, UV, normal map, ngà và đá đỏ mòn nhẹ, giữ hình thể r6b, rig và sáu clip r12. VIS-03, VIS-06, ASSET-04, ASSET-07, ADR-008. Chủ dự án duyệt [48.000 tam giác](../assets/characters/knight/runtime.json) và cả hai vật liệu, áp dụng mặc định cho Mã M2. Chưa mở mốc tiếp theo. |
| Đã đóng Hậu runtime ngày 27/12/2026 | Chủ dự án duyệt [Hậu r2](validation/queen-m2.md) cho VIS-03. Theo [ADR-040](decisions/040-queen-m2.md), dùng Hậu M2 cho thư viện 6C, ghép 6D, đòn 6E và phép đo với Mã. Giữ Front, 3F, 16 clip và đạo cụ. |
| Đã đóng Vua runtime ngày 27/12/2026 | Chủ dự án chốt [Vua M2](validation/king-m2.md) với tay khép và hơi gập khi đứng. Áp dụng [ADR-041](decisions/041-king-m2.md) cho VIS-03, 6C và 6D. Giữ khóa 4D để đối chiếu. |
| Đã đóng M2 ngày 27/12/2026 | Chủ dự án duyệt [b8e5 r3](validation/m2.md) làm cảnh chuẩn. M2.1 đo trên Mã nghỉ, M2.2 vỡ 16 mảnh với Rapier, M2.3 hồi phục, điều khiển, hai WAV và kiểm T-03–06, T-19. [ADR-042](decisions/042-m2.md) ghi thay đổi đường đi và FX-02. Giữ r12, combat2 và khóa nhân vật. [Khóa cảnh](../assets/animations/m2.json) dùng cho bản nội bộ. |
| Đã chốt M3.1 ngày 27/12/2026 | Chủ dự án tạm duyệt [r5](validation/m31.md#r5) làm [bản chuẩn nội bộ](../assets/m31.json). Hai người cùng máy, 32 quân Ivory và Crimson ở tư thế nghỉ, bàn đá phẳng 480 × 480 mm, ô 60 mm, GAME-01–07, UX-04, CAM-01 theo [ADR-043](decisions/043-game.md). Giữ luật độc lập, lịch sử, bảng cố định và bốn góc theo lượt. Giữ [giới hạn đã ghi](validation/m31.md). Chưa nghiệm thu toàn M3. |
| Đã chốt M3.1 r6b ngày 27/12/2026 | Chủ dự án duyệt [r6b](validation/m31-70.md) làm [bản chuẩn M3.1](../assets/m31-70.json) theo [ADR-044](decisions/044-board-motion.md). Bàn 560 × 560 mm, ô 70 mm, hướng theo phe và Vua đối phương, trượt, nhường đường chéo, Mã thử hai đường chữ L rồi nhảy K03 khi cả hai bị chặn. VIS-02, VIS-04, CAM-01, ANIM-04–05 và phần đã kiểm của T-07–15. Giữ r5 để đối chiếu và các cảnh riêng. |
| Đã đóng M3.2 ngày 28/12/2026 | Chủ dự án duyệt toàn bộ [r6](validation/m32-r6.md) làm [bản chuẩn M3.2](../assets/m32.json). [ADR-045](decisions/045-game-combat.md) ghép Hậu ăn Mã vào ván 70 mm cho cả hai phe. [ADR-046](decisions/046-near-and-check.md) quy định đánh sát ô tại chỗ, bỏ tiếng tiếp cận, xoay chiếu tại đích và Vua nhìn lại. [ADR-047](decisions/047-duel-presentation.md) chốt tiếng va, hướng đón, chuẩn bị vỡ và góc máy sau [điều tra r5](validation/m32-r5-audit.md). Giữ cảnh riêng và các khóa trước. |
| Phạm vi M3.2 | GAME-03, 06, UX-03–05, ANIM-04, 07–08, 11, PHYS-01–05, FX-01–03, CAM-02–05, NFR-04, 06–07 trong [phần đã kiểm](validation/m32-r6.md#chot). Chưa nghiệm thu toàn M3. |
| Đã đóng M3.3A ngày 28/12/2026 | Chủ dự án duyệt [Tốt r2 sau chỉnh cú giáng](validation/m33a.md#chot). [ADR-048](decisions/048-pawn.md) và [khóa r2](../assets/m33a.json) áp dụng cho Ivory, Crimson, 16 Tốt trên bàn tĩnh, PAWN_ATK_01 theo chiều cao và mẫu vỡ 12 mảnh. Giữ các giới hạn vật lý và hiệu năng đã ghi. Ván chơi vẫn là M3.2 r6. |
| Phạm vi M3.3A | Phần Tốt đã thử của VIS-02–04, 06–07, ASSET-06–07, ANIM-03–04, 08, PHYS-01–02, 04–05, FX-01, NFR-03, 05–06. Chưa nghiệm thu toàn M3. |
| Đã đóng ngày 28/12/2026 | Chủ dự án duyệt toàn bộ [r2](../assets/m33b.json) làm bản chuẩn nội bộ hiện hành của [M3.3B](validation/m33b.md) theo `Downloads/plan.md` và yêu cầu âm thanh bổ sung. Tốt ăn Tốt từ 1.e4 d5 2.exd5, bắt qua đường, hai phe, tiếp xúc, vỡ, quân kề, máy quay và phục hồi. Dùng nguồn trượt của Hậu cho cả sáu loại quân, tạo âm riêng theo PAWN_ATK_01. GAME-03, 06–07, ANIM-03–05, 07–08, 11, PHYS-01–05, FX-01–03, CAM-02–05, UX-03–05 và T-09. Giữ giới hạn của [ADR-049](decisions/049-pawn-combat-sound.md) và biên bản. Chưa nghiệm thu toàn M3. |
| Đã đóng ngày 28/12/2026 | [M3.3C–D r1](validation/m33cd.md) theo [ADR-050](decisions/050-combat-pairs.md) và `Downloads/plan.md`. Hậu ăn Tốt và chiều ngược lại cùng ngai. Dùng chung đòn, mục tiêu, tiếp xúc, điều phối, kiểm thế cờ và tải toàn bàn. GAME-03, 06–07, ANIM-03–05, 07–08, 11, PHYS-01–05, FX-01–03, CAM-02–05, UX-03–05, T-03–06, 10, 12–13, 15–16 trong phạm vi này. Chủ dự án duyệt toàn bộ [r1](../assets/m33cd.json) làm chuẩn nội bộ. Giữ các giới hạn đã ghi và khóa cũ. Chưa nghiệm thu toàn M3. |
| Đã chốt A–B ngày 28/12/2026 | Chủ dự án duyệt [phòng 3D và Mã b7](validation/scale-review.md) làm mốc so tỷ lệ trên ô 70 mm theo [ADR-051](decisions/051-scale-knight.md). Dùng [khóa b7](../assets/characters/knight/scale.json) ở 100% cho các quân tiếp theo. VIS-02–04, ANIM-04–05, CAM-01 trong phạm vi đối chiếu. Ván chuẩn vẫn là M3.3C–D r1. |
| Đã chốt C · Tượng ngày 28/12/2026 | Chủ dự án duyệt [hình thể và tư thế nghỉ Tượng c4](validation/scale-bishop.md) cho VIS-02, 04, 06 và phần hình học của ASSET-03, 06–07. [ADR-052](decisions/052-scale-bishop.md) áp dụng [khóa c4](../assets/characters/bishop/scale.json) cùng Mã b7 ở 100% cho lượt so tiếp theo. Giữ ván M3.3C–D r1. |
| Đã chốt D · Xe ngày 29/12/2026 | Chủ dự án duyệt [hình thể và tư thế nghỉ phòng thủ Xe d4](validation/scale-rook.md) theo §6.3 và §12 của `Downloads/plan.md`. VIS-02, 04, 06 và phần tĩnh của ASSET-03, 06–07. Theo [ADR-053](decisions/053-scale-rook.md), phòng tỷ lệ kế thừa [Xe d4](../assets/characters/rook/scale.json), Tượng c4 và Mã b7 ở 100% cho cả hai phe. Giữ nguyên ván M3.3C–D r1. |
| Đã chốt E ngày 29/12/2026 | Chủ dự án duyệt [bộ tỷ lệ duy nhất](../assets/scale.json) theo ảnh cá nhân hóa trong phòng E. Tốt 100%, Mã b7 102%, Tượng c4 100%, Xe d4 100%, Hậu 94%, Vua 95%. [ADR-054](decisions/054-scale.md) áp dụng chung cho hai phe và mọi tư thế. [Biên bản E](validation/scale-balance.md) kiểm cả đứng và ngồi, 16 Tốt và bốn góc chơi. VIS-02–04, VIS-06 và CAM-01 trong phòng tỷ lệ. Giữ ván M3.3C–D r1. |
| Đã chốt Vua r11 ngày 29/12/2026 | Chủ dự án duyệt [dáng nghỉ cầm kiếm](validation/king-lap.md) gồm thế cầm r9 và hai vạt choàng r11. [ADR-055](decisions/055-king-lap.md) áp dụng từ F cho hai phe ở tỷ lệ E. Phần tĩnh của ANIM-03, ASSET-03, ASSET-07, VIS-02 và VIS-06. |
| Đã chốt F ngày 29/12/2026 | Chủ dự án duyệt toàn bộ [f-r4](validation/scale-runtime.md) theo §12–13 của kế hoạch tỷ lệ. [Khóa F](../assets/scale-f-runtime.json) áp dụng cho ván hai phe với tỷ lệ E, Vua r11, Tượng c4, Xe d4 và bốn cặp chiến đấu. Áp dụng [ADR-056](decisions/056-scale-runtime.md). Giữ [f-r2](validation/scale-f.md) và M3.3C–D r1 để đối chiếu. Mục tiêu NFR-03 ở 60 FPS còn mở về kỹ thuật. |
| Chưa mở | M3.4–M3.5, đổi hình thể hoặc khóa Hậu và Vua, mua gói, thuê người, chuyển game-ready và phát hành. |

Khi nhận chỉ định mới, ghi ngày, yêu cầu, phần được mở và giới hạn vào bảng trên. Nếu chỉ mở một bài, giữ nguyên phần khác. Khi đóng, liên kết biên bản, phiên bản, ngoại lệ, phạm vi đã duyệt và phần còn chờ. Không suy ra mốc sau tự mở. Xử lý mâu thuẫn theo [AGENTS](../AGENTS.md).

## Đích sản phẩm

Game cờ vua 3D thời gian thực trên web máy tính, ưu tiên Windows, Chrome, chuột và bàn phím. Giao diện tiếng Việt. MVP ngoại tuyến cho hai người chơi chung thiết bị, không yêu cầu tài khoản, dịch vụ tạo sinh trong ván hoặc máy chủ trò chơi. Cấu hình tối thiểu và độ phân giải hỗ trợ chờ đo.

1. **Đọc được thế cờ.** Người chơi nhận ra quân, phe, ô, lượt, nước hợp lệ và kết quả ngay cả khi tắt cảnh điện ảnh. Luật quyết định duy nhất nước đi và kết quả.
2. **Tượng cổ có sự sống.** Giữ đường bao, dấu chạm và sắc ngà hoặc đá cũ theo tinh thần Lewis Chessmen. Chuyển động có chủ ý, trọng lượng, điểm tựa và nhịp. Tránh biến dạng cao su và chi tiết làm mất nhận diện từ xa.
3. **Tương tác trong không gian thật.** Rig, đạo cụ, camera, va chạm và hiệu ứng cùng tồn tại trong cảnh 3D. Video dùng cho tham chiếu và xem trước. Khi ăn quân, động tác và phản ứng phải đọc được tại điểm chạm.
4. **AI chịu trách nhiệm sản xuất và tự kiểm.** Chủ dự án quyết định ý đồ, lựa chọn nghệ thuật và nghiệm thu. Ghi được nguồn, cách dựng, thời gian, lỗi, chi phí và giới hạn.

## Hai hệ mốc

M0–M5 là các kết quả sản phẩm. 0–6 là các đợt làm kỹ thuật trong xưởng nhân vật. M3B là tên bộ dữ liệu. Hoàn tất 3F, 4F, 5E hoặc 6E không chứng minh đã có MVP. [Sổ quyết định](decisions/README.md) ghi phần kế thừa từ kho trước.

| Mốc sản phẩm | Đầu ra và điều kiện kết thúc |
|---|---|
| M0 · Nền | Môi trường, rủi ro, nguồn và công cụ đã được kiểm ở lab cũ. Kiểm tra lại phiên bản thực ở mỗi máy. |
| M1 · Khả thi | Proxy 0.2.1 đã duyệt ở kho trước. Hậu, ngai, Mã và trình duyệt chứng minh hai tay nắm, tiếp xúc, marker. Giữ làm đối chiếu T-01–03. |
| M2 · Một cảnh hoàn chỉnh | Hậu ăn Mã, mô hình ứng viên, vỡ, camera, âm thanh, điều khiển và phục hồi. Đã nghiệm thu [r3](validation/m2.md) theo phạm vi MUST M2, T-03–06 và T-19 với điều chỉnh của chủ dự án. |
| M3 · Chơi đủ ván | 6 loại, 2 phe, 32 quân, luật và giao diện hoàn chỉnh, nước đặc biệt, ăn quân, kết thúc, chơi lại. Đạt MUST M3 và T-07–16 trên bản tích hợp. |
| M4 · Ứng viên phát hành | Theo phạm vi chốt riêng, hoàn thiện bối cảnh, đối thủ máy, lưu cục bộ, khả năng tiếp cận, mức chất lượng. Kiểm T-17–19 khi áp dụng, hiệu năng, giấy phép và gói phát hành. Chủ dự án quyết định phát hành riêng. |
| M5 · Mở rộng | Mỗi chế độ trực tuyến, giọng nói, phát lại ván, đồng hồ, di động cần bản mô tả và quyết định riêng. |

## Trình tự từ nguồn đến sản phẩm

- **Nền đã có.** Bảo toàn → kiểm toán sáu quân → chuẩn hóa model và đạo cụ → kiểm chứng Master Hậu → tái sử dụng trên Vua → đối chiếu Rig 05 → thử clip rời. [ASSETS](ASSETS.md) giữ các hợp đồng, đường dẫn và giới hạn theo mốc.
- **Chuyển động.** So phương pháp trên Hậu → hoàn thiện cảnh làm việc → thư viện cơ sở → ghép khi chạy → một đòn hoàn chỉnh theo [giai đoạn 6](STAGE-6.md). Dùng [ANIMATION](ANIMATION.md) cho từng clip. Khi chưa có Mã sản xuất, đối tượng thử chỉ chứng minh cơ chế.
- **M2 đã hoàn thành.** Dùng [b8e5](GAME.md) làm đối chứng DEMO-04–08. Giữ riêng đòn thử 6E và dữ liệu đo cặp thật.
- **Mở rộng M3.** Hoàn thiện các quân còn thiếu theo từng họ, xác nhận chuyển động từng quân, hai phe và các tương tác. Tích hợp luật, giao diện, trình diễn, phục hồi và tối ưu toàn bàn. Thứ tự quân ngoài phụ thuộc trên chờ quyết định.
- **Ứng viên và vận hành.** Kiểm bản dựng sạch, danh mục phiên bản, quyền phân phối, khả năng quay về bản trước, lỗi còn mở và hướng dẫn chạy. Chỉ công bố phạm vi đã thử. Tái hiện lỗi, bổ sung ca hồi quy và kiểm lại trước mỗi bản sửa.

## Sáu quân và các điểm phải giữ

[Kiểm toán nguồn](validation/audit.md) ghi 39 mesh. Kích thước khi nghỉ trên bàn khác chiều cao đứng và hộp bao chuyển động. Ô **70 mm** trong ván mới. R5, M2 và các clip cũ giữ chuẩn 60 mm. Mỗi quân có định danh, trạng thái, gốc và bộ điều khiển phát riêng. Hai phe Ivory và Crimson tương ứng trắng và đen. Giữ hình thể rõ ở góc chơi, tư thế nghỉ đúng tâm. Kiểu đánh ngoài bài đã duyệt còn cần mẫu.

| Quân | Cấu tạo và kiểm tra riêng |
|---|---|
| Hậu | Front, 8 lớp, 62 xương biến dạng, [47.522 tam giác](../assets/characters/queen/runtime.json), ngai riêng 6.900. Normal 2K, Ivory và Crimson. Kiểm tay, cằm, khăn, ống, váy, trọng tâm khi đứng, hai tay nắm tựa lưng. |
| Vua | 9 lưới, 63 xương biến dạng, [54.442 tam giác M2](../assets/characters/king/runtime.json), [20.000 ở 4D](../assets/characters/king/runtime-4d.json). Kiểm râu, tóc, choàng, tay vịn, kiếm, bao và ngai. Bản thử 1K chỉ áp dụng phạm vi ADR-031. |
| Tượng | Áo lễ, trượng, sách. Kiểm mốc từ cảnh áo choàng, hai vạt, tay ôm sách, hướng cầm trượng. |
| Xe | Chiến binh mang kiếm và khiên. Kiểm quai khiên, cổ tay, khoảng xoay hẹp và quân kề. |
| Mã | [48.000 tam giác](validation/knight-runtime.md) cho cả cụm. Ngựa dài theo chiều sâu khoảng 55 mm, kỵ sĩ, yên, bàn đạp, giáo, khiên. Cùng gốc chuyển động, kiểm tì yên, chân, tay và khoảng vượt chướng ngại. |
| Tốt | [Khối cứng 6.000 tam giác](decisions/048-pawn.md), UV và ba ảnh 1K cho hai phe. Đòn PAWN_ATK_01 chạm F44, đáp F49 ở 30 Hz. Giữ mẫu trước hàn. Kiểm lại tiếp xúc và phong cấp khi tích hợp. |

## Tra cứu và nghiệm thu

[Danh mục yêu cầu](REQUIREMENTS.md) giữ mã, mức bắt buộc và ca thử theo mốc. [GAME](GAME.md) quy định hành vi đích của game. [QA](QA.md) quy định cách chứng minh. [README](../README.md) chỉ dẫn các lệnh đã có. Thiếu bằng chứng thì ghi chưa xác minh. Quyết định mới ghi ADR, kết quả ghi trong `docs/validation`, dữ liệu thử ở ngoài Git.
