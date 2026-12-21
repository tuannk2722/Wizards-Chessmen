# Vua 4B · Master Rig

Ngày 21/12/2026 · `feat/king-4b` từ `4fde38e` · **Chủ dự án đã duyệt 4B và mở 4C.** Xem [ADR-024](../decisions/024-king-master.md), [4A đã duyệt](king-form.md), [đặc tả](../SPEC.md) và [cách dựng, mở và sử dụng](../../README.md).

## Phạm vi và trách nhiệm

Chủ dự án đã duyệt lượt 6 của hình thể đứng, yêu cầu tiếp tục theo *tài liệu 2.md* §IV, VI. Codex thực hiện, kiểm thử và tự rà soát. Chưa có đánh giá độc lập. Dùng công cụ cục bộ, không mua tài sản hoặc dịch vụ. Chỉ kiểm tra tư thế tĩnh trong 4B. Chưa mở bài chuyển động 4C.

## Phần dùng lại và phần riêng

| Thành phần | Kết quả |
|---|---|
| Khung điều khiển | Dùng chung `Layout`, `switch_limb`, `pipeline/rigging/master.py`, `skin` và `pipeline/validation/limbs.py`. Hậu giữ thông số cũ. Vua dùng gót Y 6 mm, cực gối 32 mm và cực khuỷu 28 mm |
| Cơ thể | Hệ `Root/Pelvis/Spine/Chest/Neck/Head`, hai chuỗi tay chân, vai, hỗ trợ khuỷu và 30 đốt ngón. Vua dùng vị trí riêng, khớp hông X ±4,25 mm, vai X ±10,9 mm. Ở Z 7 mm chân trái trải từ X 2,63 đến 7,81 mm. Chọn mốc R2 tại X 5,22 mm thay cho Guide tại 9,12 mm |
| Bàn tay | Đi theo cổ tay đã giải. Dùng mốc R4 và hướng đốt kề nhau. Cùng thuộc tính Grip, Oppose, Spread, các ngón và kênh FK. Thử xoay riêng từng đốt 0,1 radian và kiểm tra đầu cuối dịch chuyển |
| Trang phục | `Cuff` theo cẳng tay, `Mantle` theo vai, `Cloak_L/R` theo cánh tay, `CloakBack` theo ngực. Tà dùng SkirtKnee và SkirtHem với hai phụ trợ RobeKnee. Đai theo hông. Tóc râu và vương miện theo đầu |
| Đạo cụ | Bốn mốc Palm_L, Palm_R, Belt_L và Seat trong `COL_Attachments`. `rig.json` ghi sáu phép căn riêng cho chuôi kiếm, miệng và tay cầm bao, mặt ghế và hai tay nắm ngai. Chọn tay phải cho kiếm theo đích ngồi M3B. Tay trái và hông trái là mốc thử cho bao. Mỗi phép căn chỉ trùng một mốc, chưa ràng buộc đồng thời, chưa chốt góc cầm hoặc gắn vật vào người |

## Kiểm tra trên máy

Windows, Blender 5.3.0 `02f0899d78e3`, Python 3.14.2, Node 24.22.3, Three.js 0.187.0, Vite 7.3.8, Chrome 159.0.8154.108. Chạy các lệnh 4B trong README với tên lượt `release`. Cảnh `assets/characters/king/rig.blend` mở ở Pose Mode. Xem GLB trong `validation/latest/king-4b/index.html`, dữ liệu đo trong `rig.json`, kiểm định trong `validator.json`.

- 63 xương biến dạng, 73 điều khiển. Mỗi đỉnh thuộc 1–4 nhóm xương biến dạng, tổng trọng số trong 0,00001 so với 1. Kiểm tra driver, ràng buộc, giữ quan hệ cổ tay với ngón và cẳng tay với cổ tay áo khi giải IK. Không có action trên rig.
- Lưới và thứ tự góc mặt 4A khóa bằng SHA-256 `974df7faee013c3b1524426d1d5b0fababf185a474c7dee7487b765f5f5fe306`. Mở lại BLEND kiểm tra khóa. Sai số lớn nhất sau trả về dáng gốc 0,000107 mm khi làm tròn lên.
- Thử cả hai tay và chân ở 0%, 30%, 60%, 100% quãng dịch đích. Cổ tay đi vào 4 mm, ra trước 5 mm và lên 1 mm. Cổ chân ra trước 3 mm, lên 4 mm. Tại đích, sai số tay trái/phải 0,000108 và 0,000067 mm, chân trái/phải 0,001080 và 0,001084 mm. Khi hạ hông 0,6 mm với hai chân trụ, sai số khớp cổ chân dưới 0,000109 mm. Đây là kiểm tra vị trí khớp, chưa đo trượt trong chuyển động.
- Kiểm tra từng góc tam giác **trực tiếp** trong GLB 4A và 4B, chín lưới có cùng tọa độ. Khi nhập lại, Blender tạo hình cầu điều khiển phụ nên đã đặt `disable_bone_shape=True` để bỏ ký hiệu này. Sai số lớn nhất sau khi phục dựng skin là 0,000128 mm, vượt ngưỡng 0,0001 mm của lưới tĩnh. Dùng ngưỡng rig 0,001 mm riêng cho bản có xương, giữ ngưỡng cũ cho lưới tĩnh.
- Khi xuất, Blender cảnh báo tìm armature theo tên vì bản sao xuất tách cha lưới theo cách của Hậu. Cảnh có một armature. Kiểm tra GLB có một skin, chín lưới, đúng các quan hệ cha con và không có clip. glTF Validator trả 0 lỗi và 0 cảnh báo. Chrome phát lại năm trạng thái từ ma trận Blender, sai lệch khung bao từng lớp dưới 0,000052 mm. Thử bật xương, ẩn lớp, đặt lại, màn hình 926 × 790 và 390 × 844. Không ghi nhận lỗi trang hay yêu cầu mạng thất bại. Chưa thử điện thoại thật.
- Chạy `python -m ruff check blender`, `python -m unittest discover -s blender/tests -v` (11/11), `rig_queen.py -- --check-sync`, `rig_queen.py -- --check-studies`, `npm.cmd --prefix web-preview run queen:check` và 76 góc 4A ở lượt `rig-regression`. Dựng lại điều khiển Hậu trong bộ nhớ, đối chiếu khóa xương, trọng số và đích IK. Không thay dữ liệu khóa. Nhật ký ở `artifacts/king-4b/`.

