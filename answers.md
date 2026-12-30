# Báo cáo bài tập Ex09: Dọn máy chủ mà không đổi hành vi

## 1. Hành vi các đường API mà bộ test ban đầu chưa canh

Trước khi tách mã, `tests/booking-basics.test.js` (9 tests) chưa kiểm tra các hành vi sau:

| STT | Đường API | Hành vi chưa được test canh |
|---|---|---|
| 1 | `GET /api/rooms?date=YYYY-MM-DD` | Trả về `bookedSlots` chỉ gồm các lịch có `status = 'booked'` (bỏ qua lịch đã hủy), sắp theo `start_time ASC`. |
| 2 | `GET /api/bookings?owner=...` | Lọc danh sách lịch theo đúng tham số `owner`. |
| 3 | `POST /api/bookings` (`repeatWeekly: true, skipConflicts: true`) | Bỏ qua các tuần bị trùng lịch và chỉ tạo các tuần còn trống, trả `201` với `createdCount` và `dates`. |
| 4 | `POST /api/bookings` (`weeks` ngoài 2..12 hoặc định dạng ngày sai) | Từ chối dữ liệu không hợp lệ với mã `400`. |
| 5 | `PATCH /api/bookings/:id/cancel` (`scope: 'following'`) | Hủy các buổi chưa bắt đầu từ ngày của buổi được chọn trở đi trong cùng `series_id`, giữ nguyên buổi trước đó và trả `cancelledIds`. |
| 6 | `GET /api/unknown` | Trả về `404` cho đường API không tồn tại. |

### Kiểm lại một chỗ bằng cách làm hỏng trước khi thêm test
- **Chỗ làm hỏng:** Bỏ điều kiện `AND status = 'booked'` trong câu truy vấn `GET /api/rooms?date=...` tại `server/index.js`.
- **Kết quả `npm test`:** `9` tests, `9` pass, `0` fail — bộ test ban đầu vẫn **xanh** vì chưa canh hành vi này.
- Đã khôi phục lại `server/index.js` bằng `git checkout -- server/index.js`.

## 2. Bổ sung test giữ hành vi (trước khi tách)

- Tạo [tests/booking-behaviors.test.js](tests/booking-behaviors.test.js) gồm **4 test mới** cho 4 hành vi:
  1. `GET /api/rooms?date=...` chỉ trả về khung giờ đang `booked`, bỏ qua lịch đã hủy.
  2. `GET /api/bookings?owner=...` chỉ trả về lịch của đúng người đặt.
  3. `POST /api/bookings` lặp tuần với `skipConflicts=true` bỏ qua ngày trùng và tạo các tuần trống.
  4. `PATCH /api/bookings/:id/cancel` với `scope=following` chỉ hủy từ buổi được chọn trở đi.
- **Chạy `npm test`:** `13` tests, `13` pass, `0` fail (xanh ngay).
- **Làm hỏng từng chỗ để thấy đỏ:**
  - Bỏ `AND status = 'booked'` ở `GET /api/rooms?date=...` → Test 10 **đỏ** (`deepStrictEqual` nhận thêm khung giờ `14:00–15:00` đã hủy).
  - Bỏ lọc `WHERE b.owner = ?` ở `GET /api/bookings?owner=...` → Test 11 **đỏ** (`7 !== 1`).
  - Khôi phục lại `server/index.js`, chạy `npm test` → `13/13` pass.
- **Commit:** `074f2b3` (`Test: add behavior-preserving tests for rooms, owner filter, skipConflicts, and cancel following`).

## 3. Tách tệp `server/bookings.js`

- Tách toàn bộ hàm xử lý và nghiệp vụ lịch đặt (`listBookings`, `createBooking`, `cancelBooking`, `getCurrentLocalDateTime`, `isBookingNotStarted`) từ `server/index.js` sang [server/bookings.js](server/bookings.js).
- `server/index.js` chỉ còn định tuyến HTTP và phục vụ giao diện tĩnh, gọi các hàm từ `server/bookings.js` với nguyên mã trạng thái, nội dung JSON và truy vấn CSDL như cũ.
- **Kiểm tra sau khi tách:**
  - `npm test`: `13` tests, `13` pass, `0` fail (lưu tại [evidence/test-results.txt](evidence/test-results.txt)).
  - `git status`: chỉ thay đổi `server/index.js` và thêm `server/bookings.js`.
  - `git diff --stat -- tests`: trống (không sửa bất kỳ tệp test nào).
- **Commit:** `60e60c9` (`Refactor: extract booking handlers into server/bookings.js`).

## 4. Kiểm tra 3 màn hình trên Web

Đã mở web tại `http://localhost:5191`, đi qua cả 3 màn hình và chụp ảnh minh chứng:
1. **Đặt phòng:** [evidence/screen-1-dat-phong.png](evidence/screen-1-dat-phong.png)
2. **Phòng họp:** [evidence/screen-2-phong-hop.png](evidence/screen-2-phong-hop.png)
3. **Lịch của tôi:** [evidence/screen-3-lich-cua-toi.png](evidence/screen-3-lich-cua-toi.png)
