# Ràng buộc và hướng dẫn cho dự án Câu hỏi tương tác

Đọc file này trước khi làm bất cứ việc gì trong repo. Cập nhật: 22/12/2026.

Game trắc nghiệm chơi trực tiếp cho lớp 30–50 học sinh, kiểu Gimkit và Blooket. Ba trò dùng chung một bộ câu hỏi:

1. **Đường đua tử thần**: đang chạy tại https://duong-dua-tu-than.taplamsu.workers.dev (trang giáo viên thêm `/gv`).
2. **Câu cá**: mới có thiết kế, chưa có code.
3. **Bản đồ 2.5D**: mới có thiết kế, chưa chốt luật thắng thua, chưa có code.

Khi hai nguồn nói khác nhau, theo thứ tự: lời người dùng trong chat, file này, README, rồi bản thiết kế. Bản thiết kế còn ghi máy chủ trên laptop, Colyseus, Supabase và Vercel; phần đó đã bỏ.

## 1. Không được làm nếu người dùng chưa đồng ý

- **Không đẩy hoặc gộp vào `claude/project-thread-l3w7z5`.** Đây là nhánh mặc định, cũng là nhánh tự đưa game lên mạng. Mỗi lần nó có commit mới, trận đang chơi có thể bị ngắt vài giây, kể cả khi chỉ sửa tài liệu. Làm trên nhánh riêng rồi mở pull request. Người dùng gộp ngoài giờ dạy.
- Không chạy `npm run deploy`.
- Không xóa hay đổi tên thứ gì trên Cloudflare. Riêng khóa build (build token) đang giúp game tự cập nhật, dù tên của nó nhắc tới một web khác.
- Không bắt đầu trò 2, trò 3 hay ý tưởng ở mục 6 khi người dùng chưa chọn.
- Không đưa tên học sinh, kết quả lớp, khóa bí mật hay thông tin cá nhân vào repo. Repo này công khai.

## 2. Người dùng đã chốt

Chỉ đổi khi chính người dùng yêu cầu.

- Bản đưa lên mạng phải chịu được ít nhất 50 học sinh chơi cùng lúc.
- Trả lời sai: trong lúc chờ, máy của em hiện đáp án đúng kèm giải thích ngắn.
- Mặc định không thưởng thêm xu cho trả lời nhanh.
- Mặc định chơi theo đội. Màn hình chiếu chỉ hiện top 5, thứ hạng từng em chỉ hiện trên máy em đó.
- Claude tự vẽ hình. Không dùng Gemini trừ khi người dùng yêu cầu.
- Nhân vật và vật thể của các trò phải cùng một kiểu vẽ, lấy trò 1 làm chuẩn.
- Tên miền là `taplamsu.workers.dev`.

Bản thiết kế của người dùng còn đặt các luật sau:

- Câu hỏi là cửa chính: không trả lời thì không có gì để chơi. Trả lời đúng được xu, không tăng sức mạnh trực tiếp.
- Trả lời sai không trừ xu, chỉ phải chờ.
- Đồ tấn công đắt hơn và có thời gian hồi. Bị đánh xong thì được miễn đòn một lúc. Bên đang cuối được giúp nhẹ.
- Bị phá thì xe chậm lại, không bị trừ quãng đường đã đi.
- Trò 1 không có em nào lái xe riêng.
- Giáo viên chỉ chỉnh bốn thứ: bộ câu hỏi, trò chơi, chế độ, thời gian. Mọi thông số khác có sẵn mặc định.
- Mã 4 số để vào lại chỉ hiện trên máy giáo viên và máy của em đó, không chiếu lên bảng chung.

## 3. Claude tự chọn, người dùng chưa xác nhận

Được đổi khi có lý do, nhưng phải nói rõ với người dùng.

- Nền tảng Cloudflare Workers, mỗi phòng một Durable Object. Tối đa 100 em mỗi phòng.
- Thứ tự làm: trò 1, rồi trò 2, rồi trò 3.
- Riêng Câu cá mặc định chơi cá nhân.
- Mọi con số trong `src/config.ts`: giá đồ, xu, thời gian chờ, độ dài đường đua. Các số này mới cân theo lớp giả lập.
- Danh sách cá, độ hiếm, trang phục và biểu tượng trong bộ hình chung.

