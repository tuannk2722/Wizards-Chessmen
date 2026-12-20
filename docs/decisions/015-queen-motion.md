# ADR-015 · Bài kiểm tra vận động liên tục của Hậu

Chủ dự án duyệt [mốc trước](014-queen-support.md) và mở 3A theo *tài liệu.md* §10–11, *tài liệu thêm.md* §15–16. Git lưu mã dựng đã duyệt ở `32a5fd6`. Các tệp Blender lớn được quản lý riêng như quy ước của dự án.

- Giữ T làm tư thế gắn. Dáng đứng thả lỏng là điểm bắt đầu và kết thúc của từng bài. Chỉnh tay áo, váy, IK chân và ngón tay qua các điều khiển có sẵn. Không sửa hình học theo khung hình.
- Dùng keyframe để kiểm tra biên độ vận động trước khi chọn nguồn chuyển động sản xuất. Di chuyển hông về chân trụ trước khi nhấc chân. Khi hạ trọng tâm, gối đi về phía trước, gấu áo giữ cao độ và chân trụ giữ chỗ.
- Ghi bài kiểm tra và dáng đứng trong thư mục QA. Khi xuất, chỉ lấy xương biến dạng và chuyển động đã lấy mẫu. Giữ QueenRoot trên bộ xương, đặt các lưới có skin ở gốc cảnh glTF để tránh phụ thuộc phép biến đổi cha. Đối chiếu với Blender sau khi nhập lại.
- Chỉ dùng cách xuất này khi các hiệu chỉnh hình dạng đều đang tắt. Bài đứng lên sau này cần kiểm tra riêng việc chuyển nếp ngồi và độ ép tay áo. Chưa đưa bài kiểm tra vào thư viện clip sản xuất.

## Bổ sung ngày 20/12/2026 · Duyệt lại dáng đứng

Chủ dự án cho phép thay cấu trúc lưới ở các vùng cần dựng lại trong bản đứng và yêu cầu duyệt trước khi chuyển sang gắn xương và gập tay. Khăn dài trước ngực, đai eo và đường ráp tay của lưới cũ cản trở việc tạo thân áo liền, khăn phủ vai và nếp khuỷu như mẫu. Dựng lại những phần này cùng vương miện và các tà váy. Lấy vùng mặt và bàn tay từ nguồn 04 đã khóa rồi tạo hình lại. Không sửa nguồn hay thay Master Rig trong bước này.

`Queen_8_views.zip` có SHA-256 `f057322b9fffa4c3e230ef2704d69b216c3d1c2347c8cd73771aefe807ae5cbf`. Bảy ảnh gồm Front, Left45, Right45, Left, Right, Back và Top. Theo lựa chọn của chủ dự án, Front quyết định tỷ lệ, đường bao, tư thế và khe giữa vương miện. Giữ tám răng theo Top, xoay để chính giữa là khe. Hai hình nghiêng khác nhau ở cằm và gấu nên dùng chung một khối, lấy hai ảnh làm tham chiếu độ sâu.

Thay bản đứng trong thư mục kiểm tra 3A. Đối chiếu đầu và cuối bài vận động bằng dáng nghỉ của chính rig trong bộ nhớ. Chỉ dùng kết quả kiểm tra trước đó để xác nhận bài thử còn hợp lệ khi xuất riêng dáng đứng. Các mối ghép chìm có thể chồng lớp theo vùng được ghi trong báo cáo. Kiểm tra trực quan cả vùng tiếp xúc và bề mặt tự do trước khi duyệt.

### Cơ thể và mặt trong trang phục

Chủ dự án yêu cầu giữ dáng ngoài và hoàn thiện cơ thể trước khi duyệt. Lần đầu chỉ giữ mặt và hai bàn tay nên khi ẩn áo không còn thân và chân. Bản thay thế dùng hông, hai chân, giày và bàn tay của `figure` trong `retopo04/rest.blend`. Dựng lại bụng, thân trên, đầu, vai và hai tay vì phần thân trên gốc có khăn và áo liền lưới. Nối các vòng biên tại hông, vai và cổ tay. Chiếu chi tiết mặt đã chỉnh lên đầu. Giữ vương miện cùng lớp cơ thể khi ẩn áo.

Gấu váy nối mặt ngoài với lớp lót theo chu vi và chừa khoảng trống cho cả hai chân. Thân áo có hai lỗ tra tay. Mỗi ống tay có khoang từ viền cổ tay tới vai. Cho phép các lớp ép vào nhau ở vai, nách, cổ áo và mép khăn. Kiểm tra riêng kết nối của cơ thể, khoảng trống trong váy, lòng ống và hai đế giày. Bảy ảnh chỉ thấy bên ngoài nên dùng nguồn 04 và dáng mặc áo để suy ra phần bị che.

### Thử hạ tay và gập khuỷu trên dáng mới

