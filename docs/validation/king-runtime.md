# Vua 4D · Hình học và chi phí hai rig

> Sau 5E · [Thử normal map 20k và đo lại chi phí hậu xử lý, quân nghỉ](step0.md). Giữ nguyên kết quả lịch sử bên dưới.

Ngày 22/12/2026 · `feat/king-4d` từ `44a8405`. Chủ dự án duyệt [4C](king-motion.md) và mở bước kế tiếp trong *tài liệu 2.md*. [ADR-027](../decisions/027-king-runtime.md) ghi phạm vi và phương pháp. Codex triển khai, thử và tự rà soát tại máy cục bộ. Chưa có đánh giá độc lập. Không dùng dịch vụ trả phí.

**Ngày 22/12/2026, chủ dự án duyệt 4D tại `0719d57`, chọn Vua 20k và mở 4E.** [Hồ sơ khóa](../../assets/characters/king/runtime-4d.json) giữ chuẩn này. Giữ số đo, ảnh đối chiếu, BLEND và nhật ký. Đã so byte rồi dọn ba GLB cùng ba `triangles.json` trùng bản chính trong `artifacts/king-4d/fresh/`.

**Đề xuất để chủ dự án xem xét là Vua 20k, đồ họa Vừa.** Trên máy đo, hai rig cùng bàn 32 quân cho 59,8 FPS khi nhìn cận và 60,0 FPS khi nhìn toàn bàn. p95 lần lượt 17,1 và 17,0 ms. 20k giữ nếp tà trên gối rõ hơn và chỉ tăng 177.128 byte so với 16k. Bản 4C đã duyệt vẫn là đối chứng hình thể.

## Cách xem

Mở `validation/latest/king-4d/index.html` trong Chrome. Mỗi cột cùng góc, cùng khung. Mười nút cho phép so trực tiếp với 4C. Mở **Chuyển động** để chọn khung, xoay, ẩn lớp hoặc chạy ngược. Bấm **Thử tải** để xem hai nhân vật. Tên từng dòng số đo mở đúng cảnh, góc và chất lượng. BLEND và GLB của từng mức nằm trong thư mục `12`, `16`, `20` cạnh trang này. Mỗi BLEND mở ở bài nghỉ, thu hẹp khoảng phát theo [các khung 4C](king-motion.md) để tránh chạy qua điểm cắt.

## Ngân sách và độ trung thực

| Phần | 12k | 16k | 20k |
|---|---:|---:|---:|
| Cơ thể gồm đầu, bàn tay và giày | 3.994 | 5.232 | 6.312 |
| Vương miện | 840 | 1.120 | 1.400 |
| Tóc và râu | 1.080 | 1.440 | 1.800 |
| Áo thân và đai | 838 | 1.120 | 1.400 |
| Mỗi ống tay | 560 | 768 | 1.008 |
| Tà dưới | 1.728 | 2.352 | 3.072 |
| Choàng | 2.400 | 3.200 | 4.000 |
| **Tổng nhân vật** | **12.000** | **16.000** | **20.000** |
| Dữ liệu lưới nhân vật, byte | 512.914 | 683.232 | 860.332 |
| Toàn GLB, byte | 2.025.696 | 2.196.052 | 2.373.180 |

| Đạo cụ | Tam giác 4C | Tam giác 4D | Dữ liệu lưới 4D, byte |
|---|---:|---:|---:|
| Kiếm | 83.740 | 4.800 | 86.448 |
| Bao | 335.544 | 3.200 | 57.648 |
| Ngai | 65.432 | 12.000 | 216.048 |

Đếm chỉ mục từng primitive. Dung lượng lưới cộng các bufferView riêng của chỉ mục, thuộc tính và morph, gồm dữ liệu thưa. GLB còn có rig, chuyển động, ba đạo cụ và mô tả cảnh. Cả ba bản giảm trên 97% dung lượng từ 83.254.384 byte của bản 4C. Các cảnh đo không có đạo cụ vẫn nạp cả GLB Vua, chỉ bật hình học đạo cụ trong bài tương ứng. Hậu dùng `20-arm.glb` đã khóa, 20.148 tam giác và normal map. Vua chưa có atlas hay normal map riêng. Tính chất bề mặt hai mẫu khác nhau.

