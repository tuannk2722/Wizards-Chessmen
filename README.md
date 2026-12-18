# Wizard’s Chessmen

Xưởng dựng quân cờ chạm cổ bằng Blender và trình xem Three.js. Mốc hiện tại gồm kho nguồn sáu quân và Hậu ở ba tư thế tĩnh. Xem [kiến trúc](docs/SPEC.md), [kiểm toán](docs/validation/audit.md) và [kết quả kiểm tra](docs/validation/foundation.md).

## Mở bản có sẵn

- Mở `assets/characters/queen/model.blend` để xem thân đứng, váy và hai ống tay. Bật `COL_Anatomy` và hiển thị Extras để xem 54 mốc. Mở `assets/props/throne/model.blend` để xem ngai và hai điểm cầm.
- Từ thư mục gốc chạy `npm.cmd --prefix web-preview run preview` rồi mở địa chỉ cục bộ Vite in ra. Dùng `run dev` khi sửa mã. Máy này đã có bản build.
- Chọn Ngồi, Đứng hoặc Gập khớp. Kéo chuột trái để xoay, cuộn để thu phóng, kéo chuột phải để dịch. Tắt từng lớp và Nét chạm để so bề mặt. Đế, ánh sáng và màu ngà ấm chỉ dùng cho phòng xem.

## Dựng lại trên Windows

Yêu cầu Blender 5.3.0 trên PATH, Python 3.11+, Node 24, npm 11 và Chrome. Chạy PowerShell từ gốc, dừng khi một lệnh trả mã khác 0. Nếu Chrome nằm ngoài đường dẫn chuẩn, đặt `$env:CHROME_PATH` tới chrome.exe.

Git lưu mã và bảng kê. Khi chuyển máy, mang theo `assets/masters` và `assets/originals` hoặc nhập một lần từ kho cũ còn nguyên. Lệnh nhập kiểm tra đủ 55 tệp M3B và 5 tệp Hậu, từ chối ghi đè nếu đích khác mã băm. Có thể bỏ qua bước này nếu đã có 36 tệp cục bộ.

~~~powershell
python blender/tools/import_sources.py "D:\Wizard's Chess"
~~~

Chạy tuần tự để kiểm tra nguồn, dựng lại, xuất, đối chiếu và xem.

~~~powershell
python -m unittest discover -s blender/tests -v
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/audit.py
blender -b -t 1 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/build.py -- queen
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/render.py -- queen
npm.cmd --prefix web-preview ci --ignore-scripts --no-fund
npm.cmd --prefix web-preview run build
npm.cmd --prefix web-preview test
npm.cmd --prefix web-preview run smoke
npm.cmd --prefix web-preview run preview
~~~

Dùng `-t 1` khi xuất để ổn định dữ liệu tiếp tuyến. Lệnh build Blender tạo lại hai `model.blend`, giữ một bản trước ở `model.blend1`. Lưu chỉnh sửa thủ công sang tệp khác trước khi dựng lại. Khi đổi nguồn chủ động, cập nhật bảng kê sau duyệt và quản lý texture mới riêng. Không chỉnh tệp trong `web-preview/public` hoặc `dist`.

Có thể dọn `validation` rồi chạy lại mà không cần kho cũ. Kiểm tra `validation/latest/audit.json`, `queen.json`, `validator.json`, ảnh Cycles và `browser/`. Nếu thiếu model, chạy lại lệnh Blender. Nếu SHA-256 sai, khôi phục đúng tệp từ bản lưu. [Cài lại các skill](.agents/README.md).
