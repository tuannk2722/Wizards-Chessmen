# ADR-018 · Thử chi phí hiển thị Hậu trước 3C

Ngày 20/12/2026, chủ dự án mở 3B.5 sau khi đồng bộ Front. Áp dụng SPEC gốc §10 và ADR-008, *tài liệu thêm.md* §10–16 và *tài liệu.md* §5–7, §10–11. Mục tiêu là tìm mức hiển thị chịu được toàn bàn trên Windows và Chrome với GPU tích hợp. Chưa mở 3C hay phát hành game-ready.

## Kết luận ngày 20/12/2026

Chủ dự án duyệt bản 20k có normal map làm chuẩn hiển thị cho giai đoạn kế tiếp và yêu cầu đóng 3B.5. Chọn mặc định Vừa trong trình xem theo phép đo trên máy phát triển. Giữ các mức khác để kiểm tra. Việc duyệt này không bao gồm phát hành game-ready, tự động đổi LOD hay mở 3C.

[Hồ sơ khóa](../../assets/characters/queen/runtime-3b5.json) lưu trong Git. Dựng lại bằng nguồn hiện hành, xác nhận dấu Front, tám số tam giác và SHA-256 của ba GLB cùng normal map trong thư mục tạm trước khi thay kết quả 20k. Không khóa byte BLEND vì đường dẫn và thông tin lưu tệp thay đổi. Nếu có sai lệch, đối chiếu phiên bản công cụ và nguồn rồi xem lại khác biệt. Chỉ thay chuẩn khi có quyết định duyệt lại. Không dùng GLB hoặc BLEND trong validation để sản xuất.

## Phạm vi thử ban đầu

- Giữ nguồn 04, hình thể Front, Master Rig, ngai, 3A và 3B nguyên vẹn. Tạo ba lưới thử khoảng 10, 20 và 40 nghìn tam giác cho Hậu, sai số ngân sách 2%. Ngai cố định 6.900 tam giác tính riêng. Kiểm tra hình học Front trước khi lấy mẫu. Các tệp lớn chỉ nằm trong `validation/latest/queen-runtime`.
- Giảm lưới thân, khăn và vương miện trong tư thế gắn xương. Dùng tiết diện gốc của áo, váy và tà để giữ đủ hai mặt, nếp cuộn, miệng tay và khoảng trống dưới gấu. Áp dụng lại trường trọng số gốc và hiệu chỉnh chung. Giữ bốn ảnh hưởng mỗi đỉnh tối đa. Không chỉnh điểm theo clip.
- Thử atlas UV 1K và bake pháp tuyến tiếp tuyến trên 20k, từng lớp riêng từ Master. Đây là phép thử khôi phục chạm khắc. Cần duyệt đường nối và mật độ texel trước khi chọn UV phát hành.
- Đối chiếu dữ liệu sau nhập lại Blender và giá trị kênh trong GLB với bài gốc. Các GLB cũ chỉ làm đối chứng QA. Kiểm tra ngồi, đứng, bước, tay và điểm tì. Ghi mọi cảnh báo ngoài vùng cho phép, kể cả khi lỗi bị lớp áo che. Xem ảnh hai môi trường cùng tư thế và xem chuyển tiếp.
- Dùng lưới tĩnh từ năm quân M3B để thử tải. Chia sẻ hình học và dùng instancing theo loại. Mã phản ứng như vật rắn, mảnh vỡ tái sử dụng. Thử thay Hậu nghỉ bằng dáng tĩnh ở khung 0. Không sửa luật cờ, thêm đòn đánh hoặc tự chốt ngưỡng LOD.
- Đo thời gian khung p50, p95, cực đại, FPS, tải cục bộ, CPU gửi lệnh, GPU khi có bộ đếm, bộ nhớ JS và tài nguyên WebGL. So sánh Hậu đơn, Hậu và Mã, 32 quân, bóng và hậu xử lý. Mốc máy yếu là p95 ≤ 33,3 ms. Mục tiêu cao hơn là 60 FPS. Không ngoại suy từ máy phát triển sang thiết bị chưa đo.

## Điều kiện bàn giao

Có lệnh dựng lại, số liệu, ảnh Blender và Chrome, lỗi còn mở và đề nghị lựa chọn trong [báo cáo](../validation/queen-runtime.md). Kết quả thử tải độc lập với duyệt mỹ thuật. Chỉ chủ dự án có quyền chốt lưới, mở 3C và cho phép phát hành.