## Đối chiếu trực quan

Trong `artifacts/king-4d/`, `b12`, `b16`, `b20` là ảnh Blender Workbench từ BLEND đã lưu. `c12`, `c16`, `c20` là ảnh Chrome của GLB. So ảnh cùng tên với `artifacts/king-4c/seat-review` và `seat-web`. Bảng ảnh `b-cmp{0,20,40}.png`, `c-cmp{0,20,40}.png` xếp từ trái qua phải 4C, 12k, 16k, 20k cho mỗi góc.

- So toàn thân trước, sau, hai bên và chéo 45° tại 0, 437, 683 và 1000. Ở 0 và 683 vẫn thấy khoảng giữa hai chân dưới gấu. Vạt và đường bao lớn của choàng còn rõ cả ba mức. Lớp tóc, râu và nếp nhỏ ở vai sau mịn đi, hoa văn vương miện giảm mạnh ở 12k.
- Khi ngồi 437, lưng sát tựa qua lớp choàng, hai bàn tay ôm đầu tay vịn và đầu ngón thả xuống. Ở 463, 470, 480, 488, 496, 592, 601 thấy tay rời mép rồi trở về khi hạ người. Khi đứng lên, đầu gối ở 12k thành cạnh rõ. 16k và 20k giữ được thêm nếp trên đùi. Cả ba đều mất một phần nếp đứng ở mặt trước so với 4C. Hai bên và lưng ngai vẫn đọc được mảng chạm, góc của dải đan kém sắc.
- So 935, 1000, 1055 và cận tay ở 1000. Ngón cái và hàng ngón vẫn ôm chuôi. Viền dưới khuỷu đi xuống theo dáng 4C nhưng còn đoạn gấp góc, thấy rõ ở hướng 270°. Đầu viền chạm nổi và nếp nhỏ của ống tay đơn giản hơn bản duyệt. Mép cổ tay thành đa giác khi phóng lớn.
- Dùng `layers.py`, `layers.cjs` trong thư mục bằng chứng. Ở 183 ẩn nối tiếp choàng, tà, đai, áo thân, tay trái, tay phải, tóc râu, vương miện. So thêm 437, 683, 1000 sau khi bỏ từng nhóm. Xem `lb-cmp*`, `lc-cmp*`. Không thấy đứt vai, cổ tay, khớp ngón, hông hay chân. Khi mặc lại kiểm tra lòng hai ống ở 0 và 183, dưới gấu và đáy ở 0, 437, 683. Có lớp lót và khoảng trống bên trong. Dưới gót 16k có vệt tối trong Workbench, không thấy lỗ thủng khi nhìn đáy GLB. Chưa kiểm hết các mặt khuất khi ép vải.
- Phát các đoạn cả hai chiều, 1× và 0,25×. Blender `live{12,16,20}/run.log` ghi 56 lần mỗi bản quanh 45, 115, 177, 263, 367, 448, 463, 480, 606, 676, 810, 884, 957, 1000. Chrome `play{12,16,20}.log` ghi 40 lần mỗi bản quanh 44, 119, 174, 267, 363, 480, 674, 808, 900, 956. Xem `live-cmp*` và `play-cmp*`. Bước và xoay giữ được dáng trụ, ngón siết rồi nới, chưa thấy dính ghế trong các đoạn đã xem. Ảnh phát trực tiếp có thể cắt đỉnh vương miện hoặc bàn chân. Dùng ảnh đúng khung để kiểm tra đường bao toàn thân.

## Tiếp xúc và tái lập

Ở lượt đầu, đỉnh gần tay vịn nhất vẫn có thể cách mặt ghế 0,0931 mm dù mặt lòng bàn tay đã tì. Cập nhật phép đo trên mặt theo ADR-027. Giữ cho phép lún ở lòng bàn tay, vải dồn trên tay vịn, lưng và mặt ghế. Giữ kiểm tra ngoài vùng tiếp xúc. Không dùng kết quả chẩn đoán ban đầu để kết luận.

