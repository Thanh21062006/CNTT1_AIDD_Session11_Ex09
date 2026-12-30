# Nhật ký giao việc

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào và quyết gì |
|---|---|---|---|
| 1 | Liệt kê hành vi của các đường API mà bộ test chưa canh; kiểm lại một chỗ bằng cách làm hỏng và thấy test vẫn xanh. | Liệt kê 6 hành vi chưa canh; thử bỏ `AND status = 'booked'` ở `GET /api/rooms?date=...`, chạy `npm test` vẫn `9/9 pass`, rồi khôi phục. | Xác nhận đúng 9/9 pass dù đã làm hỏng lọc `booked`, cho phép viết thêm test. |
| 2 | Viết thêm test cho ít nhất ba hành vi đó trước khi tách; làm hỏng từng chỗ để thấy đỏ rồi commit. | Tạo `tests/booking-behaviors.test.js` (4 test); chạy `13/13 pass`; làm hỏng lọc `status = 'booked'` và lọc `owner` thấy test 10, 11 đỏ; khôi phục và commit `074f2b3`. | Kiểm tra 2 test mới bắt đúng lỗi khi làm hỏng; duyệt commit trước khi tách code. |
| 3 | Tách phần xử lý lịch đặt ra `server/bookings.js`, không sửa test; chạy `npm test`, xem `git status` và `git diff --stat -- tests`. | Tách `listBookings`, `createBooking`, `cancelBooking` sang `server/bookings.js`; `npm test` `13/13 pass`; `git diff --stat -- tests` trống; commit `60e60c9`. | Xác nhận `git diff --stat -- tests` trống và 13/13 test pass. |
| 4 | Mở web đi qua ba màn hình, chụp ảnh. | Build giao diện, chạy server và chụp 3 màn hình: `Đặt phòng`, `Phòng họp`, `Lịch của tôi`. | Xem 3 ảnh chụp trong `evidence/` xác nhận giao diện hoạt động bình thường. |

## 2. Kết quả test

| Mốc | Lệnh | Dòng tổng kết (tests, pass, fail) | Dòng lỗi chính | Commit |
|---|---|---|---|---|
| Trước khi làm | `npm test` | `tests 9, pass 9, fail 0` | (Không có) | `bfb5d00` |
| Sau khi thêm test (Xanh) | `npm test` | `tests 13, pass 13, fail 0` | (Không có) | `074f2b3` |
| Sau khi tách `server/bookings.js` | `npm test` | `tests 13, pass 13, fail 0` | (Không có) | `60e60c9` |

## 3. Thử làm hỏng

| Làm hỏng chỗ nào | Test đỏ hay xanh | Mình làm gì tiếp |
|---|---|---|
| Trước khi thêm test: bỏ `AND status = 'booked'` ở `GET /api/rooms?date=...` | Xanh (`9/9 pass`) | Khôi phục `server/index.js` và viết test canh hành vi này. |
| Sau khi thêm test: bỏ `AND status = 'booked'` và bỏ `WHERE b.owner = ?` | Đỏ (`11 pass, 2 fail` — test 10 và test 11 fail) | Khôi phục `server/index.js` và commit `tests/booking-behaviors.test.js`. |

## 4. Một chỗ agent làm lệch hoặc làm thiếu

- Lệch gì: Ở lần chạy đầu của test 4 trong `tests/booking-behaviors.test.js`, agent dùng `roomId: 4` trong khi `server/db.js` chỉ khởi tạo 3 phòng (`1, 2, 3`), gây lỗi ràng buộc khóa ngoại SQLite (`fetch failed`).
- Phát hiện bằng cách nào: Chạy `npm test` thấy test 13 báo `fetch failed` và kiểm tra `server/db.js`.
- Đã xử lý và kiểm lại ra sao: Đổi `roomId: 4` thành `roomId: 1` (trên ngày `2099-09-01` không trùng lịch khác) và chạy lại `npm test` đạt `13/13 pass`.

## 5. Giải thích bằng lời của mình

- Test nào canh quy tắc, nó gửi gì và mong gì?
  - Test 10: đặt 2 lịch cùng phòng ngày `2099-07-01`, hủy 1 lịch rồi gọi `GET /api/rooms?date=2099-07-01`, mong `bookedSlots` chỉ còn 1 khung giờ đang `booked`.
  - Test 11: đặt lịch cho `Lan` và `Minh`, gọi `GET /api/bookings?owner=Lan`, mong chỉ nhận về 1 lịch của `Lan`.
  - Test 12: đặt 1 lịch chặn ngày `2099-08-08`, rồi gọi `POST /api/bookings` lặp 3 tuần từ `2099-08-01` với `skipConflicts: true`, mong nhận `201` và chỉ tạo 2 ngày trống (`2099-08-01`, `2099-08-15`).
  - Test 13: tạo chuỗi 3 tuần, gọi `PATCH /api/bookings/:id/cancel` ở buổi thứ 2 với `scope: 'following'`, mong buổi 1 giữ `booked`, buổi 2 và 3 chuyển `cancelled`.
- Bộ test còn chưa canh điều gì?
  - Chưa test lỗi `400` khi truyền `weeks` ngoài khoảng `2..12` hoặc định dạng `date` sai, và chưa test giao diện React tự động.
