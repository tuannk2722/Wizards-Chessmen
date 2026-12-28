# C · Tượng c4 trong phòng tỷ lệ

Ngày 28/12/2026, nền `7b310ce`. Chủ dự án giao phần C trong §12, đối chiếu §6.2, §10.3 và §13 của `Downloads/plan.md` (SHA-256 `b686551d0ab79ce80916cbba0b2dd1b84a9e7c3deeeb00d46979796f9ecb03f1`) và bổ sung yêu cầu về hai tay, điểm tì và mép choàng. VIS-02, 04, 06 và phần tĩnh của ASSET-03, 06–07. Codex thực hiện và tự kiểm. **Chủ dự án đã duyệt và chốt C theo [ADR-052](../decisions/052-scale-bishop.md).** Lần sửa theo ảnh thứ hai đã đọc lại cùng các mục trên ở bản kế hoạch có SHA-256 `b3db9583e12cc9a7a3e7ed81dbffa31229d9f24d1ea8245406dc493fedf86c4b`.

[Mở phòng Chrome](../../artifacts/scale-review/c4/index.html) · [Cảnh Blender](../../artifacts/scale-review/c4/bishop.blend) · [GLB](../../artifacts/scale-review/c4/bishop.glb) · [So cùng góc](../../artifacts/scale-review/c4/chrome-bishop/views.jpg) · [Lệnh dựng và kiểm](../../README.md#scale-bishop)

## Tham chiếu và cách dựng

- [Bản quét do chủ dự án cung cấp](../../artifacts/scale-review/c4/reference/scan0.png) ở `D:\Wizard's Chess 3d\a_bishop_from_the_lewis_chessmen.glb`, SHA-256 `8e16f8788e22dbaf63897bb56d570d1aeaf1ac57786a958c2c4b09a893b4c9c2`. So bốn hướng trong Blender. Sách đứng áp thân, trượng gần dọc, tay bên sách thấp hơn. Mặt quét mòn, không xác định được chính xác từng đốt. Chỉ lấy tham chiếu tư thế nội bộ, giữ nguyên hình chạm và đạo cụ của dự án. Không đưa hình học quét vào bản giao. Chưa xác minh quyền phát hành bản quét. Không dùng credit hay dịch vụ tạo tài sản.
- Đọc lại hai tài liệu trong [hồ sơ nền](foundation.md), nhất là mục 4.3 về bảy phần và trình tự nắm. Đối chiếu [phân loại kiểu nắm của Feix và cộng sự](https://www.eng.yale.edu/grablab/pubs/Feix_THMS2016.pdf) và [nghiên cứu tư thế ngón theo vật cầm](https://pmc.ncbi.nlm.nih.gov/articles/PMC6377750/). Với sách, lòng tay tì vào cạnh dày, ngón cái đối lực qua hai bìa. Với trượng, các ngón cuốn quanh trục, ngón cái ép ngược lại. Độ cong và cao độ do người dựng chọn theo hình thực.
- Dựng từ `assets/masters/m3b/centered/bishop.blend`, kiểm SHA theo [bảng nguồn](../../assets/sources/m3b.sha256). Đối chiếu `rest-masters/bishop_body` và `bishop_cope`. Các mốc R4 trên cảnh choàng ở tư thế thả tay, khác hệ đặt của bản nghỉ. Dùng mặt cắt của bản nghỉ để xác định cổ tay, không gán thẳng tọa độ mốc. Giữ thân liền tay, áo lễ, hai tay áo, choàng, sách và trượng độc lập.
- [Trước](../../artifacts/scale-review/c4/blender-bishop/before/grips.png), tay trái đỡ đáy sách, tay phải cầm trượng. [Sau](../../artifacts/scale-review/c4/blender-bishop/after/grips.png), tay phải của nhân vật ở trái ảnh. Phản chiếu sách để đưa [gáy chạm đan](../../artifacts/scale-review/c4/reference/close1.png) vào tay, giữ thánh giá hướng ra ngoài. Mở cung bốn ngón theo bìa, ngón cái ghì phía sau. Nghiêng đỉnh sách về ngực 6°. Dùng lại dáng nắm của chính nhân vật, phản chiếu và nối vào cẳng tay trái, uốn theo tiết diện cán. Điểm đặt tay sách và tay trượng cao khoảng 48,35 và 50,95 mm. Thu khuỷu và chỉnh ống tay theo cẳng tay.
- [Mép áo trước sửa](../../artifacts/scale-review/c4/blender-bishop/before/chest.png) và [sau sửa](../../artifacts/scale-review/c4/blender-bishop/after/chest.png). Cho hai nẹp gặp nhau dưới cổ chữ V và gối nhẹ ở giữa. Làm phẳng đầu nẹp bị hất lên, thu vải theo vai, khuỷu và gấu. Giữ lớp trong, đường viền, đai, nếp dọc và đuôi cổ sau. Cho phép vải ép ở khuỷu, chỗ ráp tay, bên hông và gấu, tay ép đạo cụ.

## Các lượt sửa

Ở các bản nháp, hình cắt qua cổ tay lộ tam giác kéo dài, đầu ngón chìm trong bìa và nẹp vải vểnh. Sửa vùng nối cẳng tay và cách trải cung ngón lên mặt phẳng. Bản c1 còn vệt tối hình tam giác ở nẹp, ngón áp út cách bìa khoảng 0,024 mm trên GLB. Tăng chi tiết bìa và vải, làm đều màu theo lưới nẹp, ép ngón áp út. Tia qua bản c2 phát hiện lộ áo trong ở cao độ 57,4–57,75 mm. C3 tăng phần chồng tại đoạn này và sát đáy chữ V. Giữ nguyên [b7](../decisions/051-scale-knight.md) ở 100% và bộ đối chứng M3.3C–D r1.

Trước khi thu vạt, c4 sửa tiếp chỗ áo trong nhô lên khoảng 0,21 mm dưới viền chéo bên vai ở c3. Nâng mặt ngoài theo hai gờ tay áo ngắn và tách hai mặt nẹp theo chiều sâu. Quét lại GLB từ trước ở các cao độ 55–61,5 mm cách nhau 0,5 mm, trong khoảng ngang ±11 mm. Tại các mẫu có cả hai mặt ở ngực, không còn thấy thân nhô qua choàng. Thấp hơn, bàn tay trượng nằm trước vải.

### Chỉnh trực tiếp c4 theo ảnh khoanh đỏ ngày 28/12

Chủ dự án giữ tư thế và kiểu choàng, yêu cầu thu vạt từ vai đến gấu trên chính đường dẫn c4. [Ảnh trước và sau khi thu vạt](../../artifacts/scale-review/c4/opening.png) dùng cùng góc chính diện, ẩn sách và trượng như ảnh giao việc. Đường viền dưới ngực được nâng lên, vòng qua bắp tay và lùi về sau khuỷu. Bên trượng chừa thêm khoảng trống theo độ cao bàn tay. Hai đầu nẹp vẫn gặp nhau dưới cổ, hai mép dọc mở sang bên tới gấu. Giữ nguyên bảy phần, chỉ sửa hình áo choàng và định tâm lại toàn cụm.

### Sửa lại vị trí rủ theo ảnh thứ hai

[Chính diện trước và sau khi ẩn đạo cụ](../../artifacts/scale-review/c4/drape.png) · [Hai bên, chéo và sau khi mặc đủ](../../artifacts/scale-review/c4/drape-sides.png)

Ở lần trước, tôi hiểu sai vùng cần ôm thân và ép cả hai vạt về giữa chân. Ảnh sửa ngày 28/12 (`codex-clipboard-tg25YE.png`) đặt điểm cao tại chỗ khép ngực. Đường đỏ hạ chéo qua bắp tay, qua cánh tay rồi chạy gần thẳng đứng xuống gấu. Đối chiếu [kết cấu nẹp và chỗ khép áo choàng trong tài liệu của The Met](https://resources.metmuseum.org/resources/metpublications/pdf/Ecclesiastical_Vestments_of_the_Middle_Ages_An_Exhibition_The_Metropolitan_Museum_of_Art_Bulletin_v_29_no_7_March_1971.pdf#page=35) và [cách nếp vải rơi từ điểm đỡ](https://www.proko.com/course-lesson/intro-to-drapery). Lấy biên dạng và mức che tay theo ảnh của chủ dự án.

Giữ độ nâng ở giữa, hạ dần viền hai bên. Bù riêng nẹp bên trượng vốn hất cao hơn. Đặt mặt trong nẹp theo gờ áo trên bắp tay và uốn vòng qua ống tay. Từ khuỷu, cho hai vạt rơi tự do. Bỏ phần xoay và ép mép trước quanh áo lễ, giữ độ xòe ở gấu sau. [Đối chiếu với bản bị bó](../../artifacts/scale-review/c4/difference.json) và [đo lại cả hai tệp](../../artifacts/scale-review/c4/blender-bishop/contacts.json). Sau khi bù định tâm, tọa độ sáu phần ngoài choàng trong Blender lệch dưới 0,000004 mm. GLB được giảm lưới lại nên các đỉnh không trùng hoàn toàn.

| Khoảng mở phía trước trên GLB | Bản bị bó | Bản sửa |
|---|---:|---:|
| 55 mm, ngang bắp tay | 30,50 mm | 17,45 mm |
| 50 mm, ngang tay | 33,75 mm | 32,15 mm |
| 40 mm, dưới khuỷu | 28,75 mm | 34,45 mm |
| 25 mm, giữa vạt | 19,55 mm | 31,95 mm |
| 10 mm, gần gấu | 14,05 mm | 30,30 mm |

Quét từ giữa thân ra hai bên theo bước 0,05 mm cho tới mép choàng phía trước. Đo riêng cao độ nẹp từ dưới lên theo bước 0,025 mm. Ở giữa, nẹp giữ ở khoảng 58 mm. Cách giữa ngực 12 mm về bên sách, nẹp hạ từ 56,55 xuống 53,08 mm. Bên trượng hạ từ 58,98 xuống 54,20 mm. Khoảng mở ở 10 và 25 mm trở lại đúng số đo sau lần thu vạt đầu tiên. Ở tư thế nghỉ, BVH không ghi nhận giao giữa choàng và hai ống tay hay giữa choàng và vạt áo lễ dưới đai.

Quét chính diện ngực và vai ở cao độ 54,8–62 mm, ngang ±14 mm, bước 0,025 mm trên cả hai trục. Bỏ vùng tay cầm nằm trước ngực và những tia không gặp đủ hai mặt. Trong lần thử đã thấy gờ áo trong nhô khoảng 0,05 mm bên trượng. Sau khi sửa mặt dưới nẹp, không có mẫu lộ ra trong 260.983 tia hợp lệ ở Blender và 260.951 tia trên GLB.

Để dò chỗ vướng, giữ choàng cố định, quay từng ống tay và phần bàn tay lộ ra quanh tâm khuỷu ước tính. Lấy 63 tổ hợp mỗi bên, góc nâng từ −10° đến 30° và góc mở từ −10° đến 20°, bước 5°. Chỉ đo giao với choàng. Đạo cụ, biến dạng khớp, va chạm thân và chuyển động vải theo thời gian nằm ngoài phép thử.

- Giữ khuỷu cố định (`sweep`). Ở cả hai tệp, ống tay phải chạm choàng ở 10 tổ hợp từ 25° và ống trái ở 17 tổ hợp từ 15°. Khi nâng 30°, mẫu bàn tay phải giao ở 2 tổ hợp và trái ở 1. Giữ thấp nẹp theo ảnh làm giảm khoảng trống so với bản trước ở đường thử này.
- Cho khuỷu tiến ra trước theo cung bán kính 11 mm với góc gập vai bằng nửa góc nâng dương (`reach`). Không phát hiện giao ở 63/63 mẫu mỗi bên trên cả hai tệp. Đây là giả thiết kiểm khoảng trống. Chưa kiểm trên rig hay clip thực.

## Kết quả ở tư thế nghỉ

[Đối chiếu trên ô 70 mm](../../artifacts/scale-review/c4/chrome-bishop/room.jpg) ở 100%, gồm mũ, áo và cả hai đạo cụ. Các số đo từ [Chrome](../../artifacts/scale-review/c4/chrome-bishop/checks.json) dùng r1 ở cột trước. Ảnh Blender so với nguồn M3B trước khi chỉnh.

| Đại lượng | Trước | c4 |
|---|---:|---:|
| Rộng × sâu × cao (mm) | 54,22 × 40,66 × 96,99 | 38,20 × 33,39 × 97,00 |
| Bán kính xoay / phần dư trong bán kính 35 mm | 28,17 / 6,83 | 22,28 / 12,72 |
| Diện tích chiếu trước 63° / sau 63° / từ trên, Tốt cùng góc bằng 100% | 152% / 218% / 223% | 120% / 145% / 139% |

Đáy tại 0 mm. Theo §10.3, tâm hộp bao sát tâm ô. Tâm chân lệch khoảng 1,23 mm và tâm hình chiếu thân lệch khoảng 1,34 mm. Tâm thị giác ước tính bằng trọng số độ phủ từng điểm ảnh. Chưa tính trọng tâm theo khối lượng.

| Tâm ở c4 | X (mm) | Z (mm) |
|---|---:|---:|
| Hộp bao toàn cụm | −0,001 | 0,001 |
| Hộp bao hai chân trong 0,25 mm sát sàn | 0,44 | 1,15 |
| Hình chiếu thân mặc đủ áo ở 89,99°, ẩn sách, trượng và bóng | 0,61 | −1,19 |

Giữ chiều cao nguồn để xem riêng tác động của tư thế và vải. Tượng vẫn cao nhất hàng. Mục 12 dành việc chọn kích thước chung cho E.

### Tự kiểm hình và tiếp xúc

- Mở lại cảnh trong Blender 5.3.0, so 21 cặp ảnh ở tư thế tĩnh. [Toàn thân](../../artifacts/scale-review/c4/compare-0.png) từ trước, hai bên, sau, chéo, đỉnh và hai hướng 63° cho thấy nẹp đi chéo qua bắp tay và vạt dưới buông thẳng. Từ bên, sách nghiêng theo ngực, trượng gần dọc. [Cận tay và nẹp](../../artifacts/scale-review/c4/compare-1.png) thấy ngón phải vòng từ gáy sang bìa và ngón trái khép quanh cán. [Tách lớp và soi đáy](../../artifacts/scale-review/c4/compare-2.png) thấy hai cổ tay liền cẳng tay, lòng ống còn khoảng rỗng, gấu bao quanh áo lễ, chân và hông giữ hình.
- Nhập lại GLB, mở phòng bằng Chrome 159.0.8154.113. Xem [các góc bàn](../../artifacts/scale-review/c4/chrome-bishop/board-angles.jpg), [tay và đạo cụ](../../artifacts/scale-review/c4/chrome-bishop/hands.jpg), [ngón cái phía sau](../../artifacts/scale-review/c4/thumb.png), [đường khép khi ẩn đạo cụ](../../artifacts/scale-review/c4/seam.png), [ống tay và dưới gấu](../../artifacts/scale-review/c4/chrome-bishop/details.jpg), [thân](../../artifacts/scale-review/c4/chrome-bishop/body.jpg) và [hàng quân](../../artifacts/scale-review/c4/chrome-bishop/line.jpg). Nẹp giữa còn một đường tiếp giáp mảnh. Khi phóng lớn trong Chrome, hai đường gấp cạnh nẹp còn vài vệt tối mảnh. Ở góc cao mũ che một phần sách. Hai phe dùng chung hình học, khác màu. Đã thử xoay, phóng to, đổi lớp, thu hẹp cửa sổ, thiếu dữ liệu và tải lại.
- [Đo trên cả hai tệp](../../artifacts/scale-review/c4/blender-bishop/contacts.json). 12/12 vùng gồm mười ngón và hai lòng tay chạm đạo cụ. Khoảng cách có dấu nhỏ nhất từng vùng nằm trong khoảng −0,0907 đến −0,0207 mm ở Blender và −0,0681 đến −0,0024 mm ở GLB. Dấu âm ước tính độ lún cục bộ theo pháp tuyến gần nhất. Mỗi bản có 3.275/3.275 tia gặp choàng trước lớp trong trên dải ±0,6 mm quanh đường giữa, cao 58,2–60 mm. Mặt ngoài nhô hơn lớp trong khoảng 0,46–1,59 mm, gồm cả độ dày và phù điêu.
- Không phát hiện tự giao trong vùng cẳng tay đã đo. Phép kiểm BVH vẫn đếm được các cặp tam giác tự giao ở choàng (389 trong cảnh, 217 trên GLB, trước đó là 346 và 167), sách (11 và 7), thân (3 và 3). [Vị trí trên GLB](../../artifacts/scale-review/c4/self-locations.json) tập trung ở chỗ gối nẹp, viền gập, chi tiết sách, phía sau vai và vùng đầu. Có giao giữa các lớp ở chỗ tì. Không thấy khe hở xuyên qua nẹp trong các góc đã xem. Kiểm tra mẫu tĩnh chưa chứng minh mọi bề mặt sạch tự giao hay tiếp xúc đúng khi chuyển động.

### Kiểm kỹ thuật và giới hạn

[Dấu kiểm và đường bao](../../artifacts/scale-review/c4/bishop.json) ghi 443.145 tam giác ở cảnh Blender và 169.398 ở GLB bảy phần. GLB giữ chi tiết để soi cận. Trình kiểm glTF báo 0 lỗi, 0 cảnh báo. Chạy thành công các lệnh trong README, kiểm khóa b7, [hồi quy phòng Mã](../../artifacts/scale-review/c4/chrome/checks.json), kiểm khóa ván, 28/28 bài game, 8/8 bài preview, Ruff và TypeScript cho tệp đã đổi. Kiểm toàn bộ `python -m ruff check blender` còn lỗi C408 ở `blender/tools/m33c_contact.py:59`, ngoài phần Tượng. Node 24.22.3, npm 11.19.1, Three.js 0.187.0, Vite 7.3.8.

[Khóa c4](../../assets/characters/bishop/scale.json) áp dụng cho hình thể và tư thế nghỉ trong phòng tỷ lệ. Chưa làm rig, chuyển động nắm và nhả, chuyển tiếp hay tối ưu cho ván. Không thay nguồn hoặc bản đang chơi. Chưa mở D–F.

### Chốt và kiểm kế thừa

Ngày 28/12/2026, chủ dự án duyệt bản c4 sau khi sửa nẹp và trả dáng thẳng cho hai vạt. Codex tự kiểm kỹ thuật. Chạy `--verify` cho b7 và c4 rồi thử `--from-approved` trong phòng riêng. Đối chiếu tệp đã khóa, mở lại Blender, GLB và phòng Chrome trên cả hai phe. [Đo sáu quân](../../artifacts/scale-review/c4/metrics/result.json) và [so năm góc](../../artifacts/scale-review/c4/metrics/lineup.png) dùng Tượng c4 bảy phần cùng Mã b7. Khi đo tâm hình chiếu thân Tượng, ẩn sách và trượng. Phép đo độ phủ toàn quân giữ đủ đạo cụ. Giữ dữ liệu lịch sử A–B ở b7 và đối chứng r1. Sau khi [chốt D](scale-rook.md), dùng `--from-bishop` để kiểm riêng b7 và c4. `--from-approved` kế thừa cả Xe d4.

Giữ hai phòng b7 và c4 cùng [ảnh và số đo các lần sửa](../../artifacts/scale-review/c4/history/). Sau khi so mã băm và kiểm phụ thuộc, chuyển 18 thư mục thử cùng ba script tạm vào Thùng rác Windows, tổng cộng 2.427 tệp, 2.942.428.652 byte. Tệp sinh và bằng chứng lưu cục bộ ngoài Git. Giữ nguyên nguồn M3B và tệp quét của chủ dự án. Sau khi dọn, kiểm lại khóa, mở cảnh c4 đủ bảy phần và phòng ngoại tuyến.
