# FIB-4 Calculator (Version 1.1)

Ứng dụng web tối giản bằng tiếng Việt hỗ trợ tính chỉ số **FIB-4** và phân tầng nguy cơ xơ hóa gan tiến triển ở người trưởng thành mắc hoặc nghi ngờ **MASLD**, sử dụng thuần HTML, CSS và JavaScript (không cần cài đặt thư viện bên ngoài).

- **Trang web trực tuyến (GitHub Pages):** https://thuyttp2019.github.io/Fib4-calculator/

## Công thức

$$\text{FIB-4} = \frac{\text{Tuổi (năm)} \times \text{AST (U/L)}}{\text{Tiểu cầu (}10^9\text{/L)} \times \sqrt{\text{ALT (U/L)}}}$$

## Tính năng mới trong Version 1.1

- **Tự động phiên giải và phân tầng nguy cơ theo EASL–EASD–EASO 2024 (MASLD):**
  - **Từ 35 đến 65 tuổi:** Nguy cơ thấp (`< 1.30`), Nguy cơ trung gian (`1.30–2.67`), Nguy cơ cao (`> 2.67`).
  - **Trên 65 tuổi:** Nguy cơ thấp (`< 2.00`), Nguy cơ trung gian (`2.00–2.67`), Nguy cơ cao (`> 2.67`).
  - **Từ 18 đến dưới 35 tuổi:** Vẫn hiển thị giá trị FIB-4, không tự động phân tầng và hiển thị cảnh báo giới hạn độ chính xác.
  - **Trẻ em (< 18 tuổi):** Không áp dụng thuật toán phiên giải này.
- **Độ chính xác tại điểm cắt:** Phân loại dựa trên giá trị FIB-4 chưa làm tròn và tự động hiển thị thêm chữ số thập phân khi làm tròn 2 chữ số có thể gây hiểu nhầm tại các điểm cắt (`1.30`, `2.00`, `2.67`).
- **Giao diện trực quan & khuyến nghị lâm sàng:**
  - Hiển thị nhãn phân loại nguy cơ (xanh lá, vàng/cam, đỏ), thanh màu 3 mức nguy cơ có dấu chỉ vị trí và tự động đổi ngưỡng theo tuổi.
  - Hiển thị nội dung phiên giải, khuyến nghị đánh giá tiếp theo theo **Figure 2 của EASL–EASD–EASO 2024** (bao gồm cả hai nhánh cho nhóm nguy cơ trung gian), ngưỡng đang áp dụng và căn nguyên bệnh gan phù hợp.
- **Cảnh báo lâm sàng & tài liệu tham khảo:** Bổ sung mục *Lưu ý khi sử dụng*, liên kết trực tiếp tới hướng dẫn **EASL–EASD–EASO 2024** và **AASLD 2023**, cùng số phiên bản **Version 1.1** ở cuối trang.
- **Kiểm tra dữ liệu & bảo mật:**
  - Hỗ trợ nhập số thập phân bằng cả dấu chấm (`.`) và dấu phẩy (`,`), kiểm tra giá trị trống/âm/bằng 0/không hợp lệ và cảnh báo đơn vị tiểu cầu (`10⁹/L`).
  - Toàn bộ phép tính được thực hiện trực tiếp trên thiết bị; không thu thập, không lưu trữ và không gửi dữ liệu người bệnh ra bên ngoài.
  - Tương thích máy tính và điện thoại (từ màn hình 360 px trở lên).

## Cấu trúc tệp

- `index.html`: Cấu trúc giao diện, biểu mẫu nhập liệu, khu vực kết quả – phiên giải, lưu ý lâm sàng và tài liệu tham khảo.
- `styles.css`: Định dạng giao diện tối giản và bố cục responsive.
- `app.js`: Logic kiểm tra đầu vào, tính FIB-4, phân tầng nguy cơ và cập nhật thanh màu theo tuổi.

## Cách sử dụng

- Truy cập trực tiếp qua GitHub Pages, **hoặc** mở tệp `index.html` trực tiếp bằng trình duyệt trên máy tính (khi mở tệp đã tải về máy, ứng dụng hoạt động không cần Internet).
