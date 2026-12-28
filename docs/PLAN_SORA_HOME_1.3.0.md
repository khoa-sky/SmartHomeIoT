# Sora Home 1.3.0 — Sửa firmware và hoàn thiện Web responsive PWA

**Ngày lập** 26/12/2026 · **Trạng thái** Web và API chính 1.3.0 đã lên VPS, ESP32 đã gửi dữ liệu qua điểm phát 4G cố định, chờ kiểm chứng điều khiển qua 4G và nguồn độc lập

[Bảng tiến độ](progress/index.html) · [Quy tắc dự án](TEAM_WORKFLOW_AND_GIT_RULES.md) · [Hợp đồng dữ liệu](MQTT_API_CONTRACT.md) · [Đặc tả Wi-Fi](WIFI_SPEC.md) · [Quyết định chuyển sang Web](memory/DECISIONS.md)

Kế hoạch này ghi lại phạm vi đã chọn và công việc cần làm. Các ô bên dưới là danh sách nghiệm thu. Bảng tiến độ chính thức nằm trong `docs/progress/data.js`. Việc lưu kế hoạch không cấp quyền nạp bo, thay đổi dữ liệu hay phát hành.

## Bắt đầu tại đây khi người dùng đã cắm USB

### Cập nhật ngày 27/12 · Ưu tiên khi tiếp quản

Bản cố định 6f2c28f9 chỉ kết nối điểm phát 4G đã cấp. Không dùng portal, BLE, danh sách Wi-Fi hay mạng dự phòng trên bo này. Bật điểm phát 2,4 GHz trước khi cấp nguồn. Không tự nạp lại bản cũ. [Biên bản COM5](progress/evidence/SORA-130-COM5.md). Các nội dung quét và chọn Wi-Fi bên dưới chỉ áp dụng cho bản trước. Không tick các ca này cho bản cố định. Kiểm tra dữ liệu thật, điều khiển có giám sát, phục hồi khi bật lại điểm phát và chạy bền.

### Mốc tham khảo 26/12/2026

**Đọc trước khi thao tác.** Checkout điều phối chứa tài liệu này. Mã tích hợp đã lưu ở **`D:/sora130`**, nhánh `integration/sora-1.3.0`, commit cục bộ **`ecdce00`** ([Web gia đình 1.3.0](progress/evidence/SORA-130-family.md)). Chưa merge master hoặc push. Kiểm tra `git -C D:/sora130 status -sb` và `git -C D:/sora130 log -1 --oneline`. Nếu đường dẫn thay đổi, tìm bằng `git worktree list` và commit trên. Không chép lại nền cũ ở mục 2 lên bản tích hợp. Các checkout agent D:/f130, D:/sa130 và D:/sora130-web chỉ là nguồn đối chiếu.

