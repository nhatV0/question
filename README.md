# Game trắc nghiệm lớp học

Game trực tiếp cho một lớp, tối đa 100 học sinh mỗi phòng. Hiện có trò 1: **Đường đua tử thần**.

| Trang | Ai dùng |
|---|---|
| `/` | Học sinh: quét QR hoặc gõ mã phòng |
| `/gv` | Giáo viên: chọn bộ câu hỏi, mở phòng, điều khiển trận, tải báo cáo |
| `/chieu?pin=…` | Màn hình chiếu, mở từ trang giáo viên |

## Chạy trên máy

```bash
npm install
npm run dev      # http://localhost:8787
npm run check    # kiểm kiểu và chạy test
npm run load     # 60 học sinh giả lập, cần npm run dev đang chạy
npm run deploy   # đưa lên Cloudflare
```

`node test/load.mjs <địa chỉ> <số học sinh> <số giây> <team|solo>` để thử với máy chủ thật.

## Cấu trúc

- `src/config.ts`: mọi con số cân bằng (giá đồ, xu, thời gian chờ, độ dài đường đua). Chỉnh ở đây sau khi chơi thử.
- `src/engine.ts`: luật chơi, không dính mạng hay giao diện.
- `src/room.ts`: mỗi phòng là một Durable Object, giữ kết nối, chạy đồng hồ và lưu trạng thái 3 giây một lần.
- `src/index.ts`: tạo phòng, kiểm dữ liệu gửi lên.
- `web/src/art.ts`, `web/src/race.ts`: hình vẽ SVG và cảnh đua Canvas.
- `web/src/brand/`: bộ hình dùng chung cho ba trò (nhân vật, cá, thuyền, bản đồ, biểu tượng). Quy tắc vẽ ở `docs/bo-nhan-dien.md`. Chưa trang nào dùng tới.
- `web/src/student.ts`, `teacher.ts`, `screen.ts`: ba trang.

## Dữ liệu

- Bộ câu hỏi lưu trong trình duyệt của giáo viên.
- Tên và kết quả học sinh nằm trong phòng, tự xóa 6 giờ sau khi trận kết thúc.
- Trang giáo viên không có đăng nhập: ai biết đường dẫn cũng mở được phòng mới, nhưng chỉ máy đã mở phòng mới điều khiển và tải báo cáo của phòng đó.