Dựng lại độc lập trong `artifacts/king-4b-clean2/` bằng mã Blender và đầu vào sản xuất 4A. Hai bản `king.glb` có cùng SHA-256 `ae5cb2aeac98eb2bde0aa9f5d604913ca078764a7ee4ea2fa4351bd6246e9feb`. Mã SHA-256 của `rig.blend` bàn giao là `a83e9e13a6fd4d58ecee9c6235e777db91e15690a8ede1ccef0292c330637664`.

## Kiểm tra hình ảnh

Mở BLEND và GLB khung 1, không chạy clip. Lượt cuối có 96 ảnh Blender ở `artifacts/king-4b-release/` và 56 ảnh Chrome ở `artifacts/king-4b-web/release/`. Trong Blender, mỗi tư thế có tám hướng cách nhau 45°, bốn hướng khi chỉ hiện cơ thể, dưới gấu 20° và dưới đáy. Xem thêm hai tay ±20°, hai lòng tay ∓55°, hai ống tay ±66° và chân 20°. Trong Chrome xem đủ tám góc nghỉ, mặt, đáy, gấu, lòng tay áo, cơ thể riêng bốn phía và các góc theo từng tư thế. Đối chiếu `arms` ở 0°, 45°, 90°, 180°, 270° và 315°, `IK_Hand_L` ở 0°, 45° và 90°, `IK_Foot_R` ở 0° và 270°, `support` ở 0°, 90° và 180°.

- `rest` giữ viền choàng hạ theo bắp tay và hai đế chạm đất. `IK_Hand_L` đổi hướng cánh tay trái, mép choàng trên tì tay áo, đầu cổ tay áo đi theo cẳng tay. Vùng sau khuỷu còn độ mở. Không thấy vai xuyên ra ngoài ở các góc đã xem.
- `arms` gập khuỷu 24°, xoay cổ tay 6°, Grip 0,32, Oppose 0,25 và Spread 0,12. Ảnh `arms-handL` và `arms-handR` trong `king-4b-final` cho thấy vệt ở gốc ngón cái. Làm mượt theo cạnh ở `king-4b-verified` sinh chấm tối. Bỏ cách đó, giảm ảnh hưởng về lòng bàn tay và dùng mặt phẳng qua từng khớp. Ở lượt cuối, hai gốc ngón cái đã liền, không còn dải chấm tối. Khe ngón còn phân biệt được khi co nhẹ. Ảnh `arms-cuffL` và `arms-cuffR` cho thấy vành ống tay có độ dày, còn khoảng trống quanh cổ tay.
- `IK_Foot_R` góc trước và 270° ở `king-4b-before` và Chrome `draft` cho thấy gối phải lộ ra mặt trước áo. Tà bản đầu có xương đỡ phồng rộng quá mức. Giảm mức theo gối từ 0,78 xuống 0,54. Tà đi theo gối, còn độ phồng nhìn nghiêng. `support` giữ hai đế dưới gấu. Phép thử BVH giữa thân và tà không phát hiện giao ở cả năm tư thế.

Kiểm tra trên không bao quát mọi góc khớp hoặc mọi giao mặt giữa các lớp. Chưa kết luận về nắm chặt, xoay người, ngồi, bước đi, áp lực vải theo thời gian hay tiếp xúc với ngai và kiếm. Chủ dự án đã duyệt với các giới hạn này.

Sau khi duyệt, đã đối chiếu và dọn năm bản sao trùng SHA-256 trong hai thư mục dựng sạch 4B ở `artifacts/`. Giữ nhật ký, ảnh, GLB khác phiên bản và tệp rig có mã riêng. Đầu vào và bản bàn giao vẫn ở nguyên vị trí. Mốc kế tiếp xem [4C](king-motion.md).
