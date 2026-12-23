# Game trắc nghiệm lớp học

Game trực tiếp cho một lớp, tối đa 100 học sinh mỗi phòng. Hiện có ba trò dùng chung bộ câu hỏi: **Đường đua tử thần**, **Câu cá** và **Thế giới hậu tận thế**.

| Trang | Ai dùng |
|---|---|
| `/` | Học sinh: quét QR hoặc gõ mã phòng |
| `/gv` | Giáo viên: chọn bộ câu hỏi và trò chơi, mở phòng, điều khiển trận, tải báo cáo |
| `/chieu?pin=…` | Màn hình chiếu, mở từ trang giáo viên |

## Chạy trên máy

```bash
npm install
npm run dev      # http://localhost:8787
npm run check    # kiểm kiểu và chạy test
npm run load     # 60 học sinh giả lập, cần npm run dev đang chạy
npm run deploy   # đưa lên Cloudflare
```

`node test/load.mjs <địa chỉ> <số học sinh> <số giây> <team|solo> <race|fish|isle>` để thử với máy chủ thật.

## Cấu trúc

- `src/config.ts`: mọi con số cân bằng (giá đồ, xu, thời gian chờ, độ dài đường đua). Chỉnh ở đây sau khi chơi thử.
- `src/engine.ts`: phần hỏi đáp chung và luật Đường đua tử thần, không dính mạng hay giao diện.
- `src/fish.ts`: luật Câu cá, dùng lại phần hỏi đáp của `engine.ts`. `src/fish-view.ts`: dữ liệu gửi tới từng máy.
- `src/isle.ts`: luật Thế giới hậu tận thế. `src/isle-map.ts`: lưới ô, máy chủ và máy học sinh cùng dùng. `src/isle-view.ts`: dữ liệu gửi tới từng máy, mỗi nhịp chỉ gửi ô vừa đổi.
- `src/room.ts`: mỗi phòng là một Durable Object, giữ kết nối, chạy đồng hồ và lưu trạng thái 3 giây một lần.
- `src/index.ts`: tạo phòng, kiểm dữ liệu gửi lên.
- `web/src/art.ts`, `web/src/race.ts`: hình vẽ SVG và cảnh đua Canvas.
- `web/src/brand/`: bộ hình dùng chung cho ba trò (nhân vật, cá, thuyền, bản đồ, biểu tượng). Quy tắc vẽ ở `docs/bo-nhan-dien.md`.
- `web/src/fish-student.ts`, `web/src/lake-screen.ts`: phần riêng của Câu cá trên máy học sinh và màn hình chiếu.
- `web/src/isle-sea.ts`: bản đồ biển đảo vẽ bằng Canvas. `web/src/isle-student.ts`, `web/src/isle-screen.ts`: phần riêng của trò 3 trên máy học sinh và màn hình chiếu.
- `web/src/student.ts`, `teacher.ts`, `screen.ts`: ba trang.

## Màn hình của học sinh

- Cảnh chơi chiếm gần hết màn hình. Câu hỏi và cửa hàng là cửa sổ bật lên, không có thẻ riêng.
- Câu hỏi mở khi em bấm nút lớn, bấm vào cảnh chơi, bấm một ô sáng (trò 3) hoặc bấm món đồ còn thiếu xu. Các câu nối tiếp nhau cho tới khi em bấm "Về game". Đúng thì xu, cá hoặc việc trên đảo được cộng ngay trong lúc đó (trò 3: câu đầu làm ở ô em bấm, các câu sau máy chọn ô); sai thì hiện đáp án và giải thích rồi sang câu mới.
- Ngã rẽ ở trò 1 tự bật cửa sổ bỏ phiếu. Thầy cô tạm dừng thì cửa sổ đóng tạm.
- Khung chung nằm ở `web/src/student.ts` (`showPlay`, `act`, `drawAsk`).

## Luật Câu cá

- Đúng một câu thì kéo lên một con cá, cá bán ngay lấy xu. Sai thì xem đáp án rồi chờ, không mất xu.
- Hết giờ, ai đang có nhiều xu nhất thì thắng. Mua đồ là tiêu xu, nên mua sớm có lời, cuối trận nên giữ lại.
- Chơi theo đội thì điểm đội là xu trung bình mỗi bạn, và có thêm món Làm rối dây: 3 bạn ngẫu nhiên của một đội không trả lời được trong 6 giây, sau đó được miễn đòn 25 giây.
- Em ở phần tư cuối bảng không vớt nhầm giày rách.

## Luật Thế giới hậu tận thế

- Bản đồ toàn biển, mỗi đội (hoặc mỗi em) bắt đầu bằng một hòn đảo số ô như nhau. Đất chạm rìa thì biển tự rộng thêm.
- Mỗi em chọn nghề và đổi lúc nào cũng được. Đúng một câu thì ngư dân câu được cá thành lương thực chung; thợ đất và thợ xây được 1 lượt lấp đất, sửa ô, xây thành, bến cá, kho, tường. Sai thì chỉ phải chờ.
- Lấp đất và xây đều tốn lương thực. Lên cấp thành còn cần đảo đủ rộng, nên đội phải chia nghề.
- Hết mỗi mùa đảo ăn một lần, rồi gieo xúc xắc chọn mùa mới, không ra lại mùa vừa qua. Thiếu ăn hoặc gặp bão mùa hạ thì vài ô ven biển bị hư, không mất, sửa bằng 1 lượt.
- Không đánh nhau. Nối đất tới đảo hoang trước thì được cả đảo đó.
- Hết giờ, đảo nhiều điểm nhất thì thắng: đất, công trình, cấp thành và lương thực còn lại (nhiều nhất bằng ba mùa ăn của đảo), tính theo mỗi bạn. Trận ngắn nhất 15 phút.

## Dữ liệu

- Bộ câu hỏi lưu trong trình duyệt của giáo viên.
- Tên và kết quả học sinh nằm trong phòng, tự xóa 6 giờ sau khi trận kết thúc, hoặc ngay khi giáo viên dừng game để mở game mới.
- Trang giáo viên không có đăng nhập: ai biết đường dẫn cũng mở được phòng mới, nhưng chỉ máy đã mở phòng mới điều khiển và tải báo cáo của phòng đó.
