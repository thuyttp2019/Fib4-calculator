# FIB-4 Calculator (Version 1.2 – PWA)

Ứng dụng web tiến bộ (**Progressive Web App – PWA**) tối giản bằng tiếng Việt hỗ trợ tính chỉ số **FIB-4** và phân tầng nguy cơ xơ hóa gan tiến triển ở người trưởng thành mắc hoặc nghi ngờ **MASLD**, sử dụng thuần HTML, CSS và JavaScript (không backend, không thư viện bên ngoài).

- **Trang web chính thức (GitHub Pages):** https://thuyttp2019.github.io/Fib4-calculator/

## Công thức

$$\text{FIB-4} = \frac{\text{Tuổi (năm)} \times \text{AST (U/L)}}{\text{Tiểu cầu (}10^9\text{/L)} \times \sqrt{\text{ALT (U/L)}}}$$

## Tính năng mới trong Version 1.2 (PWA)

- **Cài đặt như ứng dụng độc lập (`display: standalone`):** Có `manifest.json` cấu hình tương thích trực tiếp với đường dẫn GitHub Pages, biểu tượng lá gan cách điệu kết hợp chữ **FIB-4** (`192×192`, `512×512`, maskable icon và Apple Touch Icon `180×180`).
- **Hoạt động ngoại tuyến sau lần tải đầu tiên:** Tích hợp **Service Worker (`sw.js`)** lưu đệm các tệp tĩnh của ứng dụng (HTML, CSS, JS, manifest và biểu tượng), tự động quản lý phiên bản cache và xóa cache cũ khi nâng cấp phiên bản mới.
- **Giao diện cài đặt thông minh:** Hiển thị nút **Cài đặt ứng dụng** trên trình duyệt hỗ trợ, kèm hướng dẫn cài đặt thủ công cho iPhone và Android; tự động ẩn hoàn toàn khi ứng dụng đã mở ở chế độ độc lập (`standalone`).
- **Bảo toàn 100% quyền riêng tư:** Không lưu dữ liệu người bệnh vào `localStorage`, `IndexedDB`, `cookie` hay Service Worker cache; không gửi dữ liệu người bệnh ra ngoài thiết bị.

## Tính năng lâm sàng (từ Version 1.1)

- **Phân tầng nguy cơ theo EASL–EASD–EASO 2024 (MASLD):**
  - **Từ 35 đến 65 tuổi:** Nguy cơ thấp (`< 1.30`), Nguy cơ trung gian (`1.30–2.67`), Nguy cơ cao (`> 2.67`).
  - **Trên 65 tuổi:** Nguy cơ thấp (`< 2.00`), Nguy cơ trung gian (`2.00–2.67`), Nguy cơ cao (`> 2.67`).
  - **Từ 18 đến dưới 35 tuổi:** Hiển thị giá trị FIB-4, không tự động phân tầng và cảnh báo giới hạn độ chính xác.
  - **Trẻ em (< 18 tuổi):** Không áp dụng thuật toán phiên giải này.
- **Độ chính xác tại điểm cắt:** Phân loại bằng giá trị chưa làm tròn và tự động hiển thị thêm chữ số thập phân khi làm tròn 2 chữ số có thể gây hiểu nhầm tại điểm cắt (`1.30`, `2.00`, `2.67`).
- **Thanh màu trực quan & khuyến nghị theo Figure 2 (EASL–EASD–EASO 2024):** Tự động đổi ngưỡng trên thanh màu theo tuổi, kèm phiên giải, khuyến nghị đánh giá tiếp theo (đủ 2 nhánh cho nhóm trung gian), mục *Lưu ý khi sử dụng* và tài liệu tham khảo (EASL–EASD–EASO 2024, AASLD 2023).

## Hướng dẫn cài đặt lên điện thoại

### Trên Android (Google Chrome)
1. Mở đường dẫn https://thuyttp2019.github.io/Fib4-calculator/ bằng **Chrome**.
2. Nhấn nút **Cài đặt ứng dụng** hiển thị trên trang (hoặc nhấn biểu tượng menu **⋮** ở góc trên bên phải → chọn **Cài đặt ứng dụng** / *Install app* hoặc **Thêm vào màn hình chính**).
3. Xác nhận **Cài đặt**. Biểu tượng **FIB-4** sẽ xuất hiện trên màn hình chính và có thể mở sử dụng ngay cả khi không có Internet sau lần tải thành công đầu tiên.

### Trên iPhone / iPad (Safari)
1. Mở đường dẫn https://thuyttp2019.github.io/Fib4-calculator/ bằng trình duyệt **Safari**.
2. Nhấn biểu tượng **Chia sẻ** (hình vuông có mũi tên hướng lên ở thanh công cụ dưới cùng).
3. Kéo xuống chọn **Thêm vào MH chính** (*Add to Home Screen*) → nhấn **Thêm** (*Add*).
4. Mở ứng dụng từ biểu tượng **FIB-4** trên màn hình chính ở chế độ toàn màn hình độc lập.

## Cấu trúc tệp

- `index.html`: Giao diện ứng dụng, thẻ meta PWA/iOS/Android, khu vực cài đặt, lưu ý lâm sàng và tài liệu tham khảo.
- `styles.css`: Định dạng tối giản và giao diện responsive (máy tính & điện thoại 360–430+ px).
- `app.js`: Logic kiểm tra đầu vào, tính FIB-4, phân tầng nguy cơ, xử lý cài đặt PWA và đăng ký Service Worker.
- `manifest.json`: Tệp cấu hình Web App Manifest.
- `sw.js`: Service Worker lưu đệm tệp tĩnh để sử dụng ngoại tuyến và dọn cache phiên bản cũ.
- `icons/`: Bộ biểu tượng ứng dụng (`icon.svg`, `icon-192.png`, `icon-512.png`, `icon-maskable-192.png`, `icon-maskable-512.png`, `apple-touch-icon.png`).