- Mỗi `contacts.json` xác nhận tiếp xúc hai bên tại 437 và 633, nhả ở 480, 529, 592. Mẫu gần nhất cách mặt tựa dưới 0,0146 mm và mặt ngồi dưới 0,0041 mm. Khi siết ở 970, 1000, 1020 khoảng cách lớn nhất trong năm ngón dưới 0,0086 mm cho 12k và 0,00026 mm cho 16k, 20k. Khi nới, kiếm vẫn được đỡ theo 4C. Chưa kiểm tra rút kiếm.
- Trong 263 mẫu mỗi mức không thấy chân dưới cắt tà, sai số đế trụ so với sàn dưới 0,0016 mm và trượt dưới 0,000023 mm. Kiểm tra lưới BLEND qua `lb*/info.json` không có biên hở, cạnh có hơn hai mặt, cạnh hoặc đỉnh rời. Chưa có phép chứng minh mọi mặt luôn không xuyên nhau.
- Dựng từ rig 4B và đạo cụ gốc có khóa, nhập GLB lại và so 84 khung trong Blender, 33 khung trong Chrome. Sai số khung bao lớn nhất tương ứng dưới 0,000103 và 0,000238 mm. Giữ 63 khớp xuất, 9 lớp có trọng số, 1.056 khung, 10 bài, bước 60 mm và xoay ±90°. glTF Validator không có lỗi hoặc cảnh báo ở cả ba bản.
- Dựng lại độc lập trong `artifacts/king-4d/fresh` qua `rebuild.py` thu cùng SHA-256 GLB và `triangles.json`. Mã của GLB 12k là `92067f3802a2fc97fadb11c36667cd22ce87e2c38a19f2c9a75a7813ba500b73`, 16k là `495af89f4d43930ff006197ca0cbc8cd06387a5b6ac25dc052187c16c0ffc4da` và 20k là `8fc418473531500364eb7c15728bbcea79011dbf7c33ecd4994170051314467e`. Các mã chỉ nhận diện bản thử.

## Đo tải

Windows, Intel UHD Graphics 0x4628, ANGLE D3D11, WebGL2, Chrome 159.0.8154.108 qua Playwright. Blender 5.3.0 `02f0899d78e3`, Python 3.14.2, Node 24.22.3, Three.js 0.187.0 và Vite 7.3.8. Chạy theo [README](../../README.md) với tên lượt `final`, tiền tố `c` và đối chứng `seat-web`. Dữ liệu thời gian từng khung, thời gian giải mã, phân tích, ba mẫu tài nguyên và dấu trang nằm trong `artifacts/king-4d/final/measurements.json`.

