# Bàn giao phần nền · 19/12/2026

Báo cáo sau mô tả nền lịch sử 04. Đầu ra Hậu hiện hành theo [báo cáo đồng bộ Front](queen-master.md).

Chủ dự án chốt phạm vi theo [ADR-011](../decisions/011-foundation.md). Codex thực hiện kỹ thuật, kiểm toán, dựng, kiểm thử và tự rà soát. Một lượt rà soát độc lập bằng Codex kiểm tra đầu vào, Blender và GLB. Đã bổ sung mã băm cấu hình ngai, chuyển kiểm tra mốc về mô-đun Hậu và chỉ thay model sau khi kiểm tra đủ ba tư thế. Chưa có phê duyệt mỹ thuật hoặc phát hành. Dùng công cụ cục bộ, không dùng credit nhà cung cấp.

## Hồ sơ nguồn

| Tài liệu trong Downloads | SHA-256 | Áp dụng |
|---|---|---|
| tài liệu.md | `271efc346929c2b143188f2a31d91d68c9cee01f5fd457121acbde75d3100a56` | §2, §5–7 và §9–11 về rig, bàn tay, trang phục, tái sử dụng và QA |
| tài liệu thêm.md | `eb13c263836a9162a4fd24508482f4ae9ec61d1814f93a8fc58d9e4ea39fcade` | §1–5 phân lớp, §6–12 kiến trúc, §13–15 mốc này, §16–20 lộ trình |

Nguồn M3B, Hậu 04 và Rig 05 do chủ dự án cung cấp tại kho cũ. Giữ hồ sơ gốc và quyền phân phối ở đó. Xem [kiểm toán](audit.md). Tham khảo [GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html) khi giải phóng texture và [Khronos glTF Validator](https://github.com/KhronosGroup/glTF-Validator) cho kiểm tra bản xuất.

## Kết quả cục bộ

Chạy theo [README](../../README.md) trên Windows, Blender 5.3.0 build 02f0899d78e3, Python 3.14.2 ngoài Blender, Node 24.22.3, npm 11.19.1, Three.js 0.187.0, Vite 7.3.8, Playwright Core 1.65.2, Chrome 159.0.8154.108. Không dùng add-on tùy chọn. Lệnh npm ci dùng thêm `--prefer-offline`.

| Bản tĩnh | Tam giác | Byte GLB | SHA-256 |
|---|---:|---:|---|
| Đứng | 43.047 | 4.369.632 | `669d48dbb7eea23fdec1ba494194f4a2ca74a0b4cfc68f3c0b134fe37ff828a5` |
| Ngồi cùng ngai | 49.947 | 5.206.428 | `92b90ab0ecd5af654466a89c4ef13c61a5263e1529a9719cfe84caea78cbf70f` |
| Gập khớp | 43.047 | 4.367.832 | `5bc3053d583cda2336e18759590961317de3f389eb4a25820572b3a82ee59c80` |

- Python kiểm tra mã băm, tệp hỏng, thiếu nguồn và từ chối đọc kết quả cũ. Blender đo 25 cảnh nguồn. Hậu 04 giữ biên hở váy và hai tay áo lần lượt 200, 130, 133 cạnh. Thân và ngai kín theo kiểm tra số mặt trên cạnh. Không phát hiện tam giác giao giữa các lớp hoặc tự giao giữa các mặt không chung đỉnh. Sai số vị trí góc tam giác sau nhập lại bằng 0 mm, UV trong 0,000001. Xem `validation/latest/queen.json` để tra mã băm model, cấu hình và texture.
- Lỗi ban đầu gồm mốc ẩn trả tọa độ thế giới bằng 0, đường dẫn ảnh Windows và cảnh thư viện của ngai. Đã đọc vị trí cục bộ cho mốc không có cha, lưu lại đường dẫn tương đối và mở lại hai BLEND độc lập. Đã thử dựng với thư mục kết quả cũ tách ra. Xuất đa luồng cho sai khác vài byte ở TANGENT, hai lần liên tiếp với `-t 1` trùng cả ba GLB. Không cam kết BLEND trùng từng byte trên các máy khác nhau.
- glTF Validator 2.0.0-dev.3.10 báo 0 lỗi, 0 cảnh báo. Hai ghi chú NODE_EMPTY ở bản ngồi là Grip_L và Grip_R. Đối chiếu 13 lượt ảnh normal map nhúng, gồm năm ảnh riêng. Hai bài Node kiểm tra các trường hợp dữ liệu sai, đường dẫn không an toàn, tệp bị cắt và sai cha của điểm cầm.
- Chrome thử sáu góc, ba mẫu, xoay, đặt lại, bật tắt lớp và vật liệu, phục hồi sau lỗi 404. Kiểm tra 1280×840, 960×720, 390×844. Ảnh trong `validation/latest/browser/`, log tại `result.json`. WebGL2 không mất ngữ cảnh. Vite cảnh báo gói JavaScript khoảng 653 kB sau thu gọn. Chưa đo ngân sách game.
- Xem ảnh Cycles `queen-0.png`, `queen-135.png` và các ảnh Chrome. Đã chỉnh khung góc ¾ để thấy đế. Nét xoắn trên ngai, vương miện và nếp váy còn rõ. Ảnh nghiêng cho thấy khe vai, phần ống tay gập và bàn tay chưa tựa sát đùi. Bề ngang ngồi 43,035 mm, hẹp hơn M3B 1,544 mm ở mẫu 04. Không kéo giãn để bù.

**Kết luận** — Đạt mốc kiểm tra mô hình tĩnh. Chưa dùng trong game. Chưa thử biến dạng liên tục, tiếp xúc tay khi nắm, tốc độ chậm, va chạm khi đi, retarget lên Vua hoặc benchmark so với Rig 05. Không có animation mới, video chuyển động hay kết quả thử nghiệm Master Rig.
