# 4E · Kiểm tra mã dùng chung của Vua và Hậu

Ngày 22/12/2026 · `feat/king-4e` từ `0719d57`. Chủ dự án duyệt [4D](king-runtime.md), chốt Vua 20k và yêu cầu làm bước tiếp theo trong *tài liệu 2.md* §IV. Codex triển khai, kiểm thử và tự rà soát. Chủ dự án đã duyệt 4E tại `7e5c847` và mở 4F ngày 22/12/2026. Chưa có đánh giá độc lập. Chi phí dịch vụ ngoài bằng 0.

## Phạm vi và tiêu chí

Theo [ADR-028](../decisions/028-shared-pipeline.md), chỉ chia sẻ thao tác đã dùng trên cả hai quân. Hình thể, trọng số, điều khiển, điểm tì, đạo cụ và các bản xuất đã duyệt phải được bảo toàn. Bản dựng sai khóa phải dừng trước khi thay bản thử 20k. Giữ riêng dữ liệu từng nhân vật. Đối chiếu [đặc tả](../SPEC.md), *tài liệu.md* §9–11 và *tài liệu thêm.md* §10–12, §17.

Dùng Blender 5.3.0 `02f0899d78e3`, Chrome 159.0.8154.108 và Node 24.22.3 trên Windows. Nhật ký và bản dựng tạm ở `artifacts/king-4e/`, ảnh thử chuyển động Chrome của Vua ở `artifacts/king-4d/check-4e/`. Đây là đường dẫn cục bộ. Lệnh dựng chuẩn trong [README](../../README.md). Các lần chạy Blender đều có `-b --factory-startup --disable-autoexec --python-exit-code 1`.

## Kết quả dựng và kiểm tra

| Phép thử | Kết quả |
| --- | --- |
| Dựng lại hai rig từ `assets/characters/*/model.blend` trong bản sao tạm bằng `probe.py`, lưu rồi mở lại | Vua 63 xương biến dạng, sai số IK lớn nhất 0,001085 mm. GLB tĩnh trùng 4B. Hậu 62 xương biến dạng, 72 điều khiển, sai số IK lớn nhất 0,000798 mm. Khớp cả dấu xương và trọng số Front. Dáng ngồi có đủ ba điểm tì. |
| `runtime_king.py` và `check_king_motion.py` mức 20, hai luồng | GLB 2.373.180 byte, 1.056 khung, trùng [khóa 4D](../../assets/characters/king/runtime-4d.json). Nhập lại sai số lớn nhất 0,000103 mm. `contacts.json` trùng 4D. |
| `runtime_king.py` mức 12 và 16 trong thư mục tạm | Cả hai GLB và hai bảng `triangles.json` trùng từng byte với 4D. Chỉ dùng để đối chiếu. |
| `runtime_queen.py` mức 20, ba luồng | Khớp [khóa 3B.5](../../assets/characters/queen/runtime-3b5.json) trên 20.148 tam giác, ba GLB 908, 151, 197 khung và `normal.png`. |
| `grip_queen.py`, `gait_queen.py`, `lift_queen.py` mức 20, ba luồng | Dựng trong thư mục riêng từ model, kiểm tra nhập lại. Ba GLB trùng [khóa 3F](../../assets/characters/queen/studies.json). |
| `node web-preview/scripts/king-motion.mjs 20`, `node web-preview/scripts/king-runtime.mjs` và `node web-preview/tests/king-motion.mjs check-4e 20` | glTF Validator không có lỗi hay cảnh báo ở 20k. Trang động và trang thử tải giữ nguyên nội dung sau khi bổ sung kiểm tra khóa. Chrome chạy đủ 10 bài, không lỗi trang. |
| `python -m ruff check blender`, `python -m unittest discover -s blender/tests -v`, `npm.cmd --prefix web-preview test` | Ruff sạch. 19 kiểm thử Python và 6 kiểm thử Node đạt. Đã thử sai thứ tự đốt, sai độ dài kênh, lệch mức, hình thể, lưới, đạo cụ, thiếu tệp trong danh sách và GLB thay cùng báo cáo. |

Vua 20k gồm 20.000 tam giác nhân vật. Thanh kiếm 4.800, bao 3.200, ngai 12.000. Ở khung 437 và 633, hai tay chạm tay vịn, khoảng cách gần nhất tới tựa lưng 0,00458 mm và mặt ngồi 0,00410 mm. Đến khung 480, tay đã nhả, lưng và mặt ngồi đã tách. Cả 263 mẫu kiểm tra chân với áo đều không có giao cắt ngoài vùng được phép. Độ trượt chân lớn nhất 0,000023 mm. Khoảng cách lớn nhất của ngón tới chuôi trong ba mẫu giữ 970, 1000, 1020 dưới 0,00026 mm. Giữ tiếp xúc nén cục bộ ở tay vịn, mặt ngồi và chuôi theo [4C](king-motion.md).

