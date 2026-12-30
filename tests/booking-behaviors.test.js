import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {startTestServer} from './support/app-server.js';

let app;
before(async () => { app = await startTestServer(); });
after(async () => { await app.stop(); });

test('GET /api/rooms?date=... chỉ trả về khung giờ đang booked, bỏ qua lịch đã hủy', async () => {
  await app.book({roomId: 1, date: '2099-07-01', title: 'Giữ lại', startTime: '09:00', endTime: '10:00'});
  await app.book({roomId: 1, date: '2099-07-01', title: 'Bị hủy', startTime: '14:00', endTime: '15:00'});

  const cancelledTarget = (await app.listBookings()).find((b) => b.title === 'Bị hủy');
  const cancelRes = await app.api(`/api/bookings/${cancelledTarget.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(cancelRes.status, 200);

  const roomsRes = await app.api('/api/rooms?date=2099-07-01');
  assert.equal(roomsRes.status, 200);
  const room1 = roomsRes.body.find((r) => r.id === 1);
  assert.deepEqual(room1.bookedSlots, [{startTime: '09:00', endTime: '10:00'}]);
});

test('GET /api/bookings?owner=... chỉ trả về lịch của đúng người đặt', async () => {
  await app.book({roomId: 2, owner: 'Lan', date: '2099-07-02', title: 'Lịch của Lan'});
  await app.book({roomId: 2, owner: 'Minh', date: '2099-07-03', title: 'Lịch của Minh'});

  const res = await app.api('/api/bookings?owner=Lan');
  assert.equal(res.status, 200);
  assert.equal(res.body.length, 1);
  assert.equal(res.body[0].owner, 'Lan');
  assert.equal(res.body[0].title, 'Lịch của Lan');
});

test('POST /api/bookings lặp tuần với skipConflicts=true bỏ qua ngày trùng và tạo các tuần trống', async () => {
  await app.book({roomId: 3, date: '2099-08-08', title: 'Lịch chặn sẵn'});
  const res = await app.book({
    roomId: 3,
    date: '2099-08-01',
    title: 'Chuỗi bỏ qua trùng',
    repeatWeekly: true,
    weeks: 3,
    skipConflicts: true,
  });

  assert.equal(res.status, 201);
  assert.equal(res.body.createdCount, 2);
  assert.deepEqual(res.body.dates, ['2099-08-01', '2099-08-15']);
});

test('PATCH /api/bookings/:id/cancel với scope=following chỉ hủy từ buổi được chọn trở đi', async () => {
  const createRes = await app.book({
    roomId: 1,
    date: '2099-09-01',
    title: 'Chuỗi 3 buổi',
    repeatWeekly: true,
    weeks: 3,
  });
  assert.equal(createRes.status, 201);

  const series = (await app.listBookings()).filter((b) => b.title === 'Chuỗi 3 buổi');
  assert.equal(series.length, 3);
  const [first, second, third] = series;

  const cancelRes = await app.api(`/api/bookings/${second.id}/cancel`, 'PATCH', {scope: 'following'});
  assert.equal(cancelRes.status, 200);
  assert.deepEqual(cancelRes.body.cancelledIds, [second.id, third.id]);

  const updated = (await app.listBookings()).filter((b) => b.title === 'Chuỗi 3 buổi');
  assert.equal(updated.find((b) => b.id === first.id).status, 'booked');
  assert.equal(updated.find((b) => b.id === second.id).status, 'cancelled');
  assert.equal(updated.find((b) => b.id === third.id).status, 'cancelled');
});
