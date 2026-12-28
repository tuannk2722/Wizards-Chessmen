# ADR-053 · Xe d4 làm mốc cho phòng tỷ lệ

Ngày 29/12/2026, chủ dự án duyệt [hình thể và tư thế nghỉ phòng thủ của Xe d4](../validation/scale-rook.md), yêu cầu chốt và áp dụng đồng nhất. Kết thúc D theo §6.3 và §12 của kế hoạch. Phạm vi VIS-02, 04, 06 và phần tĩnh ASSET-03, 06–07.

## Quyết định

Phòng tỷ lệ dùng [khóa Xe d4](../../assets/characters/rook/scale.json), [Tượng c4](052-scale-bishop.md) và [Mã b7](051-scale-knight.md) ở 100% trên ô 70 mm. Hai phe dùng chung hình học. Giữ sáu phần của Xe, tay trái ôm khiên, tay phải giữ kiếm, cạnh sắc hướng về trước. Giữ cảnh Blender, GLB và hồ sơ xuất tại `artifacts/scale-review/d4/`. Nguồn M3B và các khóa trước giữ nguyên.

Dựng lại từ nguồn có thể thay đổi lưới sau giảm chi tiết. [Lệnh kế thừa](../../README.md#scale-rook) sao chép nguyên tệp đã duyệt và đối chiếu SHA-256. Phòng 3D và công cụ đo dùng cùng GLB. Giữ đối chứng M3.3C–D r1. Kiểm ba phòng bằng `--verify`, thử kế thừa trong thư mục mới, mở lại trong Blender và Chrome.

## Giới hạn

D4 thay thế các bản thử Xe ở D. Đây là mẫu tĩnh chưa có rig hay clip. Khi làm chuyển động cần kiểm lại nếp vai, khuỷu, đai khiên và tiếp xúc hai bàn tay. Số đo trong khóa dùng để phát hiện sai lệch khi kế thừa. E quyết định kích thước chính thức của sáu quân. F đồng bộ kỹ thuật và nghiệm thu trong ván. Chờ chủ dự án mở mốc tiếp theo.