- Giữ Hậu 20k nguyên vẹn. Chuyển động chính lấy đoạn gập khuỷu Vua 152–224 và Hậu 72–150. Cảnh đổi liên tục dùng các đầu đoạn nghỉ và vận động cùng dáng, hai chu kỳ mỗi vòng. Đo việc chuyển khoảng trên các action đã nạp. Chưa đo tải clip từ đĩa trong lúc chuyển.
- Bàn 32 quân dùng ô 60 mm. Cặp đang đo đứng ở hai ô trống gần giữa bàn, hai quân cùng loại đối diện đứng tĩnh. Tốt, Xe, Tượng, Mã dùng 28 bản sao của bốn lưới thử 3B.5. Cảnh nghỉ kích hoạt cả bốn rig, lệch pha hai bên. Vua dùng bài thở 0–90, Hậu dao động nhẹ trên đoạn 7–13 của bài tay. Không thêm animation mới cho Hậu. Các mẫu tĩnh chỉ đại diện chi phí hiển thị. Góc xa ở cảnh một và hai quân giữ cùng độ rộng toàn bàn trên bệ thử.
- Cửa sổ 1.280 × 720. Mức thấp dựng 960 × 540, bóng tiếp xúc. Vừa dựng 1.152 × 648, thêm bóng 1.024. Cao dựng 1.280 × 720, bóng 2.048 và FXAA. Không tự đổi mức. Mỗi cấu hình làm nóng 35 khung, đo 2 vòng × 120 khung bằng requestAnimationFrame, lấy truy vấn GPU mỗi 5 khung. Bài đo quét hết khoảng mẫu mỗi vòng, không đồng nhất vận tốc thực của từng bài. Trình xem chuyển động riêng chạy theo thời gian 30 khung/giây.
- Loại lượt sơ bộ `bench`. Chạm cuối bài Hậu khiến Three.js giữ cờ tạm dừng khi đặt lại thời gian. Đã nhả cờ trước mỗi lần đặt thời gian và thử từng bộ xương trước khi đo. So quaternion từ đầu tới giữa đoạn, tới cuối rồi trở lại cùng mẫu ở vòng kế. Yêu cầu biên độ trên 0,0001 và chênh khi phát lại dưới 0,000001. Cả bốn rig nghỉ đều phải thay đổi. Giữ nguyên bộ đo 3B.5 khi tách thành `tests/benchmark.mjs`.
- Bảng dưới dùng ms cho p95 khung, CPU gửi lệnh, GPU và thời gian mở từ khởi tạo WebGL tới khi gửi khung đầu. Không gồm đọc HTML, mạng hay chờ GPU hoàn tất khung đầu. JS là đỉnh của ba mẫu heap theo MiB trong phiên Chrome dùng lại qua nhiều trang, có ảnh hưởng thu gom bộ nhớ. Không coi chênh lệch heap giữa các dòng là bộ nhớ riêng của mẫu. Lượt vẽ và tam giác lấy cực đại gồm bóng, bàn, bệ, hậu kỳ. Cột cuối đếm khung trên 50 ms. Chưa đo VRAM thực, điện thoại, máy yếu hơn, nhiệt độ hay phiên dài.