## 4. Quy tắc viết code

- Con số cân bằng chỉ đặt ở `src/config.ts`. Luật chơi chỉ đặt ở `src/engine.ts`, không dính mạng hay giao diện.
- Máy chủ quyết định đúng sai, xu và mua đồ. Không gửi đáp án đúng xuống máy học sinh trước khi em trả lời.
- Dữ liệu từ máy khách phải được kiểm ở máy chủ. Chữ do người dùng nhập (tên, câu hỏi) phải qua `esc()` trước khi vào `innerHTML`.
- Trò 1 và trò 2 phải nhẹ mạng: chỉ gửi đáp án và hành động, không gửi vị trí liên tục.
- Rớt mạng vào lại phải còn nguyên điểm, xu và đồ.
- Dữ liệu học sinh chỉ lưu thứ cần thiết. Phòng tự xóa 6 giờ sau khi trận kết thúc, không kéo dài thêm.
- Giao diện và chữ trong game dùng tiếng Việt đủ dấu, câu ngắn, không trách học sinh.
- Hình vẽ: không máu, không chữ trong hình, màu đội luôn đi kèm tên hoặc số đội. Quy tắc đầy đủ nằm ở `docs/bo-nhan-dien.md` sau khi [PR 1](https://github.com/nhatV0/question/pull/1) được gộp.
- Đổi luật chơi thì thêm hoặc sửa test trong `test/engine.test.ts`. Không tắt test để cho qua.

## 5. Kiểm tra trước khi báo xong

1. `npm run check` phải qua.
2. Đổi phần phòng chơi hoặc kết nối: chạy `npm run dev`, rồi `npm run load` với 60 học sinh giả lập trên máy. Không chạy thử tải lên link thật trong giờ dạy.
3. Đổi giao diện: xem cả ba trang ở cỡ điện thoại và cỡ máy chiếu.
4. Báo rõ điều đã thử và chưa thử.

Hiện **chưa ai thử trên điện thoại thật, wifi trường hay với lớp thật**. Không được nói là đã thử. Trang giáo viên chưa có đăng nhập, nên ai biết đường dẫn cũng mở được phòng mới.

## 6. Ý tưởng đang chờ người dùng chọn

Chưa ý nào được duyệt.

1. Câu vừa sai quay lại sau vài câu (cả ba trò). Hiện `deck` trong `src/engine.ts` chỉ xáo lại khi hết bộ.
2. Cá cắn câu rồi mới hỏi (trò 2).
3. Chiếm ô đất thay cho chạy quanh bản đồ (trò 3).
4. Trạm chốt ở ngã rẽ: mỗi máy hiện một phần đáp án, cả nhóm phải bàn với nhau (trò 1).
5. Cả lớp cùng chạy bão, không có đội thua (trò 1).
6. Học sinh góp câu hỏi, giáo viên duyệt.

Nên tránh: cướp hoặc đổi điểm nhờ may rủi, bỏ phiếu loại bạn, phần chơi lấn át câu hỏi.

## 7. Cách làm việc với người dùng

- Trả lời bằng tiếng Việt, ngắn, nói kết quả trước. Giờ theo Việt Nam.
- Người dùng lo tốn quota: làm đúng việc được giao, không nghiên cứu lại, không dùng subagent, không đọc lại cả dự án.
- Người dùng nhiều khi chỉ có điện thoại. Việc nào phải làm trên máy tính thì nói trước.
- Hỏi giờ dạy trước khi cần cập nhật game đang chạy.

## 8. Tài liệu

- README: cấu trúc code và lệnh chạy.
- [Bản thiết kế ba trò](https://claude.ai/artifact/UovPHCghsuEF815QLSXqSS)
- [Nghiên cứu về bài học tương tác](https://claude.ai/artifact/GRVNHTZDecSiP5Dwymv9t8)
- [Ý tưởng từ các game tương tự](https://claude.ai/artifact/QQ6bLfUNwjTprgojXDRCVB)

Các tài liệu trên claude.ai chỉ mở được khi có quyền. Khi người dùng chốt thêm điều gì, sửa mục 2 và mục 6 của file này trong cùng pull request.
