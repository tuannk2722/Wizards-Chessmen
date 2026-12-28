# D · Xe d4 trong phòng tỷ lệ

[Phòng 3D](../../artifacts/scale-review/d4/index.html) · [Vai ngang](../../artifacts/scale-review/d4/chrome-rook/d3-shoulder.jpg) · [Phía sau](../../artifacts/scale-review/d4/chrome-rook/d3-rear.jpg) · [Từ dưới](../../artifacts/scale-review/d4/chrome-rook/d3-bottom.jpg) · [Tháo ống tay](../../artifacts/scale-review/d4/chrome-rook/d3-bare.jpg) · [BLEND](../../artifacts/scale-review/d4/rook.blend) · [GLB](../../artifacts/scale-review/d4/rook.glb)

Ngày 29/12/2026, chủ dự án trả lại d3 ở chỗ nối vai với bắp tay cầm khiên. Dựng d4 từ nguồn M3B trong phạm vi D, giữ b7, c4, ván và tỷ lệ 100%. **Chủ dự án đã duyệt, chốt D theo [ADR-053](../decisions/053-scale-rook.md).** Ảnh ghép đặt d3 bên trái, d4 bên phải. Trong phòng tương tác, bên trái là r1. [Cách dựng và chọn góc](../../README.md#scale-rook).

## Chỗ nối vai trái

Ảnh đầu cho thấy một vạch tối chạy ngang ống tay, phía trên có góc nhô. Nhìn từ sau như ảnh thứ hai, phần vai vượt ra khỏi đường bao của ống tay. Mặt dưới vai cũ gần như phẳng, ống tay bị thu vào tới 0,94 mm ngay dưới mép. Ở d3, phép kiểm đỉnh biên cho biết mép đã nằm dưới vai nhưng bỏ sót bậc giữa hai bề mặt nhìn thấy.

[Dựng hình](../../blender/characters/rook/form.py) làm tròn mặt dưới vai quanh trục bắp tay và định hình cả hai lớp theo cùng tiết diện thay đổi dọc tay. Mặt ngoài căng nhẹ, nếp gấp chạy chéo và sâu dần về phía nách. Mép trên ống tay lồng dưới vai sau vùng chuyển tiếp. Hai lớp vẫn tháo riêng được. [Khi xuất](../../blender/tools/scale_rook.py), tính lại pháp tuyến cục bộ từ độ dốc của cùng tiết diện để giữ hướng bắt sáng sau khi giảm lưới.

## Kiểm d4

[Đo trên BLEND và GLB nhập lại](../../artifacts/scale-review/d4/shoulder-audit.json) bằng [phép kiểm vai](../../blender/tools/check_scale_rook.py). Từ khuỷu về vai, lấy 31 mặt cắt trong khoảng 11–14 mm. Mỗi mặt cắt có 39 hướng cách nhau 5° quanh cung lộ ra ngoài. Chọn bán kính ngoài của hai lớp theo từng hướng và so hai mặt cắt kề nhau cách 0,1 mm. Bỏ qua hướng đi vào thân ở nách. Đây là độ thay đổi bán kính gồm cả độ dốc của nếp vải, không phải chiều rộng khe hở.

| Lưới | Thay đổi lớn nhất d3 | Thay đổi lớn nhất d4 | Phân vị 95% d4 |
|---|---:|---:|---:|
| BLEND | 1,031 mm | 0,038 mm | 0,024 mm |
| GLB | 1,023 mm | 0,039 mm | 0,023 mm |

- [Tiếp xúc và tự giao](../../artifacts/scale-review/d4/blender-rook/contacts.json). Toàn bộ 80 đỉnh biên trên ở BLEND và 77 ở GLB nằm trong phần vai. Khoảng lồng nhỏ nhất xấp xỉ 0,45 mm. Lớp vải mở ở mép, thân liền tay kín. Không phát hiện cạnh đảo chiều hoặc cạnh có hơn hai mặt kề ở hai lưới đã kiểm. Không có tự giao trên ống tay hoặc ở vùng vai trái vừa sửa. Thân còn 5 cặp tam giác tự giao trên BLEND và 1 trên GLB ngoài vùng sửa.
- Tọa độ đỉnh của kiếm, khiên, tay áo phải và vạt áo trùng với d3 trên từng loại tệp. [Hệ trục nắm và hướng kiếm](../../artifacts/scale-review/d4/rook.json) giữ nguyên. Khoảng hở mẫu trên GLB từ kiếm tới khiên là 2,70 mm, từ vạt áo tới khiên là 0,16 mm.

[Blender nhìn ngang](../../artifacts/scale-review/d4/blender-rook/after/shoulder.png), [nhìn từ dưới](../../artifacts/scale-review/d4/blender-rook/after/shoulder-under.png) và [Chrome](../../artifacts/scale-review/d4/chrome-rook/shoulder.jpg) ở góc ngang 90° cao −4°, sau 146° cao −9° và dưới 122° cao −45°. Ở các góc này không còn thấy bậc nhô hoặc đường cắt tối chạy ngang bắp tay. Khi phóng sát [mặt ngoài](../../artifacts/scale-review/d4/chrome-rook/d3-outer.jpg) còn đốm sắc độ nhỏ. Nhìn sâu vào [nách từ sau và dưới](../../artifacts/scale-review/d4/chrome-rook/d3-behind.jpg) thấy nếp ép ngắn hình chữ V tại vùng chồng vải. Vẫn thấy đường ghép ngang eo của nguồn khi ẩn khiên.

Đã xem [toàn thân](../../artifacts/scale-review/d4/chrome-rook/views.jpg) chính diện, hai bên, chéo, sau, đỉnh, [cơ thể](../../artifacts/scale-review/d4/chrome-rook/body.jpg), [tay áo và dưới gấu](../../artifacts/scale-review/d4/chrome-rook/sleeves.jpg), [tay nắm và đai](../../artifacts/scale-review/d4/chrome-rook/shield.jpg) trong cả hai môi trường. [Đối chiếu sáu quân](../../artifacts/scale-review/d4/metrics/lineup.png). [Chrome 159.0.8154.113](../../artifacts/scale-review/d4/chrome-rook/checks.json) đo kiếm nghiêng ra trước 12,14° và về khiên 9,67°. Validator không báo lỗi hoặc cảnh báo. Mẫu tĩnh chưa có rig, chưa kiểm chuyển động. Dùng Blender 5.3.0 và Chrome cục bộ, không dùng credit. Tệp phòng và ảnh so sánh nằm ngoài Git.

Đã qua kiểm Xe trong Blender và Chrome, đo sáu quân, hồi quy Mã và Tượng trong Chrome, xác minh khóa b7 và c4, `game:check`, Ruff và TypeScript strict. Không chạy lại hai bài Blender riêng của Mã và Tượng vì dữ liệu hai quân giữ nguyên.

## Chốt D và kiểm kế thừa

Ngày 29/12/2026, chủ dự án duyệt d4 và yêu cầu áp dụng đồng nhất. Codex kiểm kỹ thuật trên nền `1ad9d19`, không có lượt rà soát độc lập mới. [Khóa d4](../../assets/characters/rook/scale.json) gồm SHA-256 của `rook.blend`, `rook.glb` và `rook.json`. Kích thước ở mức 100% đo trong Chrome là 42,466 × 42,859 × 93,996 mm theo rộng, sâu, cao. Bán kính quét 23,589 mm, dư 11,411 mm tới cạnh ô. Hai phe có độ lệch hình học bằng 0. Khoảng cách nhỏ nhất theo hai đĩa quét nghỉ trên hai ô kề là 14,34 mm với Vua. Chưa chốt kích thước của E hoặc thay dữ liệu ván ở F.

- Chạy [quy trình D](../../README.md#scale-rook) bằng Node 24.22.3, Blender 5.3.0 và Chrome 159.0.8154.113. `--verify` kiểm b7, c4, d4. Thử ghi với b7, c4, d4 và D4 đều bị từ chối. `--from-approved` tạo phòng riêng, 18 tệp đầu vào và tệp chạy trùng từng byte với d4. `--from-bishop` tái tạo đúng 15 tệp của phòng c4.
- Cả ba bài Blender và ba bài Chrome đều qua trên phòng kế thừa. 62 ảnh Blender trước và sau của Xe khớp từng pixel với d4. Báo cáo tiếp xúc Xe và hai báo cáo Chrome của Xe, Tượng khớp. [Đo sáu quân](../../artifacts/scale-review/d4/metrics/result.json) chỉ khác tên phòng. [Hàng quân sau khi khóa](../../artifacts/scale-review/d4/approved/lineup.png) · [Sáu hướng](../../artifacts/scale-review/d4/approved/views.jpg) · [Góc chơi](../../artifacts/scale-review/d4/approved/board-angles.jpg). Ruff, TypeScript strict, `game:check` và 28/28 bài `game:test` đều qua.
- Giữ ba phòng đã chốt và nguồn. Lưu 61 ảnh, số đo và hồ sơ cần đối chiếu của d1–d3 trong [lịch sử](../../artifacts/scale-review/d4/history/) sau khi so SHA-256. Các mục lịch sử dưới đây mô tả kết quả tại thời điểm thử.

Đã chuyển sáu thư mục gồm d1, d2, d3, hai phòng kiểm kế thừa và `artifacts/rook-study/` vào Thùng rác Windows sau khi xác minh đường dẫn và phụ thuộc. Tổng cộng 1.380 tệp, 1.033.893.343 byte. Sau dọn, `--verify`, `game:check` và kiểm liên kết đều qua. Mở lại ba phòng đã khóa trong Chrome, thử chế độ xem vai và hàng quân trên d4. Mở lại BLEND và nhập GLB của d4 trong Blender, cả hai đủ sáu phần và khớp số đo, lần lượt 316.088 và 168.199 tam giác.

## Lịch sử d3 · Bản bị trả lại

[Tay trần](../../artifacts/scale-review/d4/history/d3/chrome-rook/d2-bare.jpg) · [Mặc áo cùng góc](../../artifacts/scale-review/d4/history/d3/chrome-rook/d2-fabric.jpg) · [Mặt trong khuỷu](../../artifacts/scale-review/d4/history/d3/chrome-rook/d2-crease.jpg) · [Sau khiên](../../artifacts/scale-review/d4/history/d3/chrome-rook/d2-arm.jpg)

Ngày 29/12/2026, chủ dự án trả lại d2 vì tay trái cong cả khi ẩn áo, khuỷu thiếu điểm gập và vải bị bóp nhăn. Chỉ sửa tay trái và ống tay trong phạm vi D. Dựng d3 từ nguồn M3B, giữ sáu lớp, vị trí tay nắm, khiên và cách cầm kiếm của d2 trong hệ gốc. Không thay khóa b7, c4 hay ván.

### Kiểm lại hai góc báo lỗi

- Ảnh thứ nhất cho thấy đoạn dưới vai đổi hướng dần suốt bắp tay, đáy khuỷu tròn và trục cẳng tay chúc xuống rồi nhô lên gần cổ tay. Ở d2, phép bo tiếp tuyến bắt đầu cách giao hai trục gần 6 mm. Trộn tiếp với vai theo tọa độ từng đỉnh khiến mép tay áo ngắn bị kéo gập vào nách. Đo góc theo ba điểm dựng không phát hiện được biến dạng này.
- Ảnh thứ hai cho thấy đường nhăn dồn cục và có mép nhọn ngay mặt trong khuỷu. Các nếp ở d2 được tính trên tiết diện nguồn trước khi trộn với phần vai. Đối chiếu gần góc ảnh ở 54° ngang, cao 10° và 33° ngang, cao 24°. Ảnh so d2 bên trái, d3 bên phải. Trong [phòng](../../README.md#scale-rook), đối chứng bên trái vẫn là r1.
- [Dựng lại lưới](../../blender/characters/rook/form.py) từ sau cổ tay đến dưới vai. Giữ tay khép quanh tay nắm, cửa ống và chỗ ép đai. Nối các vòng mới với biên của lưới gốc. Dùng hai đoạn thẳng thuôn, mỗi dải dọc qua khuỷu có bán kính gập riêng. Làm rõ chỏm ngoài và nếp trong, cho vải thu dưới mép áo ngắn. Chỉ làm mượt ở các đường nối. Các bản thử có vệt nối ở cổ tay, nách tự giao thêm hoặc mép áo ngắn bị xóa đều đã loại.

### Số đo và giới hạn

[Kiểm trong Blender](../../artifacts/scale-review/d4/history/d3/blender-rook/contacts.json) trên BLEND và GLB nhập lại. Giao hai trục tại (14,35 / −1,70 / 47,03) mm trong hệ M3B. Góc trong giữa hai trục dựng là 92,83°. Mẫu tĩnh chưa có xương. [Bài kiểm](../../blender/tools/check_scale_rook.py) lấy năm tiết diện ở mỗi đoạn, từ khuỷu về cổ tay ở 5 đến 11 mm và về vai ở 5 đến 9 mm. Mỗi tiết diện lấy trung điểm hai cặp tia đối nhau trên lưới da. Độ lệch tâm lớn nhất so với trục tương ứng là 0,128 mm trên BLEND và 0,127 mm trên GLB khi làm tròn lên. Đây là kiểm tra tại các vị trí lấy mẫu.

- Hai ống tay không có cặp tự giao. Thân có 8 cặp trên BLEND và 3 trên GLB như d2. Vẫn có chồng lớp ở chỗ tra tay áo và eo. Hai bàn tay đủ sáu vùng tì mỗi bên, đai ép ống tay khoảng 0,11 mm. Khoảng hở mẫu từ kiếm đến khiên 2,70 mm, từ cụm khiên đến vạt 0,16 mm trên GLB.
- BLEND 314.808 tam giác, GLB 168.198 tam giác. Kích thước GLB khoảng 42,47 × 42,86 × 94,00 mm theo rộng × sâu × cao. Gốc hộp bao dịch ngang khoảng 0,45 mm sau khi dựng lại tay. Không điều chỉnh riêng tỷ lệ.

[So trên lưới d2 và d3](../../artifacts/scale-review/d4/history/d3/arm-audit.json) với cùng khoảng lấy mẫu và trục dựng riêng từng lượt, dùng ba mốc đã ghi ở d2. Độ lệch lớn nhất trên GLB giảm từ 0,961 xuống 0,126 mm ở bắp tay và từ 0,260 xuống 0,122 mm ở cẳng tay. Sau khi ghép các đỉnh trùng vị trí để kiểm đường biên, thân liền tay kín, không phát hiện cạnh đảo chiều hoặc cạnh có hơn hai mặt kề. Kiểm theo pháp tuyến mặt gần nhất cho thấy cả 80 đỉnh biên trên của ống tay trong BLEND và 58 đỉnh trong GLB nằm dưới lớp vai.

Đã xem toàn thân, hai phía, trước, sau, chéo, đỉnh, đáy, dưới gấu, cổ tay, lòng ống và các lớp tách rời. [Blender tay trần](../../artifacts/scale-review/d4/history/d3/blender-rook/after/profile.png) và [nếp áo](../../artifacts/scale-review/d4/history/d3/blender-rook/after/crease.png). [Chrome tay trần](../../artifacts/scale-review/d4/history/d3/chrome-rook/bare-arm.jpg), [mặc áo](../../artifacts/scale-review/d4/history/d3/chrome-rook/dressed-arm.jpg), [nhìn trên](../../artifacts/scale-review/d4/history/d3/chrome-rook/d2-top.jpg), [toàn thân](../../artifacts/scale-review/d4/history/d3/chrome-rook/d2-front.jpg) và [hàng quân](../../artifacts/scale-review/d4/history/d3/metrics/lineup.png). Khuỷu tách thành hai đoạn rõ ở góc báo lỗi. Mép áo ngắn có bề dày, nhìn từ dưới thấy một dải tối. Vẫn thấy đường ghép ngang eo của nguồn khi tháo khiên. Không thấy xuyên lộ tại tay trái ở các góc đã xem. Góc chéo phía kiếm có thể che một phần mặt như d2.

[Kiểm Chrome](../../artifacts/scale-review/d4/history/d3/chrome-rook/checks.json) giữ góc kiếm ra trước 12,14°, nghiêng về khiên 9,67°. Validator không báo lỗi hoặc cảnh báo. Dùng Blender 5.3.0 và Chrome 159.0.8154.113 cục bộ, không dùng credit. D3 chưa có rig hoặc chuyển tiếp động. Các tệp phòng và ảnh đối chiếu nằm ngoài Git.

Đã chạy kiểm Xe trong Blender và Chrome, đo sáu quân, hồi quy phòng Mã và Tượng trong Chrome, xác minh khóa b7, c4 và ván, Ruff và TypeScript strict. Tất cả đều qua. Không chạy lại hai bài Blender riêng của Mã và Tượng ở d3 vì dữ liệu hai quân giữ nguyên.

## Lịch sử d2 · Bản bị trả lại

[Khuỷu phía sau khiên](../../artifacts/scale-review/d4/history/d2/chrome-rook/d1-arm.jpg) · [Cạnh kiếm](../../artifacts/scale-review/d4/history/d2/chrome-rook/d1-blade.jpg) · [Toàn thân](../../artifacts/scale-review/d4/history/d2/chrome-rook/d1-front.jpg) · [Dựng và kiểm](../../README.md#scale-rook)

Ngày 29/12/2026, theo ảnh và phản hồi của chủ dự án về khuỷu trái quá tròn và kiếm phô mặt rộng ở d1. Giữ phạm vi D, nguồn M3B, b7, c4, đối chứng r1 và tỷ lệ 100%. Dựng lại từ nguồn. Các ảnh ghép ở đầu trang đặt d1 bên trái, d2 bên phải, cùng máy và tỷ lệ. Phòng tương tác vẫn so r1 với d2. Chủ dự án yêu cầu sửa tiếp khuỷu trái.

### Từ d1 đến d2

- **Tay khiên.** Xe tĩnh chưa có xương. Dùng tâm bảy tiết diện trên đoạn cong và hướng cẳng tay dưới đai để định trục gập. Trong hệ M3B trước khi đưa hộp bao về tâm, các mốc dựng tính bằng mm là vai (11,50 / 10,30 / 61,50), giao hai trục ở khuỷu (14,60 / −1,70 / 47,25) và cổ tay xấp xỉ (0,26 / −7,32 / 49,05). Góc trong theo ba mốc khoảng 89,5°. [Ảnh đánh dấu trục gập ước tính](../../artifacts/scale-review/d4/history/d2/chrome-rook/d1-axis.jpg) dùng hình chiếu vuông góc với mặt phẳng qua ba mốc. [Nhìn trên khi ẩn đạo cụ](../../artifacts/scale-review/d4/history/d2/chrome-rook/d1-top.jpg) và [nhìn ngang](../../artifacts/scale-review/d4/history/d2/chrome-rook/d1-elbow.jpg).
- Nâng cả tay nắm và khiên 1,40 mm, lùi 1,35 mm về thân, dịch 0,80 mm về phía tay kiếm. Thu đoạn ngoài khuỷu, giữ trục dưới đai, chuyển tiếp ngắn qua chỏm khuỷu. Co nếp chéo ở mặt trong, kéo căng vải qua chỏm, chỉnh phần tì dưới đai. Các thử nghiệm kéo sâu hơn làm đai xuyên vạt, một số thử nghiệm gây tự giao trong nếp co. Đã loại các phương án đó.
- **Tay kiếm.** Đổi góc cổ tay về khiên thêm 3,85° trong [phép dựng](../../blender/characters/rook/form.py). Xoay kiếm nguyên khối thêm 90° quanh chuôi, giữ ngón cái đối diện bốn ngón còn lại. [Hệ trục nắm](../../artifacts/scale-review/d4/history/d2/rook.json) dùng để kiểm ngón tay, `bladeRotation` mô tả trục kiếm. [Cận bàn tay](../../artifacts/scale-review/d4/history/d2/chrome-rook/d1-grip.jpg).

### Kiểm d2

[Blender](../../artifacts/scale-review/d4/history/d2/blender-rook/after/shield-arm.png) và [bảng tiếp xúc](../../artifacts/scale-review/d4/history/d2/blender-rook/contacts.json) sau khi mở lại BLEND và nhập lại GLB. Sáu vùng tì mỗi tay và đai đều tiếp xúc. Độ lún mẫu lớn nhất qua hai bản là 0,117 mm ở chuôi, 0,163 mm ở tay nắm khiên và 0,111 mm ở đai. Không thấy cặp tam giác tự giao ở hai ống tay. Thân còn 8 cặp ở BLEND và 3 ở GLB như d1. Biên đỡ theo mô hình mật độ diện tích đều xấp xỉ 1,82 mm.

| Khoảng cách mẫu từ đỉnh đến mặt, mm | d1 GLB | d2 GLB |
|---|---:|---:|
| Cụm khiên tới vạt | 1,28 | 0,16 |
| Kiếm tới khiên | 4,18 | 2,70 |
| Ống tay phải tới kiếm | 2,27 | 2,15 |
| Chắn tới bàn tay | 0,58 | 0,34 |
| Đốc tới bàn tay | 1,17 | 1,18 |

[Chrome](../../artifacts/scale-review/d4/history/d2/chrome-rook/checks.json) đo lưỡi nghiêng 12,14° ra trước và 9,67° về khiên. Ở cao độ 62 và 82 mm, chiều ngang × chiều sâu là 1,62 × 4,86 và 1,43 × 4,12 mm. [Bài kiểm](../../web-preview/tests/scale-rook.mjs) kiểm cả hai mặt cắt để phát hiện nếu lưỡi lại quay mặt rộng ra trước. Kích thước toàn quân 41,58 × 42,86 × 94,00 mm theo rộng × sâu × cao. Bán kính 23,81 mm, còn 11,18 mm tới mép ô khi xoay. Khoảng cách bảo đảm thấp nhất với quân kề là 14,11 mm khi cạnh Vua ở tư thế tĩnh. [Hàng quân](../../artifacts/scale-review/d4/history/d2/metrics/lineup.png).

Đã xem 23 góc mỗi bản trong Blender trước và sau dựng, đối chiếu [sáu hướng Chrome](../../artifacts/scale-review/d4/history/d2/chrome-rook/views.jpg), [góc chơi](../../artifacts/scale-review/d4/history/d2/chrome-rook/board-angles.jpg), [ẩn lớp](../../artifacts/scale-review/d4/history/d2/chrome-rook/body.jpg), [ống tay và gấu](../../artifacts/scale-review/d4/history/d2/chrome-rook/sleeves.jpg), [đai và tay nắm](../../artifacts/scale-review/d4/history/d2/chrome-rook/shield.jpg), [hai vùng sửa](../../artifacts/scale-review/d4/history/d2/chrome-rook/pose.jpg). Khuỷu gập rõ hơn khi nhìn ngang và từ trên, tay áo còn nếp ép sát đường gập. Nhìn gần theo trục cẳng tay ở phía sau khiên, phần cẳng tay bị thu ngắn do hướng nhìn. Không thấy vải hay đạo cụ xuyên lộ ở các góc đã xem. Chính diện thấy cạnh hẹp bên trái khung. Khi xoay [chéo phía kiếm](../../artifacts/scale-review/d4/history/d2/chrome-rook/d1-angle.jpg), lưỡi có thể che một phần mặt. Giữ đường ghép vạt và mép ống của nguồn.

Blender 5.3.0, Chrome 159.0.8154.113. BLEND 311.999 tam giác, GLB 168.198 tam giác. Validator báo 0 lỗi và 0 cảnh báo. [Phòng ngoại tuyến](../../artifacts/scale-review/d4/history/d2/chrome-rook/room.jpg) qua kiểm trên máy tính và khung hẹp. Không phát sinh chi phí dịch vụ. Chưa có rig, clip hay chuyển tiếp để kiểm động. Chưa đổi dữ liệu trong ván hoặc mở E–F.

Đã chạy đủ nhóm lệnh [D trong README](../../README.md#scale-rook) cho d2. Kiểm tiếp xúc, hồi quy Mã và Tượng trong Blender và Chrome, đo sáu quân, xác minh khóa b7, c4 và ván đều qua. Ruff phần Xe và TypeScript strict cho phòng duyệt đều qua.

## Lịch sử d1 · Lượt đầu trước phản hồi

[So cùng góc](../../artifacts/scale-review/d4/history/d1/chrome-rook/compare.jpg) · [Dựng và kiểm](../../README.md#scale-rook)

Chủ dự án mở D ngày 28/12/2026, tiếp tục kiểm ngày 29/12 trên nền `1ad9d19`. Áp dụng §6.3, §9–13 của `Downloads/plan.md`, SHA-256 `a8714836f223ad3add5fe08c46ebc59379c98b2c5c37079bd61994462f6b8112`. Phạm vi VIS-02, 04, 06 và phần tĩnh của ASSET-03, 06–07. Codex dựng và tự kiểm. Chủ dự án yêu cầu sửa tay khiên và hướng lưỡi kiếm. Chưa có nghiệm thu độc lập. Không thay ADR, khóa hay dữ liệu của ván.

### Căn cứ và phần giữ nguyên

- Đọc hai tài liệu trong [hồ sơ nền](foundation.md), đối chiếu mục 4.4 về Xe và thứ tự khép bốn ngón, đối ngón cái, tì lòng bàn tay. [Kiểm toán](audit.md) ghi sáu lưới, không có mốc Empty cổ tay. Dựng lại từ `assets/masters/m3b/centered/rook.blend` đã kiểm [SHA](../../assets/sources/m3b.sha256). Dùng tài sản chủ dự án cung cấp, xử lý cục bộ, không dùng credit. Chưa xác nhận quyền phát hành.
- Đối chiếu bổ sung bốn hướng của bản quét cục bộ `D:\Wizard's Chess 3d\a_warder_from_the_lewis_chessmen.glb`, SHA-256 `46cdc372bdc2f1c40cbb528ead6e394206f20f30d28b02e25dd21067a95b74f7`. [Chính diện](../../artifacts/scale-review/d4/history/d1/reference/angle1.png) cho thấy tay thu, mặt khiên trước thân và đỉnh mũ tách khỏi vũ khí. Bề mặt mòn khó đọc ngón. Chỉ đối chiếu đường bao, không lấy hình học quét làm đầu vào.
- Dùng [Mã b7](../decisions/051-scale-knight.md) và [Tượng c4](../decisions/052-scale-bishop.md) ở 100%. Đối chứng Chrome là `models.js` của M3.3C–D r1, đối chứng Blender là M3B. Cả hai cho thấy kiếm gần thẳng đứng. Hai mặt cắt lưỡi ở 62 và 82 mm của r1 cho góc trước −0,008° và ngang −0,022°. Không tái hiện được 39° trong mô tả. Dùng đích tuyệt đối 10–15° ra trước, 5–10° về phía khiên.
- Giữ kích thước điêu khắc, thân liền hai bàn tay, hai chân và giày, vạt áo, hai ống tay riêng. Giữ nguyên hình khắc, tay nắm và đai liền khiên. [Tạo dáng](../../blender/characters/rook/form.py) theo hệ mm của M3B. Mỗi đạo cụ nhận một phép xoay cứng và tịnh tiến. Điểm nắm và ma trận lưu trong [hồ sơ xuất](../../artifacts/scale-review/d4/history/d1/rook.json), trục Z lên và −Y ra trước. Khi nạp GLB, Y lên và +Z ra trước.

### Từ dáng mở tới tư thế nghỉ

Bảy lượt thử cục bộ trong `artifacts/rook-study/v1` đến `v7`, sau đó [dựng sạch d1](../../blender/tools/scale_rook.py). Lượt đầu khiên lấn phần dưới râu, ngón trái còn hở và hai cổ tay chưa thẳng đều. Hạ khiên, đưa khuỷu xuống và gần sườn, xoay khiên 67° từ bên hông vào trước thân. Thử ép theo điểm gần nhất làm gãy nét đầu ngón út nên bỏ. Khép từng vùng tay theo tiết diện chuôi và độ cong tay nắm. Nới vùng chuyển tiếp ở nách trái, thu nếp vải dưới đai. Chỉnh lại trục cẳng tay phải và vuốt vùng nối cổ tay. Kiếm xoay cả chuôi, đốc, chắn và lưỡi. Không xoay riêng mặt lưỡi.

| Phép đo Chrome ở 100% | Xe r1 | Xe d1 |
|---|---:|---:|
| Rộng × sâu × cao, mm | 51,21 × 43,68 × 93,96 | 42,25 × 42,28 × 94,00 |
| Bán kính xoay, mm | 29,79 | 23,82 |
| Dư tới mép ô 70 mm khi xoay, mm | 5,21 | 11,18 |
| Góc trước / ngang về khiên | ≈ 0° / ≈ 0° | 12,04° / 5,78° |
| Phủ so với Tốt, trước 63° / sau 63° / đỉnh | 155% / 164% / 191% | 141% / 160% / 191% |

[Chrome](../../artifacts/scale-review/d4/history/d1/chrome-rook/checks.json) đo trên đỉnh đã biến đổi, cả hai phe trùng hình học. XZ của tâm hộp bao gần (0, 0) mm. Tâm hộp bao đế giày ở (+0,86, −6,98) mm. [Tâm ảnh đỉnh](../../artifacts/scale-review/d4/history/d1/metrics/result.json) khi ẩn kiếm và khiên ở (−0,27, −3,94) mm. Đạo cụ kéo tâm hộp bao ra trước so với chân. Giữ cách đặt hiện hành để so, chuyển quyết định tâm cuối sang E–F. Hai đế cao 0 và 0,00022 mm. Ước lượng trọng tâm theo diện tích tam giác với mật độ bề mặt đều cho hình chiếu nằm trong bao lồi các điểm đế thấp nhất 0,25 mm, cách biên 1,52 mm ở GLB. Đây là chỉ báo hình học, chưa có phân bố khối lượng vật lý.

Ở hai tâm cách nhau 70 mm, lấy 70 trừ tổng hai bán kính quét. Khoảng cách bảo đảm khi cả hai xoay tự do ở tư thế nghỉ ít nhất 28,63 mm với Tốt, 16,82 với Mã b7, 23,89 với Tượng c4, 22,35 với Xe d1, 16,00 với Hậu và 14,10 với Vua. Làm tròn xuống. Không áp dụng cho đường trượt, nhảy hay chiến đấu. Dự phòng 2 mm của plan vẫn là mục tiêu tham khảo.

### Kiểm tra hình và tiếp xúc

- [Blender trước](../../artifacts/scale-review/d4/history/d1/blender-rook/before/front.png) và [sau](../../artifacts/scale-review/d4/history/d1/blender-rook/after/front.png) ở dáng tĩnh. Mỗi bên 21 ảnh toàn thân và cận. Đã xem trước, sau, hai bên, chéo, đỉnh, 63° hai chiều, đáy, dưới gấu, tay, đai, vai, khuỷu và thân ẩn lớp. [Chrome sáu hướng](../../artifacts/scale-review/d4/history/d1/chrome-rook/views.jpg), [góc chơi](../../artifacts/scale-review/d4/history/d1/chrome-rook/board-angles.jpg), [thân](../../artifacts/scale-review/d4/history/d1/chrome-rook/body.jpg), [ống tay và gấu](../../artifacts/scale-review/d4/history/d1/chrome-rook/sleeves.jpg). Tay và chân liền thân. Gấu và ống có khoang, mép mỏng như nguồn. Đường ghép vạt ngang eo còn thấy khi ẩn đạo cụ.
- [Tay phải](../../artifacts/scale-review/d4/history/d1/chrome-rook/sword.jpg) giữ gần eo, ngón cái ép đối diện các ngón cuộn, cổ tay nối theo cẳng tay. [Tay trái](../../artifacts/scale-review/d4/history/d1/chrome-rook/shield.jpg) khuất sau khiên, đai ôm ống tay. Ảnh mặt cắt chủ động cắt ngang cẳng tay để lộ quai. [Kiểm BVH](../../artifacts/scale-review/d4/history/d1/blender-rook/contacts.json) trên BLEND và GLB nhập lại cho sáu vùng tì mỗi tay. Độ lún mẫu lớn nhất 0,106 mm ở chuôi, 0,163 mm ở tay nắm và 0,121 mm ở đai. Kiểm từng vùng với ngưỡng nội bộ 0,20 mm. Phép lấy dấu theo pháp tuyến gần nhất từng báo 0,837 mm ở mép đai GLB. So sáu hướng tại điểm nghi vấn cho thấy điểm ở ngoài. [Bài kiểm](../../blender/tools/check_scale_rook.py) dùng đa số ba tia để xác định phía trong hai đạo cụ kín, đo lại đai GLB được 0,119 mm.
- GLB không có cặp tam giác giao giữa kiếm và khiên, kiếm và tay áo hay khiên và vạt. Khoảng cách mẫu đỉnh tới mặt lần lượt 4,18, 2,27 và 1,28 mm. Từ vùng chắn và đốc tới tay lần lượt 0,58 và 1,17 mm. Các cặp giao thân với đạo cụ nằm ở chỗ nắm. Chấp nhận tì ở nách, chồng mép áo ở eo và hai đầu ống nối với bắp tay. Lưới thân còn 8 cặp tự giao ở BLEND và 3 ở GLB, thuộc nếp nách, lưng trên và phần đầu ở các mức giảm lưới. Đối chiếu lượt trước tạo dáng đã có 8 cặp. Không thấy xuyên lộ ở các góc đã xem. Kiểm lại trước khi làm rig.
- [Hàng quân](../../artifacts/scale-review/d4/history/d1/metrics/lineup.png), [cạnh Tượng](../../artifacts/scale-review/d4/history/d1/chrome-rook/bishop.jpg), [Crimson](../../artifacts/scale-review/d4/history/d1/chrome-rook/crimson-front.jpg), [đơn sắc](../../artifacts/scale-review/d4/history/d1/chrome-rook/mono.jpg), [đầu ván](../../artifacts/scale-review/d4/history/d1/chrome/start.jpg), [giữa ván](../../artifacts/scale-review/d4/history/d1/chrome-rook/middle48.jpg), [cụm đông](../../artifacts/scale-review/d4/history/d1/chrome/crowd.jpg). Chính diện kiếm bên trái khung, khiên bên phải che phần lớn ngực tới gần gấu. Khiên rõ mặt ngoài, vai hạ, mũ và mặt thoáng. Ở 63° thấy rõ mũi khiên, kiếm thu ngắn theo hình chiếu. Nhìn chéo từ phía kiếm ở −32° và cao 17°, lưỡi có thể che một phần mắt và má. Đây là che khuất theo góc nhìn. Chính diện và các góc chơi hướng trước không gặp hiện tượng này.

### Kết quả kỹ thuật và giới hạn

BLEND 311.999 tam giác, GLB 168.198 tam giác, 3.762.260 byte. Dùng màu đỉnh và hai vật liệu phòng duyệt. Validator báo 0 lỗi, 0 cảnh báo. Đã mở lại BLEND và GLB trong Blender 5.3.0, xem phòng ngoại tuyến trên Chrome 159.0.8154.113. Kiểm 1550 × 920 và 390 × 844, đổi lớp và phe, kéo xoay, tải lại, thử thiếu `candidate.js` qua HTTP 404 rồi phục hồi. Các lệnh theo README đều qua, gồm kiểm khóa b7, c4, ván và hồi quy phòng Tượng, Mã. Dùng Node 24.22.3, Three.js 0.187.0, Vite 7.3.8. TypeScript strict cho phòng duyệt, Ruff phần Xe, 28/28 bài game và 8/8 bài preview qua. Vite build riêng vào thư mục tạm có cảnh báo gói preview 653 kB. Không đo hiệu năng hay chốt ngân sách.

Xe d1 chưa có rig, clip hoặc mẫu vỡ. Không có chuyển tiếp nắm và nhả để xem theo thời gian. Chưa thay đường bao, tâm, tỷ lệ, nhập thành, phong cấp, camera hay chiến đấu trong ván. Chưa chốt E hoặc đồng bộ F. Các tệp trong `artifacts/` nằm ngoài Git.