| Vua | Cảnh | Góc | Mức | FPS | p95 | CPU | GPU | Lượt vẽ | Tam giác | JS | Mở | >50 ms |
|---:|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 12k | Vua | Cận | Vừa | 60,0 | 16,9 | 4,8 | 2,5 | 20 | 24.322 | 47 | 336 | 0 |
| 12k | Vua | Xa | Vừa | 60,0 | 17,0 | 4,0 | 1,8 | 20 | 24.322 | 57 | 130 | 0 |
| 12k | Vua + Hậu | Cận | Vừa | 60,0 | 16,9 | 3,8 | 3,5 | 36 | 64.620 | 75 | 195 | 0 |
| 12k | Vua + Hậu | Xa | Vừa | 60,0 | 17,0 | 4,0 | 2,0 | 36 | 64.620 | 79 | 193 | 0 |
| 12k | 32 quân | Cận | Vừa | 60,0 | 17,0 | 4,0 | 4,8 | 49 | 441.420 | 72 | 242 | 0 |
| 12k | 32 quân | Xa | Vừa | 60,0 | 17,1 | 3,5 | 4,9 | 49 | 441.420 | 67 | 229 | 0 |
| 12k | 4 nghỉ | Cận | Vừa | 60,0 | 17,0 | 7,0 | 4,9 | 79 | 441.420 | 73 | 224 | 0 |
| 12k | 4 nghỉ | Xa | Vừa | 60,0 | 17,1 | 7,0 | 7,3 | 79 | 441.420 | 83 | 224 | 0 |
| 12k | Đổi | Cận | Vừa | 60,0 | 17,1 | 5,2 | 4,8 | 49 | 441.420 | 84 | 259 | 0 |
| 12k | Đổi | Xa | Vừa | 60,0 | 17,0 | 5,8 | 4,6 | 49 | 441.420 | 84 | 285 | 0 |
| 12k | 32 quân | Cận | Thấp | 60,0 | 16,9 | 2,4 | 2,6 | 26 | 221.132 | 78 | 689 | 0 |
| 12k | 32 quân | Xa | Thấp | 60,0 | 16,9 | 2,8 | 3,4 | 26 | 221.132 | 98 | 214 | 0 |
| 12k | 32 quân | Cận | Cao | 47,9 | 33,5 | 11,8 | 22,3 | 51 | 441.422 | 114 | 788 | 1 |
| 12k | 32 quân | Xa | Cao | 48,3 | 33,4 | 13,1 | 21,3 | 51 | 441.422 | 93 | 262 | 0 |
| 16k | Vua | Cận | Vừa | 60,0 | 17,0 | 2,3 | 2,7 | 20 | 32.322 | 93 | 147 | 0 |
| 16k | Vua | Xa | Vừa | 60,0 | 17,0 | 4,2 | 1,9 | 20 | 32.322 | 66 | 123 | 0 |
| 16k | Vua + Hậu | Cận | Vừa | 60,0 | 17,0 | 5,2 | 3,2 | 36 | 72.620 | 76 | 220 | 0 |
| 16k | Vua + Hậu | Xa | Vừa | 60,0 | 17,1 | 3,6 | 2,4 | 36 | 72.620 | 78 | 216 | 0 |
| 16k | 32 quân | Cận | Vừa | 60,0 | 17,0 | 4,9 | 5,2 | 49 | 457.420 | 96 | 248 | 0 |
| 16k | 32 quân | Xa | Vừa | 60,0 | 17,0 | 3,6 | 4,4 | 49 | 457.420 | 116 | 240 | 0 |
| 16k | 4 nghỉ | Cận | Vừa | 60,0 | 16,9 | 6,1 | 4,9 | 79 | 457.420 | 136 | 252 | 0 |
| 16k | 4 nghỉ | Xa | Vừa | 60,0 | 17,0 | 7,0 | 4,5 | 79 | 457.420 | 151 | 299 | 0 |
| 16k | Đổi | Cận | Vừa | 60,0 | 17,1 | 4,3 | 5,5 | 49 | 457.420 | 114 | 244 | 0 |
| 16k | Đổi | Xa | Vừa | 60,0 | 17,1 | 4,0 | 4,4 | 49 | 457.420 | 129 | 238 | 0 |
| 16k | 32 quân | Cận | Thấp | 60,0 | 17,0 | 2,6 | 4,4 | 26 | 229.132 | 123 | 209 | 0 |
| 16k | 32 quân | Xa | Thấp | 60,0 | 16,9 | 2,8 | 1,8 | 26 | 229.132 | 80 | 208 | 0 |
| 16k | 32 quân | Cận | Cao | 44,5 | 33,6 | 13,3 | 23,3 | 51 | 457.422 | 109 | 264 | 2 |
| 16k | 32 quân | Xa | Cao | 49,0 | 33,4 | 14,0 | 21,1 | 51 | 457.422 | 107 | 363 | 1 |
| 16k | Ngai | Cận | Vừa | 60,0 | 17,0 | 4,2 | 3,1 | 22 | 56.322 | 98 | 220 | 0 |
| 16k | Cầm kiếm | Cận | Vừa | 60,0 | 17,0 | 4,6 | 2,0 | 24 | 48.322 | 110 | 229 | 0 |
| 20k | Vua | Cận | Vừa | 59,8 | 17,0 | 3,3 | 2,8 | 20 | 40.322 | 124 | 131 | 0 |
| 20k | Vua | Xa | Vừa | 60,0 | 16,9 | 2,7 | 2,0 | 20 | 40.322 | 138 | 147 | 0 |
| 20k | Vua + Hậu | Cận | Vừa | 60,0 | 17,0 | 4,9 | 3,7 | 36 | 80.620 | 145 | 221 | 0 |
| 20k | Vua + Hậu | Xa | Vừa | 60,0 | 17,0 | 5,5 | 2,0 | 36 | 80.620 | 122 | 241 | 0 |
| 20k | 32 quân | Cận | Vừa | 59,8 | 17,1 | 5,1 | 5,4 | 49 | 473.420 | 135 | 272 | 0 |
| 20k | 32 quân | Xa | Vừa | 60,0 | 17,0 | 4,1 | 5,1 | 49 | 473.420 | 133 | 241 | 0 |
| 20k | 4 nghỉ | Cận | Vừa | 60,0 | 17,0 | 5,1 | 4,3 | 79 | 473.420 | 159 | 254 | 0 |
| 20k | 4 nghỉ | Xa | Vừa | 60,0 | 17,0 | 5,8 | 5,1 | 79 | 473.420 | 155 | 246 | 0 |
| 20k | Đổi | Cận | Vừa | 60,0 | 17,0 | 3,9 | 4,6 | 49 | 473.420 | 148 | 238 | 0 |
| 20k | Đổi | Xa | Vừa | 60,0 | 17,0 | 3,9 | 4,4 | 49 | 473.420 | 116 | 353 | 0 |
| 20k | 32 quân | Cận | Thấp | 60,0 | 17,0 | 2,4 | 4,4 | 26 | 237.132 | 141 | 218 | 0 |
| 20k | 32 quân | Xa | Thấp | 60,0 | 17,0 | 2,1 | 1,8 | 26 | 237.132 | 122 | 233 | 0 |
| 20k | 32 quân | Cận | Cao | 39,5 | 33,6 | 17,9 | 26,7 | 51 | 473.422 | 141 | 341 | 1 |
| 20k | 32 quân | Xa | Cao | 43,4 | 33,5 | 12,9 | 23,0 | 51 | 473.422 | 161 | 285 | 1 |

