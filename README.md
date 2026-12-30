# FinPath · Tài chính cá nhân

FinPath (trước đây là FlowForge) là ứng dụng quản lý tài chính local-first bằng React/TypeScript/Vite. Dữ liệu không nằm trong repository và không gửi lên máy chủ.

## Chạy
```sh
npm ci
npm run dev
npm test
npm run lint
npm run build
npx playwright install chromium
npm run test:ui
```
Node.js 24. Mở đúng địa chỉ và profile trình duyệt đã dùng trước đây.
Vite bật strict port: nếu cổng đang dùng bị chiếm, dừng bản cũ và khởi động lại đúng cổng (ví dụ `npm run dev -- --port 5173 --strictPort`; thay 5173 bằng cổng trước đây). Đổi cổng, tên máy localhost/127.0.0.1 hoặc profile có thể mở một kho khác, không có nghĩa là mất dữ liệu. Trước nâng cấp, xuất bản sao riêng tư ngoài trình duyệt. Sau nâng cấp, kiểm tra một giao dịch, một số dư và một tổng dự báo rồi mới chuyển Sheets sang chỉ đọc.

## Thiết lập, di trú, sao lưu
- Đổi tên không đổi địa chỉ trình duyệt, tên kho IndexedDB `flowforge-finance`, khóa localStorage `flowforge.*` hay schema. Bản sao cũ vẫn nhập được. Bản mới mở kho IndexedDB lưu tài liệu schema 2; tự di trú các khóa localStorage cũ một lần, giữ nguyên bản dữ liệu gốc. Nếu dữ liệu cũ sai định dạng, dừng và cung cấp tải dữ liệu gốc/khôi phục từ bản hợp lệ, không lọc bỏ bản ghi.
- Dữ liệu chính được cập nhật trong giao dịch IndexedDB nguyên tử; bản sao theo ngày khi mở app là bổ sung, lỗi dung lượng không ngăn đọc/xuất bản chính hợp lệ. Khi một thay đổi không ghi được cả dữ liệu và lịch sử, không ghi đè bản trước; cập nhật đa tab được đồng bộ qua BroadcastChannel và khi lấy lại focus. Sửa cùng bản ghi đã thay đổi ở tab khác bị từ chối. Không chạy song song phiên bản cũ.
- Trang Dữ liệu & sao lưu có xuất JSON v2, xem số lượng trước khi khôi phục, lịch sử tối đa 20 bản trước đổi và 7 bản theo ngày (giảm theo dung lượng). Bản sao nội bộ chỉ tồn tại trong trình duyệt và khi app được mở/sử dụng; không thay thế backup ngoài thiết bị. File xuất chứa dữ liệu tài chính, không gửi công khai. Không có đồng bộ đa thiết bị tự động. Có thể yêu cầu trình duyệt lưu bền vững trong Data Center; quyền này không chống được việc xóa dữ liệu thủ công.
- File JSON trên 20 MB cần xác nhận trước khi đọc (có thể cần nhiều bộ nhớ), không bị từ chối chỉ vì dung lượng; xác minh schema và xem trước trước khi ghi. File kế hoạch phiên bản 1 vẫn nạp riêng ở Tổng quan hoặc Dữ liệu; toàn bộ dữ liệu cũ v1 cũng nhập qua Data Center với xem trước. Kế hoạch thay thế không làm mất nhật ký, và ràng buộc liên kết phải hợp lệ.

## Nghiệp vụ
- Ngân sách kế hoạch là một nguồn duy nhất; mức giảm tháng đầu áp dụng đồng nhất cho dự báo, tổng trần và mức chi thêm, tự đặt lại khi đổi mốc. Chi thêm giữ riêng chi cố định chưa ghi, không cộng lương chưa nhận. Giao dịch thực tế tách khỏi dự báo; khoản tương lai từ dữ liệu cũ có nhãn dự kiến, không tính thực chi. Trả góp, thẻ, chi cưới và vàng có thể ghi giao dịch liên kết, không tự chuyển tiền. Khoản trả đã ghi trước sổ vẫn được giữ, không cộng trùng. Nếu có ngày trả trước mốc dự báo đã xác nhận, khoản trả thủ công được loại khỏi lịch kỳ tương lai; chưa biết ngày không tự suy ra. Khoản định kỳ có thể chọn danh mục kế hoạch và giữ ID qua đổi tên. Số dư thẻ xác nhận cần đối chiếu sao kê/app, không tự suy ra từ giao dịch.
- Dự báo 36 tháng: tiền thanh toán đầu kỳ đã xác nhận chỉ bù nghĩa vụ và tối thiểu thẻ nếu thu không đủ, còn lại giữ riêng; sinh hoạt, nghĩa vụ, bù thiếu trước đó, khoản tối thiểu thẻ đã biết, đệm, trả thêm thẻ, tích lũy. Lãi tháng tham chiếu APR/12, thực tế theo hợp đồng/ngày; tối thiểu không cộng vào dư nợ lần nữa. Thiếu được cảnh báo, không giả định khoản vay mới; dư nợ theo lịch không bao gồm chênh thiếu tiền được theo dõi riêng.
- Kiểm tra thanh khoản theo ngày cần ngày nhận lương/thưởng và tiền thanh toán đầu kỳ đã xác nhận; nếu thiếu thì báo chưa đủ căn cứ. Chi chưa biết ngày được phân bổ ước tính. Thu cùng ngày giả định đến trước chi; cần xác minh giờ thực tế. Không khẳng định đủ tiền trước hạn chỉ vì tổng tháng dương. Khoản tối thiểu thiếu là rủi ro đúng hạn, không giả định đã trả hay trừ lần nữa tháng sau.
- Chế độ mục tiêu: ưu tiên đủ số chỉ vàng hoặc tổng ngân sách cưới; ngày cưới có thể để trống. Mốc lịch sử từ dữ liệu cũ được giữ nguyên nhưng không giả định dự báo quá khứ; mục tiêu trống hoặc chưa nhập giá vàng không báo đã đạt. Quỹ cưới và giá vốn vàng không tính hai lần. Số chỉ vàng có thể tới 0,01 chỉ; số tiền được làm tròn VND, tùy chọn mức mua 0,01–1 chỉ mỗi tháng, không mua vượt mục tiêu. Nhật ký thực tế không tự ghi từ dự báo. Tiền cho mục tiêu khác phải xác nhận riêng.
- Đối soát: chốt tháng đã kết thúc nếu số dư thực tế khớp nhật ký, khóa thêm/sửa/xóa; mở lại tháng mới nhất cần xác nhận. Cho phép dùng số dư đã chốt làm tiền thanh toán đầu kỳ sau, phải đối chiếu lại thẻ và quỹ cưới riêng.

## Kiểm thử và riêng tư
CI chạy nghiệp vụ, 250 kịch bản bất biến tài chính, lint, build, browser smoke đa kích thước và các luồng nhập/ghi/khôi phục. Fixture tổng hợp không chứa dữ liệu cá nhân. Không có đăng nhập, đồng bộ máy chủ hoặc thực hiện thanh toán thực.