| Mốc | Đã kiểm chứng | Việc tiếp theo |
|---|---|---|
| M0 | Đã lưu mã tích hợp và chia checkout | Giữ nguyên mã nguồn và thay đổi chưa commit ở checkout khác |
| M1–M2 | Đã nạp và kiểm tra khởi động trên COM5 ngày 27/12 | Tiếp tục USB-1 đến USB-5 theo biên bản COM5 |
| M3 | Edge đã thử 6 trang ở 13 kích thước, Chrome đã thử đăng nhập màn hình nhỏ | Xem lại trên điện thoại thật, gồm bàn phím ảo, chế độ ngang, vùng an toàn và tốc độ |
| M4–M6 | Có PWA, Web Push, trang Wi-Fi và thử mô phỏng | Cài PWA trên Android Chrome và iPhone Safari thật. Thử Push khi đóng ứng dụng, từ chối, đăng xuất, mất mạng, rồi chạy H1–H7, W1–W7 và [đối chiếu 48 ca](WIFI_SPEC.md) |
| M7 | [Preview HTTPS](https://preview.smarthome-4ae.duckdns.org/) chạy độc lập với Web chính 1.3.0 | Giữ cách ly. Kiểm tra lại trước khi dùng, xem [minh chứng và giới hạn](progress/evidence/SORA-130-preview.md) |
| M8 | Chưa nghiệm thu | Đo thật hai chiều, kiểm tra cơ cấu có người giám sát, tự phục hồi, chạy bền tối thiểu 24 giờ và lưu bằng chứng |

**Phân biệt hai môi trường.** Preview có nhãn “Chế độ mô phỏng”, DB, broker MQTT, tài khoản và khóa riêng. Nút đèn tại đây chỉ đổi trạng thái giả lập. Wi-Fi mẫu chạy trong tab, không phản ánh mạng ESP32. Không nạp cấu hình của simulator lên bo. Dùng [Web gia đình](https://smarthome-4ae.duckdns.org/) để xác minh kết nối thật lần đầu nếu tương thích. Đối chiếu đúng broker, topic, nhận dạng thiết bị và quyền trước khi thử. Chỉ một hệ thống có đường phát lệnh thật. Web và API gia đình đã chạy 1.3.0. Kiểm tra dữ liệu mới trước khi thử điều khiển. Không tự nạp lại bo, khôi phục DB hoặc triển khai lại. Web Push chưa cấu hình khóa trên máy chủ chính. Đèn tự bật khi có chuyển động, giữ sáng đến khi tắt thủ công. Không thêm tự tắt.

**Firmware.** Đọc `D:/sora130/1-firmware-esp32/HANDOFF_CHECKLIST.md` mục 1.3.0. Không nạp ảnh probe hoặc ảnh cũ. Dùng mã nguồn tích hợp và cấu hình riêng đã đối chiếu với đúng bo, biên dịch ngoài Git. NVS cũ 504 byte mỗi bản ghi, định dạng mới 512 byte. Sao lưu cả flash, NVS, ứng dụng và phân vùng trước mọi thay đổi. Nếu cần quay lui, kiểm tra tương thích NVS trước khi phục hồi cấu hình từ bản sao đúng bo. Chỉ khi cần nhập mạng ưu tiên một lần và đã xác minh thông tin, bật `SORA_IMPORT_INITIAL_WIFI_ONCE=1` trong cấu hình riêng trước lần chạy đầu. Không tự ghi đè mật khẩu, hồ sơ đầy hoặc danh sách đã xóa chủ đích. Nếu không có mạng Kinn ở nơi cắm USB, dùng mạng thử được phép và ghi rõ ca Kinn còn chờ.

**Trình tự ưu tiên.** Agent firmware giữ độc quyền cổng COM và làm M1. Agent Web/API xác minh đường dữ liệu thật ở chế độ chỉ đọc. Agent QA chuẩn bị ca điện thoại và theo dõi thời gian. Sau M1, thực hiện USB-1 đến USB-5 bên dưới. Nếu có trở ngại, tiếp tục những ca độc lập. Đừng dùng trạng thái “đã kết nối” trên Preview thay cho kết quả bo.

**Câu giao việc cho phiên sau** (người dùng gửi khi đã sẵn sàng)

> Đã cắm USB bo Sora Home. Đọc docs/PLAN_SORA_HOME_1.3.0.md, điều phối các agent và thực hiện đến M8. Cho phép chẩn đoán, sao lưu, sửa và nạp riêng ứng dụng lên đúng bo đã xác minh, giữ NVS và triển khai VPS thử song song. Báo mình khi cần thao tác vật lý hoặc thử trên điện thoại.

Đây là câu mẫu, chỉ có hiệu lực khi người dùng giao việc. Việc cắm USB không tự khởi chạy agent. Nếu người dùng chỉ yêu cầu kiểm tra, giới hạn ở chẩn đoán. Không coi việc cắm bo là xác nhận an toàn để chạy bơm, servo hay còi.

### Ưu tiên số 1 khi đã cắm USB — điều khiển được bo thật qua VPS

Agent 01, 02 và 06 phối hợp kiểm chứng ngay khi có bo, dùng Web hiện hành nếu tương thích, rồi lặp lại trên bản thử trước M8. Không chờ hoàn thiện giao diện mới bắt đầu khôi phục kết nối. Báo người dùng ngay khi đã xác minh điều khiển từ xa. Duy trì một đường gửi lệnh duy nhất tại mỗi thời điểm.

| Ca | Cách kiểm tra và điều kiện đạt |
|---|---|
| USB-1 · Quét bằng ESP32 | Từ trang cấu hình của bo, gọi `wifi.scan` và đọc `wifi.scan.result` tới khi hoàn tất. Xác minh danh sách thực có mạng thử 2,4 GHz đang phát, có mức tín hiệu RSSI, có thể chọn mạng và quét lại được. Kiểm tra trường hợp ngoại tuyến. Không dùng danh sách của máy tính hoặc hồ sơ NVS để thay cho kết quả quét. |
| USB-2 · Vào mạng | Ưu tiên Kinn khi ở trong vùng phủ sóng. Xác nhận bo nhận IP, phân giải được tên máy chủ, có giờ hợp lệ và kết nối MQTT qua TLS với chứng chỉ được xác minh. Nếu Kinn ở xa, dùng mạng thử được phép, giữ hồ sơ Kinn và ghi riêng kết quả của từng mạng. Không tự nối mạng lạ. |
| USB-3 · VPS nhận dữ liệu | Đối chiếu Serial, phiên MQTT và dữ liệu trên VPS của đúng bo. Xác nhận ít nhất 3 bản tin thật có thời điểm tăng sau khi kết nối, tiếp tục quan sát 60 giây không chuyển ngoại tuyến. Web nhận cập nhật mới qua SignalR, cho phép thao tác với tài khoản đủ quyền. Không dùng dữ liệu mô phỏng, bản tin lưu cũ hoặc chỉ báo broker khỏe làm bằng chứng. |
| USB-4 · Điều khiển hai chiều | Khi người giám sát xác nhận an toàn, mở Web HTTPS từ điện thoại dùng 4G/5G, tắt Wi-Fi điện thoại. Ghi trạng thái đèn ban đầu. Dùng nút trên Web gửi `LIGHT` với `ON` hoặc `OFF` để đổi trạng thái rồi trả về ban đầu. Mỗi chiều phải có đèn thật thay đổi, Telemetry mới với `lightOn` tương ứng và Web tự cập nhật. Loại trừ PIR tự bật đèn. Không tính thao tác chỉ có phản hồi HTTP hoặc broker nhận lệnh. Không tự thử bơm, servo hay còi trong ca này. |
| USB-5 · Dùng độc lập | Sau khi người dùng chuyển bo sang nguồn phù hợp, không phụ thuộc USB máy tính, kiểm tra tự nối lại và lặp USB-3, USB-4. Thử ngắt và khôi phục mạng có kiểm soát. Trong lúc mất kết nối, Web khóa lệnh, khi có mạng lại không phát lại lệnh cũ. |

Nếu một ca chưa đạt, xác định điểm đứt, sửa trong phạm vi được giao rồi chạy lại ca lỗi và toàn bộ các bước phụ thuộc. Khi cần thao tác tại chỗ, chỉ yêu cầu phần người dùng phải làm. Nếu chỉ thử được mạng khác, ghi **đã điều khiển qua mạng thử, chờ kiểm chứng Kinn**. Nếu thiếu quan sát đèn thật hoặc chưa thử mạng di động, ghi **chưa nghiệm thu điều khiển từ xa**. Không đánh dấu đạt bằng suy đoán.

Ghi bằng chứng cho từng ca gồm thời điểm, phiên bản firmware, số mạng thấy được, RSSI mạng thử, thời gian nối lại, thời điểm VPS nhận Telemetry, trạng thái đèn trước và sau, kết quả quan sát thật và URL Web có thể sử dụng. Che thông tin riêng. Không để bo ở mạng thử làm mất ưu tiên Kinn hoặc phụ thuộc máy tính khi bàn giao.

### Phiên mới tự xác định điểm tiếp tục

1. Đọc [quy trình tiếp quản](memory/README.md), PROJECT_CONTEXT, CURRENT_TASK, DECISIONS và checkpoint cục bộ. Kiểm tra AGENTS.md, quy tắc Git, hợp đồng MQTT, bảng tiến độ và nhật ký mới nhất. Đối chiếu M0–M8 với minh chứng. Bắt đầu ở phần thiếu đầu tiên, không nạp lại hay triển khai lại mốc đã đạt nếu đích vẫn khớp.
2. Xác minh đúng checkout ở mục 2 và các phiên đang chạy. Không chạm thay đổi dở của người khác. Ghi checkpoint trước khi sửa. Điều phối theo mục 4 và 13, chỉ Agent 01 giữ cổng COM. Tiếp tục Web, API và QA độc lập nếu bo chưa sẵn sàng.
3. Chạy các lệnh PowerShell dưới đây từ checkout chính để **liệt kê** cổng và công cụ. Không mặc định COM6, không tự chọn cổng đầu tiên.

```powershell
git worktree list
git status --short
Get-CimInstance Win32_SerialPort | Select-Object DeviceID, Name
[System.IO.Ports.SerialPort]::GetPortNames()
arduino-cli board list
arduino-cli core list
$arduinoData = (arduino-cli config get directories.data).Trim()
$espTool = Join-Path $arduinoData 'packages/esp32/tools/esptool_py/5.3.1/esptool.exe'
if (Test-Path -LiteralPath $espTool) { & $espTool version }
```

Ngày 26/12/2026 đã kiểm tra Arduino CLI dùng `D:/ArduinoData/Arduino15`, core ESP32 4.0.0 và esptool 5.3.1. Python mặc định thiếu esptool và pyserial. Dùng esptool đi kèm core và SerialPort của Windows. Nếu đổi môi trường, tìm đúng phiên bản trong thư mục tools, kiểm tra trước khi dùng.

### Trình tự xử lý bo và khôi phục

| Bước | Agent thực hiện | Khi nào cần người dùng |
|---|---|---|
| Nhận diện | Đối chiếu cổng USB, thông tin chip, flash và định danh riêng với hồ sơ COM6 cũ. Bo trước đây là ESP32-D0WD-V3 16 MB. Không công khai định danh. | Không thấy cổng, cáp chỉ sạc, cổng bị chiếm hoặc còn nhiều bo không phân biệt được. Không đóng tiến trình khác. |
| Thu bằng chứng | Đọc Serial 115200 ít nhất 180 giây trước khi dùng công cụ có thể reset. Giữ DTR/RTS tắt khi mở cổng nếu có thể. Ghi nhận reset, trạng thái Wi-Fi và dịch vụ. Đóng Serial trước khi dùng esptool. | Cần nhấn BOOT/RESET nếu tự vào chế độ nạp thất bại, hoặc cần kiểm tra nguồn và cảm biến. |
| Chẩn đoán | So sánh thời điểm Telemetry mới nhất và log broker với log bo. Xác minh hồ sơ Kinn tại chỗ qua giao diện được phép. Phân biệt không thấy mạng, chưa có IP, lỗi đồng hồ, DNS, TLS và MQTT. | Nếu bo được mang sang nơi không có Kinn, thử mạng được phép tại chỗ và giữ ca Kinn chờ kiểm tra tại đúng địa điểm. |
| Sao lưu | Sau khi xác minh đúng bo, đọc flash, bảng phân vùng, NVS và ứng dụng đang chạy. Kiểm tra kích thước, hash, vị trí ứng dụng và cách quay lui. Lưu riêng theo lần đo, không ghi đè bản cũ. | Nếu định danh, phân vùng hoặc bản sao không khớp, dừng riêng bước ghi bo. |
| Sửa và nạp | Làm mục 6. Kiểm thử hợp đồng và biên dịch bản có cấu hình riêng. Kiểm tra image-info, dung lượng và địa chỉ theo phân vùng thực tế. Chỉ ghi vùng ứng dụng, xác minh sau ghi và đọc lại log. | Chỉ nạp khi có quyền và an toàn để reset. Không xóa toàn bộ flash hoặc NVS để xử lý lỗi kết nối. |
| Xác nhận | Kiểm tra dữ liệu có thời điểm mới và tăng liên tục, đối chiếu Web, MQTT, PostgreSQL. Nếu lỗi khởi động hoặc mất chức năng an toàn, dừng thử và khôi phục ứng dụng đã sao lưu khi còn xác minh được đúng đích. | Cần người giám sát thao tác thiết bị thật, thử mất điện, router và điện thoại. |

**Tránh nạp nhầm.** `compile_firmware.ps1` tạo bản kiểm tra không có cấu hình thật hoặc dùng dữ liệu giả. Không nạp bản đó. [Hồ sơ NET120](progress/evidence/NET-001-v120.md) ghi cấu hình lịch sử `esp32:esp32:esp32:FlashSize=16M,PartitionScheme=app3M_fat9M_16MB`. Bản riêng tại `D:/SoraHome-private/NET120-resume/build` có SHA-256 ứng dụng `2e7f197fcab268812d2883035d3bfcbabada553096bd7d6da248e54789a07a88`. Đây là mốc đối chiếu. Khi sửa mã, biên dịch lại và ghi hash mới. Không nạp tệp merged, bootloader hay bảng phân vùng theo địa chỉ đoán trước.

### Khi kết thúc hoặc bị gián đoạn

Ghi checkpoint và tracker với mốc đã đạt, phần đang chờ, lệnh đã lược dữ liệu riêng, fingerprint và cách khôi phục. Báo người dùng ngắn gọn kết quả bo, trạng thái Kinn/MQTT, địa chỉ Web thử nếu có, kết quả Android/iPhone và thao tác vật lý còn thiếu. Không đánh dấu M8 nếu chưa thử bo, điện thoại thật và chạy bền 24 giờ.

## 1. Mục tiêu phiên bản 1.3.0

Người dùng mở Sora Home trên máy tính, Android hoặc iPhone, có thể thêm ứng dụng vào màn hình chính, cấu hình Wi-Fi và điều khiển thiết bị mà không cần APK.

| Thành phần | Kết quả cần đạt |
|---|---|
| ESP32 | Tự nối lại sau mất mạng và mất điện, chẩn đoán được từng bước |
| Wi-Fi | ESP32 tự dò và nối các mạng đã lưu, cho người dùng chọn mạng mới như trên điện thoại. Tối đa 5 mạng, Kinn là ưu tiên ban đầu của bo này |
| Web | Hoàn thiện sáu màn hình từ Web 1.2.1, tối ưu chuột và cảm ứng |
| PWA | Cài lên màn hình chính, có giao diện dự phòng và cập nhật an toàn |
| Web Push | Báo cháy mới, mất kết nối và kết nối lại trên nền tảng hỗ trợ |
| Backend | Đồng bộ dữ liệu thật, quản lý quyền và đăng ký nhận thông báo |
| VPS | Chạy bản thử song song trên địa chỉ HTTPS riêng |
| React Native | Dừng phát triển, giữ mã và APK 1.2.0 mã 15 để đối chiếu |
| OTA | Tách sang đợt tiếp theo, lần này dùng USB |

### Nguyên tắc bắt buộc

- Giữ nguyên 15 trường Telemetry và 5 lệnh MQTT `LIGHT`, `PIR_LOCK`, `SERVO`, `PUMP`, `ALARM_TEST`.
- Duy trì tự động hóa và cảnh báo tại bo khi mất Internet. Không tự gửi lại lệnh cũ sau khi kết nối lại.
- Không ghi mật khẩu Wi-Fi, MQTT, token, khóa thiết bị hoặc mã ghép vào Git, ảnh, nhật ký hoặc minh chứng.
- Phân biệt kết quả mô phỏng, kiểm thử nhánh, tích hợp và nghiệm thu vật lý.
- Giữ Web 1.2.1 hoạt động trong suốt đợt thử. Không xóa mã hoặc APK cũ.

## 2. Hiện trạng và vấn đề cần xử lý

### Firmware

[Bản gần nhất có bằng chứng nạp qua COM6](progress/evidence/NET-001-v115.md) là 1.1.5. [NET120](progress/evidence/NET-001-v120.md) đã biên dịch, chưa xác nhận nạp lên bo. Người dùng có thể kết nối bo qua USB. Cần xác minh đúng bo và phiên bản trước khi thao tác.

| Mã | Phát hiện | Ưu tiên |
|---|---|---|
| FW-01 | Chỉ nhập mạng cấu hình sẵn khi danh sách NVS trống | P0 |
| FW-02 | Bản 1.1.5 có thể chuyển mạng sau 30 giây trong khi Bluetooth giữ RAM tới 45 giây trước TLS | P0 |
| FW-03 | Nhật ký từng ghi nhận hai hồ sơ. Chưa xác nhận Kinn có trong danh sách hiện tại | P0 |
| FW-04 | Thiếu giờ hợp lệ có thể chặn kết nối MQTT bảo mật | P0 |
| FW-05 | LCD chưa phân biệt đầy đủ lỗi mạng và dịch vụ | P1 |
| FW-06 | Chưa nghiệm thu tự phục hồi sau mất điện và đổi router | P0 |
| FW-07 | Chưa có OTA trên bản 1.1.5 | P2 |

Tại lần kiểm tra 12:43 ngày 26/12/2026, dữ liệu gần nhất trên VPS là 16:49:44 ngày 25/12, giờ Việt Nam. Cờ cháy trong bản tin cũ chưa xác nhận tình trạng hiện tại. Mô phỏng hai thứ tự mạng cho thấy vẫn có thể thử TLS sau khoảng 51 hoặc 62 giây. Kết nối TLS từ máy phát triển đã thành công. Cần log tại bo để kết luận nguyên nhân.

### Web và ứng dụng

[Web 1.2.1](progress/evidence/V111-008-web121.md) có bố cục responsive cơ bản và menu tự mở trên desktop. Còn thiếu nghiệm thu điện thoại thật, PWA, thông báo nền, quy trình đổi Wi-Fi hoàn toàn bằng trình duyệt và kiểm thử cập nhật qua mạng di động.

| Nền mã cần đối chiếu | Checkout |
|---|---|
| Firmware NET120 | `D:/rf120` |
| Web 1.2.1 | `D:/w12` |
| Backend trên VPS | `D:/sa120` |
| React Native lưu trữ | `D:/m12` |
| Điều phối và tài liệu | `C:/Users/PC/orca/SmartHomeIoT` |

Có thay đổi cục bộ chưa hợp nhất. Không tạo nhánh chỉ từ HEAD rồi bỏ sót phần đang chạy. Kiểm tra tiến trình, trạng thái Git, fingerprint và quyền tiếp quản trước khi chia checkout.

## 3. Kiến trúc đích

```mermaid
flowchart TD
    A[Máy tính] --> D[Sora Home Web Responsive PWA]
    B[Android Chrome] --> D
    C[iPhone Safari] --> D
    D --> E[HTTPS API và SignalR]
    E --> F[Backend C#]
    F --> G[(PostgreSQL)]
    F --> H[MQTT TLS]
    H <--> I[ESP32]
    F --> J[Web Push]
    J --> B
    J --> C
    B -. Cấu hình tại chỗ .-> K[ESP32 Access Point]
    C -. Cấu hình tại chỗ .-> K
    K --> I
    I --> L[Cảm biến và thiết bị]
    I --> M[Cảnh báo tại chỗ]
```

Dùng chung React cho cả ba nền tảng. Giữ C#, PostgreSQL, MQTT và SignalR. Cấu hình lần đầu qua trang nội bộ của ESP32, không phụ thuộc Web Bluetooth. Web Push sử dụng Service Worker và VAPID. Chuông tại bo luôn độc lập với thông báo điện thoại.

## 4. Phân công và quyền sở hữu

| Agent | Trách nhiệm và phạm vi sửa | Ưu tiên |
|---|---|---|
| 00 | Kiến trúc, điều phối, tài liệu, tracker, tích hợp | P0 |
| 01 | Firmware ESP32, NVS, LCD và trang nội bộ trên bo | P0 |
| 02 | Backend C#, migration, API và kiểm thử API | P0 |
| 03 | App.jsx, điều hướng, các trang, CSS chung và tích hợp giao diện | P0 |
| 04 | index.html, main.jsx, manifest, Service Worker, tài nguyên PWA và mô-đun Push | P1 |
| 05 | NetworkManager, BrowserLink, dịch vụ Wi-Fi và CSS riêng | P0 |
| 06 | Kiểm thử tích hợp, kiểm thử trình duyệt, ma trận và bằng chứng QA | P0 |
| 07 | Docker, Caddy, VPS, phát hành và khôi phục | P1 |

Mỗi agent dùng một checkout và nhánh riêng. Nếu số phiên chạy đồng thời có hạn, thực hiện theo đợt ở mục 13. Không sửa chồng file. Agent 04 và 05 bàn giao component cùng giao diện gọi cho Agent 03. Agent 00 xử lý xung đột trên nhánh tích hợp. Agent 06 gửi bằng chứng để điều phối cập nhật tài liệu chung.

## 5. Agent 00 — Điều phối dự án

- [ ] Kiểm tra tài liệu bàn giao, quyền sửa, checkout, thay đổi chưa commit và tiến trình đang chạy.
- [ ] Tạo điểm khôi phục cho từng nền mã, lưu riêng cấu hình bí mật và đối chiếu image Backend với VPS.
- [ ] Tạo nhánh `integration/sora-1.3.0` và checkout riêng từ các nền đã xác nhận.
- [ ] Chốt hợp đồng API Push, quy tắc xác nhận lệnh và trạng thái kết nối trước khi tích hợp.
- [ ] Cập nhật đặc tả Wi-Fi, hướng dẫn sử dụng Android và iPhone, giữ lịch sử APK.
- [ ] Tổng hợp kết quả, phân loại lỗi, quản lý phát hành thử và nghiệm thu.

Mỗi agent đọc quy tắc dự án, tài liệu Git và hợp đồng MQTT trước khi sửa. Khi làm UI, đọc đủ frontend-design, web-design-guidelines và vercel-react-best-practices. Ghi checkpoint lúc bắt đầu, sau thay đổi, sau kiểm thử, trước và sau thao tác bên ngoài, khi bị chặn và khi bàn giao.

| ID hiện có | Nội dung theo dõi |
|---|---|
| NET-001 | Firmware, cấu hình và phục hồi Wi-Fi |
| V111-004 | Trạng thái và xác nhận lệnh |
| V111-008 | Giao diện |
| V111-010 | Cảnh báo tại chỗ và Web Push |
| V111-011 | Responsive và PWA |
| V111-012 | Lịch sử iOS riêng, ngoài phạm vi phát triển |

Giữ ID ổn định, tăng revision khi thay đổi nội dung hoặc bằng chứng. Kiểm tra phụ thuộc về cô lập thiết bị và quyền thành viên trước khi mở rộng ngoài nhóm thử.

## 6. Agent 01 — Sửa firmware ESP32

**Nhánh đề xuất** `feat/esp32-network-130` · **P0**

### 6.1. Chẩn đoán trước khi nạp

- [ ] Xác minh cổng COM, bo, phiên bản, kích thước flash và bảng phân vùng.
- [ ] Sao lưu flash, NVS và ứng dụng tại vị trí riêng tư. Kiểm tra SHA-256, chuẩn bị phương án phục hồi.
- [ ] Ghi log khởi động tối thiểu 180 giây, kiểm tra reset, watchdog và sụt áp.
- [ ] Xác minh số hồ sơ, thứ tự Kinn và tính nhất quán của cấu hình tại máy, không xuất mật khẩu.
- [ ] Ghi nhận nguyên nhân ngắt STA, cấp IP, DNS, NTP, TLS, MQTT, heap trống và khối RAM lớn nhất khi BLE hoạt động.
- [ ] Đối chiếu cảm biến lửa với tình trạng thực tế, ưu tiên an toàn trước thử cơ cấu.

Chỉ nạp sau khi đã chẩn đoán, sao lưu và xác minh phân vùng. Nạp riêng vùng ứng dụng, giữ NVS. Nếu không khởi động hoặc mất chức năng an toàn, dừng thử, phục hồi bản ứng dụng đã xác minh và kiểm tra lại cấu hình.

### 6.2. Quản lý Wi-Fi

1. Đọc hồ sơ NVS hợp lệ mới nhất. Phân biệt lỗi đọc, danh sách rỗng và mạng bị xóa chủ động.
2. Trong lần chuyển đổi cho bo này, nếu thiếu Kinn thì thêm từ cấu hình riêng đã xác minh. Đặt Kinn ở vị trí ưu tiên ban đầu.
3. Nếu đủ 5 mạng, yêu cầu chủ thiết bị chọn hồ sơ thay thế. Không ghi đè hoặc xóa âm thầm.
4. Thử lần lượt mạng hợp lệ khi mạng ưu tiên không khả dụng. Cho phép đổi thứ tự và xóa Kinn bình thường.
5. Chỉ chạy bước chuyển đổi một lần. Không tự thêm lại mạng đã xóa sau khi khởi động.
6. Thử hồ sơ mới trước khi lưu. Giữ bản hợp lệ để quay lui khi thử thất bại hoặc mất điện.

### 6.2.1. Tự dò và kết nối khi đổi địa điểm

**Agent 01** xử lý quét, chọn mạng và lưu hồ sơ trên ESP32. **Agent 05** dùng cùng quy tắc trên Web và phối hợp với Agent 01 cho trang tại chỗ. **Agent 06** kiểm tra các ca W1–W7 ở mục 11.

| Tình huống | Hành vi cần có |
|---|---|
| Cấp nguồn hoặc mất Wi-Fi | ESP32 tự quét mạng 2,4 GHz, đối chiếu chính xác tên mạng với hồ sơ đã lưu. Không cần mở Web để kích hoạt tự nối. |
| Thấy nhiều mạng đã lưu | Thử theo thứ tự ưu tiên của người dùng, chỉ tự thử mạng bật “Tự động kết nối”. Nếu thất bại, thử mạng phù hợp tiếp theo. |
| Chỉ thấy mạng mới | Hiển thị danh sách trên trang tại chỗ, chờ người dùng chọn. Không tự vào mạng lạ kể cả khi mạng mở. Nếu chưa có lựa chọn, quét lại với khoảng chờ tăng dần, cho phép quét ngay bằng tay. |
| Người dùng chọn mạng đã lưu | Dùng thông tin đã lưu, không hỏi lại mật khẩu. Nếu xác thực thất bại, cho sửa mật khẩu và thử lại. |
| Người dùng chọn mạng mới | Yêu cầu mật khẩu nếu mạng được bảo vệ. Thử kết nối trước khi lưu. Nếu sai, cho nhập lại, giữ nguyên các hồ sơ đang dùng. |
| Quay về nơi từng sử dụng | Khi cần nối lại, tự tìm mạng còn lưu và được bật tự nối. Kinn là hồ sơ thông thường, có thể đổi ưu tiên, tắt tự nối hoặc quên. |
| Đã vào Wi-Fi nhưng chưa đến được VPS | Hiển thị riêng hai trạng thái, tiếp tục phục hồi dịch vụ theo mục 6.4. Không quy lỗi sai mật khẩu khi chỉ mất Internet. |

- Lưu lựa chọn **Tự động kết nối** theo từng mạng. Mặc định bật cho hồ sơ cũ và mạng mới. Nếu tắt, vẫn nhớ mạng để người dùng có thể chủ động chọn. Việc tắt không ngắt ngay phiên hiện tại. **Quên mạng** mới xóa hồ sơ, có xác nhận và cảnh báo nếu sẽ mất đường truy cập từ xa.
- Giữ thứ tự đã đặt khi thêm mạng mới. Kết nối thủ công có hiệu lực ngay, không bị cơ chế ưu tiên tự chuyển ngược khi đang dùng ổn định. Chỉ đổi thứ tự khi người dùng yêu cầu.
- Bổ sung cờ `autoConnect` cho từng hồ sơ trong NVS và kênh quản trị Wi-Fi nếu chưa có. Đọc được bản ghi cũ, kiểm tra toàn vẹn và thử mất điện khi chuyển đổi. Phân biệt cờ này với `verified`. Bảo toàn lựa chọn nếu ứng dụng cũ không gửi trường mới. Giữ nguyên 15 trường Telemetry và 5 lệnh điều khiển.
- Quét bất đồng bộ, không ngắt mạng đang dùng chỉ để làm mới danh sách. Nếu đang cấu hình, không chạy hai lần quét hoặc hai yêu cầu đổi mạng đồng thời. Duy trì cảnh báo tại chỗ và cơ chế mở lại mạng tạm khi không có mạng phù hợp.

### 6.3. Tách trạng thái kết nối

```mermaid
flowchart TD
    A[Khởi động] --> B[Đọc hồ sơ NVS]
    B --> S[ESP32 tự quét mạng]
    S --> T{Có mạng đã lưu được tự nối?}
    T -- Có --> C[Thử Wi-Fi theo ưu tiên]
    T -- Không --> U[Mở trang tại chỗ qua mạng tạm]
    U -- Người dùng chọn mạng --> C
    U -- Chưa chọn, chờ rồi dò lại --> S
    C --> D{Có địa chỉ IP?}
    D -- Không --> E[Thử mạng tiếp theo có khoảng chờ]
    E -- Còn mạng phù hợp --> C
    E -- Hết mạng phù hợp --> U
    D -- Có --> F[Kiểm tra DNS và thời gian]
    F --> G{Sẵn sàng TLS?}
    G -- Không --> H[Chờ và thử lại]
    H --> F
    G -- Có --> I[Kết nối MQTT]
    I --> J{MQTT thành công?}
    J -- Có --> K[Gửi Telemetry]
    J -- Không --> L[Chẩn đoán dịch vụ và thử lại]
    L --> F
```

### 6.4. Tự phục hồi

| Tình huống | Xử lý |
|---|---|
| Không tìm thấy mạng hoặc lỗi xác thực | Ghi nguyên nhân, giữ hồ sơ cũ và thử mạng tiếp theo |
| Không nhận IP | Thử lại có giới hạn rồi chuyển hồ sơ |
| Wi-Fi còn nhưng Internet mất | Giữ Wi-Fi, thử lại dịch vụ và duy trì cứu hộ tại chỗ |
| DNS, NTP lỗi | Thử lại phân giải và nhiều máy chủ thời gian, giữ kiểm tra chứng chỉ TLS |
| TLS lỗi | Kiểm tra giờ, chứng chỉ, heap và khối cấp phát lớn nhất |
| MQTT ngắt | Thử lại với khoảng chờ tăng dần có giới hạn, không phát lại lệnh |
| BLE đang cấu hình | Kế thừa NET120, tạm dừng bộ đếm chuyển mạng do chờ dịch vụ. Bảo đảm có cửa sổ cho TLS sau khi BLE rỗi |
| Router hoặc bo khởi động lại | Tự phục hồi từ hồ sơ đã lưu |

### 6.5. LCD và cấu hình tại chỗ

Luân phiên cảm biến và chẩn đoán trong hai dòng 16 ký tự. Ưu tiên tuyệt đối cảnh báo cháy. Không chặn vòng đọc cảm biến hoặc điều khiển tự động.

| Dòng 1 | Dòng 2 |
|---|---|
| WiFi: OK | MQTT: Online |
| WiFi: Offline | Dang thu lai... |
| WiFi: OK | Cho dong bo gio |
| WiFi: OK | Loi ket noi VPS |
| Cai dat WiFi | 192.168.4.1 |

Kế thừa mạng tạm có mật khẩu riêng, mã xác nhận trên LCD và trang nội bộ của NET120. Đóng AP sau 5 phút. Kiểm tra mở lại khi mất Wi-Fi đủ 15 giây và AP đã đóng ít nhất 30 giây. Kiểm thử riêng khi còn Wi-Fi nhưng mất Internet. Không hiển thị mật khẩu Wi-Fi gia đình.

### 6.6. Nghiệm thu firmware

- [ ] Khởi động nguội 10 lần liên tiếp, tự nối Kinn. Mục tiêu mỗi lần trong 90 giây khi hạ tầng bình thường.
- [ ] Thử mất điện, router khởi động lại, mất Wi-Fi, mất Internet và MQTT gián đoạn.
- [ ] Đổi sai mật khẩu vẫn giữ hồ sơ hợp lệ. Xóa Kinn có chủ đích rồi khởi động lại không tự thêm.
- [ ] MQTT hai chiều, Telemetry thật, không thực thi lệnh tồn đọng.
- [ ] Cảnh báo tại chỗ hoạt động ngoại tuyến. Chạy bền tối thiểu 24 giờ, không reset bất thường hoặc suy giảm RAM kéo dài.

## 7. Agent 02 — Backend và Web Push

**Nhánh đề xuất** `feat/backend-push-130` · **P0**

### Trạng thái thiết bị

Dùng thời điểm Backend nhận Telemetry thật. Gói báo ngoại tuyến do Backend phát không làm mới thời điểm này. Giữ ngưỡng cho phép điều khiển hiện hành, tách biệt với ngưỡng gửi Push.

| Trạng thái | Nội dung hiển thị |
|---|---|
| Online | Đang kết nối |
| Stale | Đang chờ dữ liệu mới |
| Offline | Mất kết nối |

### API đề xuất

| Phương thức | Endpoint | Chức năng |
|---|---|---|
| GET | `/api/push/public-key` | Lấy khóa công khai VAPID |
| POST | `/api/push/subscriptions` | Đăng ký trình duyệt |
| DELETE | `/api/push/subscriptions/{id}` | Hủy đăng ký của chính người dùng |
| GET | `/api/push/preferences` | Đọc tùy chọn thông báo |
| PUT | `/api/push/preferences` | Cập nhật tùy chọn |
| POST | `/api/push/test` | Gửi thử cho chính người dùng |

- Xác thực tài khoản, kiểm tra quyền với thiết bị khi đăng ký và khi gửi. Hỗ trợ nhiều điện thoại, tách quyền nhận Push khỏi quyền đổi mạng.
- Giữ khóa VAPID riêng trên máy chủ. Không ghi endpoint hoặc khóa đăng ký vào log. Kiểm tra đích gửi hợp lệ và giới hạn tần suất gửi thử.
- Thu hồi đăng ký khi đăng xuất, mất quyền hoặc endpoint hết hiệu lực. Chống trùng theo sự kiện và đăng ký, kể cả khi dịch vụ khởi động lại.
- Migration PostgreSQL phải có phương án quay lui, kiểm thử trên dữ liệu thử trước.

### Quy tắc gửi mặc định

| Sự kiện | Hành vi |
|---|---|
| Cháy mới từ dữ liệu hợp lệ | Gửi ngay |
| Cháy liên tục | Không gửi lặp theo từng bản tin |
| Mất kết nối | Báo sau 60 giây liên tục |
| Kết nối lại | Báo một lần sau 10 giây ổn định nếu đã báo mất kết nối |
| Dữ liệu cũ, khởi động lại Backend | Không phát lại sự kiện cũ |

Cho phép bật tắt riêng từng nhóm. Web Push chỉ hỗ trợ cảnh báo, không bảo đảm giao ngay khi hệ điều hành hạn chế hoặc điện thoại mất mạng.

### API đổi Wi-Fi

Giữ `POST /api/devices/{id}/network/requests`, xác thực Bearer Admin, gói bảo mật và quyền liên kết riêng với bo. Chỉ xác nhận thành công khi thiết bị phản hồi đúng yêu cầu. Kiểm tra cách ly tài khoản và thiết bị. Chưa mở rộng cho nhiều nhà khi chưa nghiệm thu cô lập dữ liệu.

## 8. Agent 03 — Web responsive và trải nghiệm sử dụng

**Nhánh đề xuất** `feat/web-responsive-130` · **P0**

Giữ màu kem ấm, xanh lá, ảnh minh họa, nút tròn, công tắc và chế độ sáng tối. Dùng từ ngữ dễ hiểu. Không đưa lại tìm kiếm toàn cục hoặc nút ghim menu.

### Bố cục

| Chiều rộng CSS | Bố cục |
|---|---|
| 320–479 px | Một cột chính, thẻ nhỏ có thể ghép đôi nếu đủ chỗ |
| 480–767 px | Một hoặc hai cột |
| 768–1023 px | Máy tính bảng, hai cột |
| 1024–1439 px | Laptop, menu tự mở với con trỏ chính xác |
| Từ 1440 px | Desktop, giới hạn chiều rộng và căn giữa trong vùng nội dung |

Trên điện thoại đặt thanh điều hướng cố định phía dưới với 5 mục trên cùng một hàng. Mục **Thêm** mở Thống kê, Cài đặt, Tài khoản và Hướng dẫn. Giữ điều hướng bằng chạm trên máy tính bảng và hỗ trợ bàn phím trên desktop.

```text
┌─────────────────────────────────────┐
│ Sora Home             Chuông   Ảnh  │
│ ● Đang kết nối                      │
│ Tổng quan ngôi nhà                  │
│ ┌──────────────┐ ┌────────────────┐ │
│ │ Đèn       ◉  │ │ Giàn phơi   ◉  │ │
│ └──────────────┘ └────────────────┘ │
│ Nhiệt độ               Độ ẩm        │
│ Hoạt động gần đây                   │
├─────────────────────────────────────┤
│ Nhà   Thiết bị   Vườn   An ninh  Thêm│
└─────────────────────────────────────┘
```

### Màn hình cần hoàn thiện

| Màn hình | Công việc |
|---|---|
| Đăng nhập | Bàn phím ảo, tự điền, thông báo lỗi |
| Tổng quan | Ưu tiên thông tin và hành động thường dùng, giảm cuộn |
| Thiết bị | Giữ ảnh, nút tròn, trạng thái chờ xác nhận và hết hạn |
| Khu vườn | Độ ẩm đất, bơm, điều khiển và cảnh báo |
| An ninh | Cảm biến, cảnh báo hiện tại và lịch sử |
| Thống kê | Biểu đồ co giãn, chú giải dễ đọc |
| Cài đặt | Căn giữa, đồng nhất chiều rộng và khoảng cách |
| Tài khoản | Chọn avatar mẫu, tải ảnh, đăng xuất. Nêu rõ phạm vi lưu trên trình duyệt |
| Thông báo | Đã đọc, chưa đọc, thời gian và trạng thái |
| Wi-Fi | Tích hợp component của Agent 05 |
| PWA | Tích hợp cài đặt, cập nhật và thông báo của Agent 04 |

### Mất kết nối

- Giữ ảnh, bố cục và vị trí nút. Hiện nhãn nhỏ “Mất kết nối”, khóa thao tác cần dữ liệu mới.
- Hiển thị thời điểm đo cuối. Trạng thái chưa biết không được hiển thị thành đã tắt.
- Giữ truy cập lịch sử khi API khả dụng, cài đặt và hướng dẫn khôi phục. Phân biệt điện thoại mất mạng với bo ngoại tuyến.
- Phân biệt cảnh báo cháy hiện hành và cảnh báo cũ chưa xác nhận. Không ẩn thông tin an toàn quan trọng.

### Tiêu chuẩn trải nghiệm

- Vùng chạm tối thiểu 44 × 44 CSS px, ưu tiên 48 × 48. Chừa vùng an toàn iPhone.
- Không để bàn phím che nút xác nhận. Không cuộn ngang ngoài vùng biểu đồ chủ động.
- Hỗ trợ xoay ngang, phóng to, bàn phím, focus rõ, giảm chuyển động và tương phản ở hai giao diện.
- Desktop mở menu khi rê chuột, thu khi rời vùng. Điện thoại thao tác bằng chạm.
- Đo kết xuất khi SignalR cập nhật mỗi giây, tránh dựng lại toàn bộ Dashboard.

## 9. Agent 04 — PWA và Service Worker

**Nhánh đề xuất** `feat/web-pwa-130` · **P1**

### Cài đặt

- [ ] Tạo Web App Manifest tên Sora Home, chế độ standalone, màu chủ đề và biểu tượng 192×192, 512×512, maskable, Apple Touch Icon.
- [ ] Kiểm tra mở từ màn hình chính, đường dẫn khởi chạy và giao diện sáng tối.
- [ ] Hướng dẫn riêng Chrome Android và Safari iPhone, có phương án mở Web bình thường nếu không hỗ trợ cài.

### Chính sách bộ nhớ đệm

| Tài nguyên | Chính sách |
|---|---|
| JS, CSS có hash, ảnh và icon công khai | Cache-first theo phiên bản |
| HTML ứng dụng | Network-first, có trang dự phòng |
| API tài khoản, điều khiển, dữ liệu riêng và SignalR | Loại khỏi cache |
| Token, mật khẩu và dữ liệu ghép nối | Không đưa vào Cache Storage |
| Lệnh khi mất mạng | Không xếp hàng, không tự gửi lại |

### Thông báo và cập nhật

- Đăng ký Push sau thao tác bật của người dùng. Xử lý chưa hỗ trợ, từ chối, thu hồi và gửi thử.
- Trên iPhone, hướng dẫn thêm vào màn hình chính trước khi xin quyền trên iOS hỗ trợ từ 16.4. Xem [hướng dẫn WebKit](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/).
- Chạm thông báo mở đúng màn hình sau kiểm tra đăng nhập. Không kích hoạt cơ cấu từ thông báo. Tránh hiển thị trùng với giao diện đang mở.
- Khi có bản mới, hỏi “Đã có phiên bản Sora Home mới. Bạn có muốn cập nhật ngay không?”. Không tự tải lại khi đang đổi Wi-Fi hoặc chờ phản hồi lệnh.
- Kiểm thử thay Service Worker và dọn cache phiên bản cũ sau khi cập nhật thành công.

## 10. Agent 05 — Cấu hình Wi-Fi trên Web

**Nhánh đề xuất** `feat/web-wifi-130` · **P0**

### Giao diện Wi-Fi giống trên điện thoại

Trên **Web Sora Home khi bo trực tuyến** và **trang nội bộ ESP32 khi bo ngoại tuyến**, dùng cùng tên mục, thứ tự, biểu tượng và thao tác. Mọi kết quả quét phải do ESP32 ghi nhận tại vị trí của bo. Nếu chưa liên lạc được với bo, Web trên VPS hướng dẫn vào mạng tạm, không trình bày kết quả cũ như vừa quét.

~~~text
‹  Kết nối Wi-Fi                         Quét lại

Đang kết nối
  Kinn                                      ✓
  Đã vào Wi-Fi · Đã kết nối máy chủ

Mạng đã lưu
  Home_Office       Tự động kết nối         ⚙
  Viettel_123       Ngoài vùng phủ sóng     ⚙

Mạng khả dụng
  Cafe_Smart        Sóng mạnh            Khóa
  MyHotspot         Sóng vừa             Khóa

＋ Thêm mạng khác
~~~

1. Khi mở màn hình, đọc trạng thái và `wifi.list`, yêu cầu `wifi.scan` rồi nhận đủ các trang `wifi.scan.result`. Có nút **Quét lại** và các trạng thái đang dò, không thấy mạng, quét lỗi và thử lại.
2. Mỗi mạng chỉ xuất hiện ở một nhóm. Mạng đang dùng đứng đầu. Mạng đã lưu theo thứ tự ưu tiên, kể cả mạng ngoài vùng phủ sóng. Mạng mới sắp theo tín hiệu mạnh đến yếu, hiện mức sóng và trạng thái bảo mật từ bo. Bổ sung thông tin bảo mật vào kết quả quét nếu còn thiếu, không suy đoán từ tên mạng.
3. Chạm mạng mới để mở hộp **Kết nối [tên mạng]** gồm ô mật khẩu, nút hiện/ẩn, lựa chọn **Tự động kết nối** mặc định bật, **Hủy** và **Kết nối**. Mạng mở cần xác nhận, không yêu cầu mật khẩu. **Thêm mạng khác** cho phép nhập tên mạng ẩn chính xác.
4. Chạm mạng đã lưu để kết nối. Trong cài đặt từng mạng cho phép đổi thứ tự, bật/tắt tự nối, cập nhật mật khẩu và quên mạng. Không hiện lại mật khẩu đã lưu. Không lưu mật khẩu vào bộ nhớ trình duyệt, log hoặc cache PWA.
5. Hiện tiến trình kết nối Wi-Fi, nhận IP và kết nối VPS riêng biệt. Cho thử lại khi nhập sai. Khi đủ 5 mạng, cho chọn hồ sơ thay thế và xác nhận, chỉ thay sau khi thử thành công. Không yêu cầu cắm USB hay nạp firmware khi chuyển địa điểm.

### Thiết lập tại chỗ

1. Cấp nguồn ESP32 và đọc thông tin mạng tạm trên LCD.
2. Vào cài đặt Wi-Fi của điện thoại, chọn mạng Sora Home và nhập mật khẩu mạng tạm. Giữ kết nối dù điện thoại báo mạng không có Internet.
3. Mở trực tiếp `http://192.168.4.1` bằng trình duyệt. Trên NET120 dùng MK AP 10 số và Ma web 6 số theo LCD. Hướng dẫn bản 1.1.5 riêng vì cách lấy mã khác.
4. Xác nhận mã, chọn mạng gia đình và nhập mật khẩu trên trang của bo.
5. Theo dõi kết quả kết nối. Khi điện thoại có Internet trở lại, mở Sora Home để kiểm tra dữ liệu mới.
6. Không yêu cầu APK, Bluetooth hoặc gọi trực tiếp trang HTTP nội bộ từ ứng dụng HTTPS.

### Đổi mạng từ xa

- Kiểm tra quyền Admin và liên kết thiết bị. Quét mạng từ ESP32, hiển thị mạng đã lưu và xác nhận trước thay đổi.
- Theo dõi phản hồi theo yêu cầu. Nếu thất bại, thử phục hồi mạng cũ, chỉ báo thành công khi có xác nhận thực tế.
- Giới hạn một trình duyệt có quyền đổi mạng từ xa trong bản thử. Hỗ trợ thu hồi, liên kết lại khi đổi điện thoại hoặc xóa dữ liệu.
- Thử Safari và PWA cài trên iPhone riêng biệt, không giả định chia sẻ quyền liên kết.

| Trạng thái | Thông báo cho người dùng |
|---|---|
| Không thấy SSID | Không tìm thấy mạng Wi-Fi đã chọn |
| Lỗi xác thực | Không thể kết nối. Hãy kiểm tra mật khẩu |
| DHCP quá hạn | Thiết bị chưa nhận được địa chỉ mạng |
| Mất Internet đã xác minh | Đã kết nối Wi-Fi nhưng chưa truy cập được Internet |
| MQTT chưa kết nối | Chưa kết nối được máy chủ Sora Home |
| Đang phục hồi | Đang thử kết nối lại mạng trước đó |
| Thiếu quyền | Trình duyệt này chưa được cấp quyền đổi Wi-Fi |

## 11. Agent 06 — QA và kiểm thử toàn hệ thống

**Nhánh đề xuất** `test/sora-e2e-130` · **P0**

### Ma trận thử nghiệm

| Nền tảng | Môi trường |
|---|---|
| Desktop | Chrome, Edge, Firefox |
| Android thật | Chrome và PWA cài trên màn hình chính |
| iPhone thật | Safari và PWA cài trên màn hình chính |
| Tablet | Mô phỏng, bổ sung máy thật nếu có |
| ESP32 | Bo vật lý của dự án |
| Kết nối | Wi-Fi gia đình, 4G, mất Internet, mất Wi-Fi |

Kích thước tối thiểu gồm 320×568, 360×800, 375×812, 390×844, 393×852, 430×932, 768×1024, 1024×768, 1366×768, 1440×900 và 1920×1080. Kiểm tra sáng, tối, dọc và ngang.

### Kiểm thử chức năng

- [ ] Chạy `npm test`, `npm run build` và các kịch bản shell, login, fire, network, portal. Chạy kiểm thử API với PostgreSQL thử, kiểm tra hợp đồng và biên dịch firmware đúng bo.
- [ ] Đăng nhập đúng, sai, hết phiên, đăng xuất, đổi tài khoản và thu hồi quyền.
- [ ] Thử 5 lệnh, xác nhận trạng thái thật, chờ, hết hạn và đồng bộ hai trình duyệt.
- [ ] Kiểm tra ngoại tuyến, giữ hình ảnh, khóa lệnh, dữ liệu cũ, phục hồi và không phát lại.
- [ ] Cài PWA, mở lại, cập nhật, gỡ bỏ. Tạo bộ riêng bật Service Worker vì shell.browser.py hiện chặn Service Worker.
- [ ] Kiểm tra cache không chứa dữ liệu nhạy cảm, đổi tài khoản trên cùng máy và không gửi lại lệnh cũ.
- [ ] Push khi mở, đóng ứng dụng, khóa màn hình, từ chối quyền, đăng xuất và nhiều điện thoại. Kiểm tra cháy cũ, chống trùng và thông báo phục hồi.
- [ ] Kiểm tra cách ly tài khoản, thiết bị, liên kết trình duyệt và thu hồi.
- [ ] Đo CPU, bộ nhớ, kết xuất mỗi giây và các lần kết nối lại.

Mọi thử nghiệm tác động cơ cấu thật cần điều kiện an toàn và người giám sát tại bo.

### Đối chiếu 48 ca Wi-Fi

Giữ lịch sử 48 ca hiện có. Mỗi ca ghi rõ giữ nguyên, thay bằng ca Web hay chỉ còn giá trị lịch sử. Gắn kết quả và bằng chứng theo từng nền tảng, không tự đánh đạt các ca APK/BLE.

| ID | Tiêu chí thay thế |
|---|---|
| H1 | Thiết lập trên Android Chrome và cấp nguồn lại |
| H2 | Thiết lập trên iPhone Safari bằng trang tại chỗ |
| H3 | Đổi router khi mạng cũ không còn, lặp lại trên cả hai điện thoại |
| H4 | Đổi Wi-Fi từ Web đã liên kết và xác nhận bằng dữ liệu mới |
| H5 | Thử sai mật khẩu khi router cũ còn và khi đã tắt, kiểm tra phục hồi |
| H6 | Ngắt Internet nhưng giữ Wi-Fi rồi khôi phục |
| H7 | Sau mỗi lần đổi thành công, bật và tắt đèn thật, đối chiếu hai giao diện |

### Kiểm thử Wi-Fi khi đổi địa điểm

Thực hiện trên Android Chrome và iPhone Safari, bao gồm trang tại chỗ khi bo chưa có Internet và Web đã liên kết khi bo đang trực tuyến. Giữ H1–H7 và các ca USB. Ghi kết quả từng ca riêng.

| Ca | Điều kiện đạt |
|---|---|
| W1 | Tắt nguồn và bật lại gần Kinn. Bo tự quét, nối lại và gửi dữ liệu mới lên VPS khi không mở trình duyệt. |
| W2 | Rời vùng Kinn, còn hai mạng đã lưu. Bo tự nối theo ưu tiên, bỏ qua mạng tắt tự nối và thử tiếp nếu mạng đầu thất bại. |
| W3 | Chỉ có mạng chưa lưu. Trên trang tại chỗ, quét lại, chọn mạng, thử sai rồi nhập đúng. Không mất cấu hình cũ, không cần USB. |
| W4 | Cấp nguồn lại tại nơi mới rồi trở về vùng chỉ có Kinn. Mỗi nơi tự nối đúng mạng đã lưu, không hỏi lại mật khẩu và điều khiển được qua VPS theo USB-3 và USB-4. |
| W5 | Tắt tự nối, thử chọn bằng tay, đổi ưu tiên và quên mạng. Khởi động lại vẫn giữ lựa chọn, không tự thêm lại mạng đã quên. |
| W6 | Thử mạng ẩn, mạng mở, danh sách trống, mạng trùng tên, quét lại và danh sách đủ 5 hồ sơ. Không tự vào mạng lạ, không xóa hồ sơ khi thêm thất bại. |
| W7 | Kiểm tra hai giao diện hiển thị nhất quán, quét lúc đang trực tuyến không làm rớt MQTT, mất Internet không bị báo sai mật khẩu. |

### Mục tiêu hiệu năng

| Chỉ số | Mục tiêu |
|---|---|
| LCP | ≤ 2,5 giây |
| INP | ≤ 200 ms |
| CLS | ≤ 0,1 |
| Cuộn ngang ngoài ý muốn, lỗi JavaScript nghiêm trọng | 0 |
| Lệnh tự phát lại, Push trùng cùng sự kiện trên một đăng ký | 0 |
| Chạy bền ESP32 | ≥ 24 giờ |

Báo cáo điều kiện đo và phân biệt kết quả phòng thử với dữ liệu sử dụng thực tế.

## 12. Agent 07 — VPS và phát hành

**Nhánh đề xuất** `chore/deploy-sora-130` · **P1**

### Môi trường song song

Giữ Web 1.2.1. Dựng 1.3.0-preview trên hostname HTTPS riêng, kiểm tra DNS và chứng chỉ trước triển khai. Tách origin, Service Worker, container Web và API, cơ sở dữ liệu, khóa VAPID và đăng ký Push thử nghiệm.

Dùng thiết bị mô phỏng trước. Khi thử bo thật, điều phối duy nhất một đường điều khiển có quyền gửi lệnh, tránh hai Backend cùng điều khiển một bo. Chuẩn bị trả về cấu hình ban đầu.

### Quy trình phát hành

- [ ] Kiểm tra tài nguyên, ghi image ID và fingerprint hiện tại, sao lưu cấu hình và dữ liệu liên quan.
- [ ] Build image có phiên bản cố định. Thử migration và quay lui trên dữ liệu thử.
- [ ] Cấu hình HTTPS, WebSocket, SignalR, VAPID, phạm vi Service Worker và cache header.
- [ ] Kiểm tra manifest, cài đặt PWA, truy cập qua 4G và hoạt động độc lập của Web 1.2.1.
- [ ] Ghi địa chỉ bản thử, lệnh triển khai đã lược thông tin riêng, phiên bản và kết quả.
- [ ] Chỉ thay môi trường chính sau nghiệm thu và khi có quyền triển khai tương ứng.

### Quay lui

1. Ngừng đường gửi lệnh và worker Push của môi trường thử.
2. Khôi phục image và cấu hình trước đó. Chỉ khôi phục dữ liệu nếu cần và đã kiểm tra phạm vi.
3. Kiểm tra MQTT, SignalR, Telemetry, Web 1.2.1 và tình trạng bo.
4. Ghi lại nguyên nhân, bằng chứng và điều kiện thử lại.

## 13. Lịch triển khai song song

```mermaid
flowchart TD
    A[00 Chốt nền mã và hợp đồng] --> B[01 Firmware]
    A --> C[02 Backend]
    A --> D[03 Responsive]
    A --> E[04 PWA]
    A --> F[05 Wi-Fi Web]
    A --> G[06 Chuẩn bị QA]
    B --> H[Tích hợp firmware và Wi-Fi]
    F --> H
    C --> I[Tích hợp Push]
    E --> I
    D --> J[Tích hợp giao diện]
    E --> J
    F --> J
    H --> K[Kiểm thử toàn hệ thống]
    I --> K
    J --> K
    G --> K
    K --> L[07 VPS thử nghiệm]
    L --> M[Android và iPhone thật]
    M --> N[Chạy bền 24 giờ]
    N --> O[Nghiệm thu 1.3.0]
```

| Đợt | Agent | Công việc |
|---|---|---|
| 1. Chuẩn bị và sửa lỗi | 00, 01, 02, 03 | Chụp nền mã, chẩn đoán USB, sửa firmware, chốt API, responsive các màn hình chính |
| 2. Điện thoại | 03, 04, 05, 06 | Hoàn thiện UI, PWA, cấu hình Wi-Fi, viết kiểm thử và chuẩn bị điện thoại |
| 3. Tích hợp | 00, 01, 02, 06 | Sao lưu, nạp thử, kiểm tra dữ liệu thật, Push và phục hồi |
| 4. Phát hành thử | 00, 06, 07 | VPS song song, thử hai điện thoại, chạy bền và tổng hợp nghiệm thu |

Nếu chưa có bo hoặc điện thoại, tiếp tục các phần độc lập. Giữ mốc cần thiết bị thật ở trạng thái chờ.

## 14. Mốc bàn giao

| Mốc | Điều kiện hoàn thành |
|---|---|
| M0 | Đã lưu nền mã và chia checkout |
| M1 | Có log ESP32 và kết quả kiểm tra mạng |
| M2 | Đạt USB-1 đến USB-5 trên bo thật, xác minh Kinn tại nơi có sóng và tự phục hồi |
| M3 | Mọi màn hình đạt kiểm thử kích thước |
| M4 | Cài PWA trên Android và iPhone thật |
| M5 | Hoàn thành H1–H7 và W1–W7, có bảng đối chiếu 48 ca |
| M6 | Nhận cảnh báo nền trên hai điện thoại thật |
| M7 | VPS thử hoạt động độc lập với Web 1.2.1 |
| M8 | Kiểm tra lại USB-1 đến USB-5 với bản thử, đạt kiểm thử toàn luồng và chạy bền 24 giờ |

Mỗi mốc ghi agent, nhánh, fingerprint, file thay đổi, lệnh và môi trường kiểm thử, kết quả, minh chứng, hạn chế và cách khôi phục. Ghi rõ kết quả chưa tái kiểm chứng là reported.

## 15. Điều kiện hoàn thành phiên bản

### Thiết bị vật lý

- [ ] Tự kết nối Kinn, phục hồi sau mất điện và mất Internet.
- [ ] Đổi Wi-Fi hằng ngày không cần USB. Cảm biến, cơ cấu và báo cháy tại chỗ hoạt động đúng.
- [ ] Chạy ổn định tối thiểu 24 giờ.

### Giao diện

- [ ] Desktop, Android và iPhone đạt nghiệm thu. Tablet không vỡ bố cục.
- [ ] Giữ hình ảnh và thể hiện đúng độ mới dữ liệu khi mất kết nối.
- [ ] Điều hướng, nút cảm ứng, cài đặt và avatar hoạt động đúng.

### Ứng dụng Web

- [ ] Cài lên màn hình chính Android và iPhone, sử dụng chức năng chính không cần APK.
- [ ] Nhận cảnh báo cháy nền, mất kết nối và kết nối lại.
- [ ] Cập nhật phiên bản không làm mất thao tác.

### Hệ thống

- [ ] Không còn lỗi P0 hoặc P1 chưa xử lý trong phạm vi phát hành.
- [ ] API, MQTT và SignalR ổn định. Đã kiểm tra quyền và bảo vệ dữ liệu nhạy cảm.
- [ ] Có hướng dẫn sử dụng, sao lưu và khôi phục.
- [ ] Đã thử VPS và thiết bị thật, cập nhật tracker, nhật ký và minh chứng.

## 16. Lộ trình sau 1.3.0

| Phiên bản dự kiến | Công việc tách riêng |
|---|---|
| 1.3.1 | Sửa lỗi thực tế và tối ưu hiệu năng |
| 1.4.0 | OTA bảo mật, kiểm tra chữ ký, phân vùng và tự quay lui |
| 1.5.0 | Điều khiển nội bộ LAN khi mất Internet |
| 1.6.0 | Quản lý nhiều nhà, thành viên và phân quyền nâng cao |

Kết quả mong muốn là người dùng có thể thiết lập, điều khiển và theo dõi Sora Home từ trình duyệt trên máy tính hoặc điện thoại. Khi Internet gián đoạn, thiết bị tiếp tục các chức năng an toàn tại chỗ và tự phục hồi kết nối.