## Đối chiếu trực quan

Đã mở các cảnh vừa lưu bằng Blender và xem GLB trong Chrome. So trực tiếp 40 cặp trước và sau trong bốn bảng `king-b.png`, `king-c.png`, `queen-b.png`, `queen-c.png` của lượt 4E. Chữ b chỉ Blender và c chỉ Chrome.

- **Vua** · `king/20/motion.blend` và `motion.glb`. So với `artifacts/king-4d/b20` và `c20`. Khung 437 nhìn trước, chéo 45°, hai bên và sau. Cận tay phải thấy cổ tay tựa sát, ngón rủ qua đầu tay vịn. Lưng áp tựa, phù điêu sau ngai giữ đường bao. Khung 480 nhìn ngang, cả khi ẩn áo, tay đã rời ghế và thân nghiêng về trước. Khung 1000 nhìn ngang và cận bàn tay, ngón giữ quanh chuôi, mép choàng dưới khuỷu và đường tà như bản duyệt. Chrome thử đứng và ngồi cả hai chiều ở 1× và 0,25×.
- **Hậu** · `queen/20.blend`, `20-seat.blend`, `20-arm.glb` và `20-seat.glb`. So với ảnh 3B.5 trong `validation/latest/queen-runtime`. Bài tay ở khung 0 chính diện, 32 chéo, 107 cận trước, hai bên và sau. Độ mở cổ tay áo, bàn tay, nếp dưới khuỷu và viền khăn giữ nguyên. Bài ngồi ở 0 và 196 chéo, 52 ngang, 92 sau. Tay trở lại đùi và tay vịn, không thấy thay đổi đường gấu hoặc vị trí ngai.
- So thêm dữ liệu điểm ảnh. Blender khớp 33/33 ảnh Vua và 17/17 ảnh Hậu. Chrome khớp 11/11 ảnh Hậu và 170/194 ảnh Vua. 24 ảnh Vua lệch tối đa 1/255 mỗi kênh. Không thấy khác biệt đường bao ở các cặp đã xem. Đây là kiểm tra hồi quy, các hạn chế về chi tiết ngón, viền vải và phù điêu khi giảm lưới ở [4D](king-runtime.md) vẫn còn.

## Sai khác đã điều tra

- Lượt đầu dùng tên thư mục tạm làm tên cảnh và hoạt ảnh Vua. Khóa SHA-256 chặn bản xuất. So tài liệu JSON trong GLB cho thấy khác đúng hai trường tên, phần nhị phân giống nhau. Giữ thư mục con `20`, chạy lại khớp khóa. Thử đưa số tam giác sai trong thư mục giả lập, tệp có trước vẫn nguyên vẹn.
- Trình xuất Blender cảnh báo về quan hệ cha của lưới khi tách khỏi armature trên bản sao. Đã kiểm tra liên kết trước lúc tách, số khớp GLB, nhập lại, chạy Validator và đối chiếu trong Chrome.
- Sau khi tách hàm trong `standing.py`, trình xem Hậu từ chối danh mục và báo cáo cũ do dấu mã nguồn thay đổi. Đã chạy `rig_queen.py -- --catalog`, `motion_queen.py`, `export_motion.py`, `posture_queen.py` và `export_motion.py -- --posture` với một luồng. Cả ba GLB tĩnh và ba GLB chuyển động Master 3A–3B đều giữ nguyên SHA-256.

## Kết luận và giới hạn

Sau khi xuất lại, `rig_queen.py -- --check-sync`, `rig_queen.py -- --check-studies` và `npm.cmd --prefix web-preview run queen:check` đều thành công. Nhật ký từ `reg0.log` đến `reg6.log` trong lượt 4E. Đã kiểm tra sáu cảnh 3C–3E ở cả Master và 20k. Trong ba bài này chỉ dựng lại mức 20k, dùng các bản Master đã duyệt để đối chiếu.

Đã đạt các kiểm tra kỹ thuật của 4E. Chưa chạy lại 44 cấu hình hiệu năng hoặc dựng sạch toàn bộ hai nhân vật trong lượt này. Không thay nguồn, không phát hành game-ready. Xem tiếp [tổng kiểm tra 4F](king-closure.md).
