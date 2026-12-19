# Wizard’s Chessmen

Xưởng dựng quân cờ chạm cổ bằng Blender và trình xem Three.js. Mốc hiện tại gồm kho nguồn sáu quân, các mẫu Hậu tĩnh, so sánh T-Pose với A-Pose và [Master Rig Hậu trên nền T đã sửa](docs/validation/queen-master.md). Xem [kiến trúc](docs/SPEC.md), [kiểm toán](docs/validation/audit.md) và [kết quả kiểm tra nền](docs/validation/foundation.md).

## Mở bản có sẵn

- Mở [bản thử 3B](validation/latest/queen-posture/index.html) trong Chrome và nhấn **Phát** để xem Hậu đứng lên, bước ra, lùi về và ngồi xuống. Chọn góc **Trái** và bỏ chọn **Trang phục** để xem chân trụ. Xem [báo cáo](docs/validation/queen-posture.md).
- Mở `validation/latest/queen-motion/index.html` trong Chrome để xem [bài vận động 3A](docs/validation/queen-motion.md). Chọn từng nhóm khớp, nhấn **Phát**, thử tốc độ chậm và bỏ chọn **Trang phục** để xem chân. Mở `standing.blend` hoặc `motion.blend` trong cùng thư mục để chỉnh bản thử trong Blender.
- Mở `assets/characters/queen/seated.blend` để chỉnh dáng ngồi cùng ngai. Tay phải của Hậu tựa trên đùi và tay trái buông qua tay vịn. Mở `validation/latest/queen-rig/seated.html` trong Chrome để xoay bản tĩnh và bật tắt tay áo.
- Mở `assets/characters/queen/rig.blend` để điều khiển Hậu trong Pose Mode. Xem [cách sử dụng và giới hạn](docs/validation/queen-master.md).
- Mở `assets/characters/queen/model.blend` để xem thân đứng, váy và hai ống tay. Bật `COL_Anatomy` và hiển thị Extras để xem 54 mốc. Mở `assets/props/throne/model.blend` để xem ngai và hai điểm cầm.
- Từ thư mục gốc chạy `npm.cmd --prefix web-preview run preview` rồi mở địa chỉ cục bộ Vite in ra. Dùng `run dev` khi sửa mã. Máy này đã có bản build.
- Chọn Ngồi, T-Pose hoặc Gập khớp. Kéo chuột trái để xoay, cuộn để thu phóng, kéo chuột phải để dịch. Tắt từng lớp và Nét chạm để so bề mặt. Đế, ánh sáng và màu ngà ấm chỉ dùng cho phòng xem.
- Mở trực tiếp `validation/latest/queen-bind/index.html` trong Chrome để so hai tư thế gắn xương và từng bài biến dạng. Chọn **Đứng hạ tay** hoặc **Ngồi thử**, bấm **Cận vai** để xem đường ráp. Hai tệp Blender thử nằm cùng thư mục.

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
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/render.py -- throne
npm.cmd --prefix web-preview ci --ignore-scripts --no-fund
npm.cmd --prefix web-preview run build
npm.cmd --prefix web-preview test
npm.cmd --prefix web-preview run smoke
npm.cmd --prefix web-preview run preview
~~~

Dùng `-t 1` khi xuất để ổn định dữ liệu tiếp tuyến. Lệnh build Blender tạo lại hai `model.blend`, giữ một bản trước ở `model.blend1`. Lưu chỉnh sửa thủ công sang tệp khác trước khi dựng lại. Khi đổi nguồn chủ động, cập nhật bảng kê sau duyệt và quản lý texture mới riêng. Không chỉnh tệp trong `web-preview/public` hoặc `dist`.

Có thể dọn `validation` rồi chạy lại mà không cần kho cũ. Kiểm tra `validation/latest/audit.json`, `queen.json`, `validator.json`, ảnh Cycles và `browser/`. Nếu thiếu model, chạy lại lệnh Blender. Nếu SHA-256 sai, khôi phục đúng tệp từ bản lưu. [Cài lại các skill](.agents/README.md).

## Thử tư thế gắn xương Hậu

Sau khi có model và đã cài thư viện web, chạy từ gốc. Lệnh thử ghi lại các tệp trong `validation/latest/queen-bind`. Trang HTML gói sẵn hai GLB và Three.js, có thể xem ngoại tuyến.

~~~powershell
blender -b -t 1 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/study_queen.py
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/render.py -- queen --study T
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/render.py -- queen --study A
npm.cmd --prefix web-preview run study
npm.cmd --prefix web-preview run study:smoke
~~~

## Dựng lại Master Rig Hậu

Chạy sau khi đã dựng model Hậu và ngai. Không cần dựng hai bản thử trước. Lệnh đầu kiểm tra lại cả `rig.blend` và `seated.blend` trước khi thay, giữ bản trước cùng tên với đuôi `.blend1`. Các lệnh tiếp theo ghi ảnh, GLB tĩnh và trang xem ngoại tuyến vào `validation/latest/queen-rig`.

~~~powershell
blender -b -t 1 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/rig_queen.py
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/render.py -- queen --master
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/render.py -- queen --support
blender -b -t 1 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/preview_support.py
npm.cmd --prefix web-preview run support:smoke
~~~

## Kiểm tra vận động 3A

Dùng Master Rig đã dựng và các thư viện web đã cài. Chạy từ gốc theo thứ tự, dừng nếu có lỗi. Các lệnh ghi lại thư mục thử nghiệm `validation/latest/queen-motion`. Lưu chỉnh sửa thủ công ở nơi khác trước khi chạy lại.

~~~powershell
blender -b -t 1 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/motion_queen.py
blender -b -t 1 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/export_motion.py
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/render.py -- queen --motion
npm.cmd --prefix web-preview run motion:smoke
~~~

## Đứng lên và ngồi xuống · 3B

Dựng lại model Hậu và ngai, sau đó chạy bước dựng Master Rig nếu còn dùng bản trước ADR-016. Dùng thư viện web đã cài. Chạy từ gốc, dừng khi có lỗi. Các lệnh dưới đây ghi lại bài thử trong `validation/latest/queen-posture`. Giữ bản chỉnh tay ở nơi khác.

~~~powershell
blender -b -t 1 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/posture_queen.py
blender -b -t 1 --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/export_motion.py -- --posture
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/render.py -- queen --posture
npm.cmd --prefix web-preview run posture:smoke
~~~
