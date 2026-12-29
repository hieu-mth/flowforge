# FlowForge
Sổ tài chính cá nhân local-first bằng React, TypeScript và Vite.

## Chạy
```sh
npm ci
npm run dev
npm test
npm run test:ui # sau khi npx playwright install chromium
npm run lint
npm run build
```
Node.js 24. Mở URL Vite hiển thị trong terminal.

## Quản lý tài chính
- **Kế hoạch tài chính**: tổng quan, ngân sách chi phí, nợ và thanh toán một phần, dự báo có bộ chọn 6/12/36 tháng và chi tiết từng tháng, cưới và vàng; điều hướng trực tiếp từng trang.
- **Giao dịch**, **Tổng quan giao dịch**, **Thống kê**, **Định kỳ & hạn mức**, **Tiết kiệm**: giữ nguyên các chức năng nhật ký chi tiêu và mục tiêu thực tế.
- Tại trang Tổng quan tài chính (hoặc Dữ liệu & sao lưu), chọn **Nhập kế hoạch JSON** để nạp file riêng tư đúng schema phiên bản 1, hoặc tạo kế hoạch trống. Sau khi chỉnh sửa chọn **Lưu kế hoạch**. Không nhập kế hoạch bằng dữ liệu giả đã mặc định.
- Có thể tải lại kế hoạch JSON riêng hoặc sao lưu toàn bộ ở Giao dịch. Bản sao lưu cũ không có trường kế hoạch vẫn nhập được và giữ nguyên kế hoạch mới.

## Nguyên tắc dự phóng
Chi phí sinh hoạt và nghĩa vụ đến hạn trước, giữ đệm, trả tối đa nợ thẻ từ phần khả dụng, sau đó tích lũy mục tiêu. Lãi thẻ ước tính theo APR/12; lãi thật theo hợp đồng và số dư thực tế. Tháng thiếu được chuyển sang kỳ sau để bù trước đệm, thẻ và quỹ; không tự giả định đã vay. Dư nợ theo lịch không bao gồm khoản thiếu được hiển thị riêng. Khoản tối thiểu là nhắc kiểm tra, không trừ thêm vào dư nợ. Nghĩa vụ trong kỳ dự báo giữ số gốc; kỳ đã quá mốc chỉ cộng phần còn phải trả. Thanh toán thực tế một phần được ghi riêng, không tự ghi giao dịch. Kế hoạch không giả định vay mới.
Mục tiêu cưới tính quỹ đến hết tháng trước ngày cưới; vàng dự kiến chuyển từ tiền mặt sang giá vốn (không tính hai lần), tối đa 1 chỉ/tháng sau khi dự báo hết nợ thẻ. Phương án tiết giảm chỉ áp dụng khi chọn rõ ràng. Kế hoạch không tự ghi giao dịch, không thay thế báo giá, không khẳng định đã thanh toán.
Chuyển tháng đầu kỳ cần đối soát lại tiền mặt, vàng đầu kỳ, số dư thẻ, nghĩa vụ còn lại. Dòng tiền giả định theo tháng không bảo đảm thu nhập đến trước hạn cụ thể.

## Riêng tư
Repo công khai chỉ chứa mã nguồn và kiểm thử tổng hợp. Không đưa file kế hoạch thật, giao dịch hay sao kê vào Git. Dữ liệu lưu trong localStorage của từng origin/trình duyệt; không có máy chủ tài chính, đăng nhập hay tự đồng bộ giữa máy. Sao lưu định kỳ và bảo vệ file JSON như tài liệu ngân hàng. Đừng lưu dữ liệu thật trên trình duyệt dùng chung.