Chủ dự án yêu cầu tiếp tục sửa tay áo rồi chuyển sang động tác tay. Lấy dáng buông theo Front làm mốc không xoay cho bộ điều khiển tay trong bản duyệt. Cách này giữ nguyên nếp khuỷu và hình dáng đã so với ảnh mỗi khi cánh tay hạ xuống. Master Rig toàn thân vẫn gắn ở T. Chưa thay bộ xương của các bài toàn thân 3A và 3B.

Hai chuỗi FK điều khiển bắp tay, cẳng tay, bàn tay và viền ống. Xương phụ ở khuỷu nhận nửa góc gập để phân bố độ cong trên cả cơ thể, lớp ngoài và lớp lót. Khăn đi theo vai ở mép ngoài. Nách và đầu tay được phép ép vào thân áo dưới khăn khi tay hạ xuống. Chuyển động ngoài tư thế ảnh là diễn giải phục vụ duyệt, gồm dang rồi hạ tay và gập ra trước rồi duỗi. Chỉ xuất xương biến dạng và kiểm tra lại cả hai pha sau khi nhập GLB.

### Chuyển toàn bộ 3A sang mẫu mới

Chủ dự án chọn chuyển đủ bảy bài 3A sau khi chỉnh bàn tay, tay áo và tà váy. Quyết định này thay phạm vi thử riêng cánh tay ở trên. Giữ lịch chuyển động, tên bài và mốc của `mobility.SECTIONS`. Dùng các tham số vận động chung để điều khiển theo trục khớp của dáng mới. Dáng buông trong Front là mốc nghỉ cho cả hai cảnh. Mẫu ngồi, rig T và bài 3B tiếp tục dùng cấu trúc đã duyệt của chúng.

- Hai ảnh bàn tay mới cho biết tỷ lệ ngón, đệm, móng, mô ngón cái và độ mở kẽ ngón. Dáng buông và hướng lòng bàn tay theo ảnh quân Hậu. Dựng lại từ cổ tay để từng vòng lưới có tọa độ dọc ngón và thuộc đúng ngón khi gập. Xương đốt dùng chính đường trục tạo hình.
- Ống tay và lớp lót dùng cùng đường nếp. Phần phủ vai, mép nách dịch theo góc nâng bắp tay. Các thành bên ở thái dương nối dọc mép để theo được chuyển động của đầu. Hai vạt có mép cong trả về mặt trong và nếp lật dưới mép trên thân váy.
- Chân dùng nghiệm hai đoạn, lấy vị trí mũi giày làm điểm tựa khi nhấc gót. Khoảng đưa chân ra trước và biên độ đẩy phần váy trước đã căn lại theo chiều sâu lòng váy. Tách ảnh hưởng lên gối và gấu để gấu giữ cao độ trên sàn.
- Chỉ thay các bản duyệt trong `validation/latest/queen-motion`. Lưới và cài đặt rig cùng đến từ `standing.py`. Ghi mã băm mã dựng bên cạnh nguồn 04 để phát hiện thay đổi khi yêu cầu xuất riêng bài tay. Chưa đưa lưới chi tiết vào game-ready.

## Cơ sở tham khảo

[Unity về kiểm tra rig](https://unity.com/glossary/rigging-in-animation) đề cập kiểm tra biến dạng và điều khiển trước sản xuất. [Animation Mentor về trọng lượng](https://www.animationmentor.com/blog/how-to-create-believable-weight-in-animation/) giải thích thời điểm dịch hông so với lúc nhấc chân. [Ví dụ về IK chân trên Epic Developer Community](https://dev.epicgames.com/community/learning/tutorials/KJ2BY/how-to-build-a-procedural-leg-ik-in-control-rig-in-unreal-engine-5-6) minh họa phối hợp vị trí chân và hông. [Hướng dẫn glTF của Blender](https://docs.blender.org/manual/en/latest/addons/import_export/scene_gltf2.html) mô tả lấy mẫu chuyển động và xuất xương biến dạng. Dự án dùng mặt phẳng cố định và kiểm tra lại trên Blender 5.3 cùng Three.js.

## Chốt hình thể ngày 20/12/2026

Chủ dự án chốt hình thể 3A hiện tại làm chuẩn cho [3B](017-queen-posture.md). Dùng tám lưới ở tư thế gốc theo thứ tự `standing.PARTS`. Với từng lưới, nối tọa độ đỉnh float32 rồi chỉ số đỉnh của các vòng mặt theo thứ tự Blender. SHA-256 của chuỗi byte là `1565ad793f97616da4883efccf4e59390253055c7599c081e55ef685e488f779`. Kiểm tra trước khi đặt tư thế và sau khi mở lại cảnh 3B. Dấu này xác định hình học gốc, không bao gồm trọng số, vật liệu hoặc chuyển động. Thay đổi hình thể cần được duyệt lại.