## Nhận định và quyết định còn mở

- Đo 44 cấu hình, tổng cộng 10.560 khung. Cả 44 đều có 48 mẫu GPU hợp lệ. Sai số quaternion khi lặp lại cùng mẫu bằng 0. Mức Vừa không có khung nào trên 50 ms, p95 tối đa 17,1 ms trong lượt này. So trên cảnh toàn bàn, CPU và GPU còn dư thời gian so với chu kỳ 60 Hz, nhưng thời gian khung có dao động. Chênh 0,2 FPS giữa 16k và 20k ở cận cảnh quá nhỏ để xếp hạng tốc độ ổn định.
- Cảnh 20k chuyển nghỉ và vận động đạt 60,0 FPS ở hai góc, không có khung trên 50 ms. Khi kích hoạt thêm hai rig nghỉ, số lượt vẽ tăng từ 49 lên 79. Nên giữ tư thế tĩnh cho các quân không cần diễn. Với 16k, chuyển từ Vua đơn sang bài có ngai tăng 2 lượt vẽ và 24.000 tam giác qua hai lượt dựng, cầm kiếm trong bao tăng 4 lượt vẽ và 16.000 tam giác. Không suy ra chi phí GPU riêng từng đạo cụ bằng phép trừ giữa hai tư thế khác nhau.
- Mức Cao ghi nhận 39,5–49,0 FPS, p95 33,4–33,6 ms, sáu khung trên 50 ms, lâu nhất 99,7 ms. Giảm Vua xuống 12k vẫn không đạt 60 FPS ở mức này. Mức Thấp đạt khoảng 60 FPS và p95 không quá 17,0 ms ở cả ba bản trên máy đo. Chưa xác nhận mục tiêu 33,3 ms trên thiết bị yếu thực tế.
- Đề xuất xem kỹ các góc ngồi, tay vịn và nếp choàng trước khi chọn 20k. 16k có thể dùng để cân nhắc nếu ưu tiên dung lượng. Chi tiết mặt, viền áo và phù điêu vẫn giảm so với 4C. Đây là nhận định lúc trình duyệt. Quyết định sau đó ghi ở đầu biên bản.

## Kiểm thử hệ thống

- Chạy Ruff trên `blender`, 14 bài unittest và 5 bài Node. Chạy `npm.cmd --prefix web-preview run runtime:check` cùng `rig_queen.py -- --check-sync` theo README. Các kiểm tra đều qua. Đối chiếu lại SHA-256 của rig Vua, ngai, GLB 4C và bài tay Hậu. Không có thay đổi trong `assets/`.
- Chrome kiểm tra tải ngoại tuyến, sửa tình huống GLB hỏng bằng tải lại dữ liệu hợp lệ, đổi cảnh, phát, dừng, đổi góc, hiện từng lớp, biên bài, 40 ảnh trên trang so sánh, bộ lọc và liên kết. Chỉ dùng ảnh và kết quả đã đo để duyệt. Không có thao tác hợp nhất nhánh hay đẩy lên GitHub.
