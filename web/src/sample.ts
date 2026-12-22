import type { Question } from "../../src/engine";
const q = (text: string, options: string[], correct: number, explain: string): Question => ({ text, options, correct, explain });
/** Bộ mẫu để chơi thử ngay, đồng thời là nội dung file Excel mẫu. */
export const SAMPLE: Question[] = [
  q("Hành tinh nào lớn nhất trong Hệ Mặt Trời?", ["Trái Đất", "Sao Mộc", "Sao Thổ", "Sao Hỏa"], 1, "Sao Mộc có đường kính khoảng 11 lần Trái Đất."),
  q("Công thức hóa học của nước là gì?", ["CO₂", "O₂", "H₂O", "NaCl"], 2, "Mỗi phân tử nước gồm hai nguyên tử hydro và một nguyên tử oxy."),
  q("15% của 200 bằng bao nhiêu?", ["15", "20", "30", "35"], 2, "200 × 15 : 100 = 30."),
  q("Thủ đô của Việt Nam là thành phố nào?", ["Hà Nội", "Huế", "Đà Nẵng", "Cần Thơ"], 0, "Hà Nội là thủ đô của nước Cộng hòa xã hội chủ nghĩa Việt Nam."),
  q("Ai là tác giả của Truyện Kiều?", ["Nguyễn Trãi", "Hồ Xuân Hương", "Nguyễn Đình Chiểu", "Nguyễn Du"], 3, "Nguyễn Du viết Truyện Kiều bằng chữ Nôm, theo thể lục bát."),
  q("Chiến thắng Điện Biên Phủ diễn ra vào năm nào?", ["1945", "1954", "1968", "1975"], 1, "Chiến dịch kết thúc thắng lợi ngày 7 tháng 5 năm 1954."),
  q("Cây xanh lấy khí nào để quang hợp?", ["Khí cacbonic", "Khí oxy", "Khí nitơ", "Khí hydro"], 0, "Quang hợp dùng khí cacbonic và nước, nhờ ánh sáng tạo ra đường và nhả khí oxy."),
  q("Tổng ba góc trong một tam giác bằng bao nhiêu độ?", ["90°", "180°", "270°", "360°"], 1, "Trong hình học phẳng, tổng ba góc của mọi tam giác đều bằng 180°."),
  q("Số nào sau đây là số nguyên tố?", ["9", "15", "21", "23"], 3, "23 chỉ chia hết cho 1 và chính nó. 9, 15 và 21 đều chia hết cho 3."),
  q("Trong máy tính, 1 byte bằng bao nhiêu bit?", ["2", "4", "8", "16"], 2, "Một byte gồm 8 bit."),
  q("Đỉnh núi cao nhất Việt Nam là đỉnh nào?", ["Bà Đen", "Fansipan", "Langbiang", "Bạch Mã"], 1, "Fansipan thuộc dãy Hoàng Liên Sơn, cao hơn 3.100 m."),
  q("Từ nào là từ láy?", ["Lung linh", "Bàn ghế", "Hoa hồng", "Sách vở"], 0, "“Lung linh” lặp lại âm đầu “l”. Ba từ còn lại là từ ghép."),
];
