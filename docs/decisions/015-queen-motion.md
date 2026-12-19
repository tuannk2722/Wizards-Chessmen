# ADR-015 · Bài kiểm tra vận động liên tục của Hậu

Chủ dự án duyệt [mốc trước](014-queen-support.md) và mở 3A theo *tài liệu.md* §10–11, *tài liệu thêm.md* §15–16. Git lưu mã dựng đã duyệt ở `32a5fd6`. Các tệp Blender lớn được quản lý riêng như quy ước của dự án.

- Giữ T làm tư thế gắn. Dáng đứng thả lỏng là điểm bắt đầu và kết thúc của từng bài. Chỉnh tay áo, váy, IK chân và ngón tay qua các điều khiển có sẵn. Không sửa hình học theo khung hình.
- Dùng keyframe để kiểm tra biên độ vận động trước khi chọn nguồn chuyển động sản xuất. Di chuyển hông về chân trụ trước khi nhấc chân. Khi hạ trọng tâm, gối đi về phía trước, gấu áo giữ cao độ và chân trụ giữ chỗ.
- Ghi bài kiểm tra và dáng đứng trong thư mục QA. Khi xuất, chỉ lấy xương biến dạng và chuyển động đã lấy mẫu. Giữ QueenRoot trên bộ xương, đặt các lưới có skin ở gốc cảnh glTF để tránh phụ thuộc phép biến đổi cha. Đối chiếu với Blender sau khi nhập lại.
- Chỉ dùng cách xuất này khi các hiệu chỉnh hình dạng đều đang tắt. Bài đứng lên sau này cần kiểm tra riêng việc chuyển nếp ngồi và độ ép tay áo. Chưa đưa bài kiểm tra vào thư viện clip sản xuất.

## Cơ sở tham khảo

[Unity về kiểm tra rig](https://unity.com/glossary/rigging-in-animation) đề cập kiểm tra biến dạng và điều khiển trước sản xuất. [Animation Mentor về trọng lượng](https://www.animationmentor.com/blog/how-to-create-believable-weight-in-animation/) giải thích thời điểm dịch hông so với lúc nhấc chân. [Ví dụ về IK chân trên Epic Developer Community](https://dev.epicgames.com/community/learning/tutorials/KJ2BY/how-to-build-a-procedural-leg-ik-in-control-rig-in-unreal-engine-5-6) minh họa phối hợp vị trí chân và hông. [Hướng dẫn glTF của Blender](https://docs.blender.org/manual/en/latest/addons/import_export/scene_gltf2.html) mô tả lấy mẫu chuyển động và xuất xương biến dạng. Dự án dùng mặt phẳng cố định và kiểm tra lại trên Blender 5.3 cùng Three.js.
