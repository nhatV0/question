Ba trò dùng chung một thế giới: sa mạc sắt vụn dưới trời hoàng hôn, nơi mọi thứ được ghép lại từ phế liệu nhưng gọn gàng và vui. Đường đua chạy qua sa mạc, hồ câu nằm giữa ốc đảo, bản đồ là hòn đảo có bốn căn cứ. Học sinh đổi trò mà vẫn gặp lại đúng những nhân vật và chất liệu đó.

## Sáu quy tắc để hình nào cũng cùng một nhà

1. **Viền mực.** Mọi vật thể viền bằng `ink`, đầu nét bo tròn. Khối lớn 8, khối nhỏ 6, chi tiết 4, tính ở khổ gốc khi nhân vật cao khoảng 280. Biểu tượng khung 64 dùng nét 4 và 3. Không dùng đen thuần.
2. **Ba lớp màu.** Mỗi khối có màu gốc, một mảng tối ở phần dưới (tối hơn khoảng 30%), và nhiều nhất một nét sáng ở phía trên bên trái. Mảng tối có mép rõ, không chuyển màu, không làm mờ. Chỉ bầu trời được chuyển màu.
3. **Một điểm xanh ngọc.** Vật thể do người làm luôn có một chi tiết `teal`: mắt kính, nắp thùng, ổ khóa, khóa thắt lưng. Đây là dấu hiệu nhận ra cả bộ.
4. **Vá và đinh tán.** Xe, thuyền, căn cứ, tường có một hoặc hai mảnh vá `steel` hay `rust`, đinh tán tròn màu `ink` ở góc. Sinh vật và cây cối thì không, trừ Cá máy.
5. **Màu đội chiếm mảng lớn nhất** của áo, tháp pháo, mái căn cứ, cờ. Tên hoặc số của đội luôn đi kèm, vì có em khó phân biệt đỏ và xanh lá.
6. **Bóng đất** là hình bầu dục `ink` độ đậm 28%, nằm ngay dưới chân. Không đổ bóng theo hướng khác.

## Nhân vật

- Một khung người duy nhất: đầu to bằng gần nửa người, thân ngắn, găng tròn, giày cao cổ. Đổi tóc, màu da, đồ nghề, nét mặt, dáng và màu đội; không vẽ lại từ đầu.
- Ba bộ đồ nghề theo ba trò: **Tài xế** đội mũ da, **Thợ câu** đội nón lá, **Trinh sát** đội mũ sắt màu đội và đeo ba lô.
- Mắt người là hình bầu dục `ink` có đốm sáng. Mắt cá là vòng tròn `cream` có con ngươi. Không trộn hai kiểu.
- Bốn nét mặt: bình thường, vui (trả lời đúng), hụt (trả lời sai), choáng (trúng đòn). Trả lời sai thì toát mồ hôi, không khóc.
- Nhân vật luôn quay sang phải. Muốn quay trái thì lật hình.

## Nền và cảnh

- Nền không viền mực bên trong. Viền chỉ xuất hiện ở mép đường, mép nước, mép đảo, để vật thể nổi lên.
- Trời hoàng hôn từ `sky-top` qua `sky-mid` tới `sky-low`, núi mặt bàn màu đất ở xa.
- Ô đất bản đồ là hình thoi 128 x 64, cao 40. Vật thể đứng ở tâm ô, vẽ từ sau ra trước.

## Trò Thế giới hậu tận thế

- Hình ở `web/src/brand/isle.ts`. Bờ đảo viền màu đội, trên đảo có bảng tên đội.
- Bốn mùa chỉ đổi màu biển, đất, tán cây và thứ rơi trên trời; công trình giữ nguyên. Tên mùa luôn đi kèm biểu tượng.
- Ô hư là vũng nước trên bùn, không có lửa hay đổ máu.

## Không làm

- Không máu, không vết thương. Trúng đòn thì dính bùn, dính sơn hoặc thấy sao.
- Không chữ trong hình. Chữ do trang web viết, để sửa được và đúng dấu tiếng Việt.
- Không thêm màu ngoài bảng khi chưa thử các màu đang có.
- Không dùng độ hiếm chỉ bằng màu: luôn kèm số sao và tên bậc.

## Chữ

- Tên trò, số đếm giờ, mã phòng: `display` (Bungee).
- Câu hỏi, đáp án, nút, nhãn: `body` và các kiểu cùng họ Lexend, dễ đọc cho học sinh và đủ dấu tiếng Việt.
- Giọng viết ngắn, rủ rê, không trách: "Xuất phát!", "Cộng 20 km/h, giữ suốt trận".

## Nút và thẻ

- Nút và thẻ nền `cream`, viền `ink` 3px, bo `radius-md`, bóng cứng `ink` thẳng xuống 4px. Bấm thì nút lún xuống 4px.
- Nút chính nền `teal-dark`, chữ trắng. Chữ trên `teal` hay `amber` phải là `ink`.
- Viền tiêu điểm bàn phím dùng `focus`, dày 4px.

## Biểu tượng

- Khung 64 x 64, vẽ như một vật thể thật trong thế giới này, không dùng emoji hay bộ biểu tượng ngoài.
- Mỗi biểu tượng chỉ một vật. Phải nhận ra được ở 32px.

## Hình rời

- 71 file SVG: huy hiệu, nhân vật đủ bốn đội, cá, xe, thuyền, căn cứ, vật thể, biểu tượng. Mọi hình viền `ink`, nền trong suốt.
- Dáng, nét mặt và tổ hợp khác thì gọi hàm trong `web/src/brand/`, không cắt ghép file rời.
