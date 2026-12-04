# Báo cáo Kiểm thử A3 — API-005 (Máy A) — 2026-12-04

> Phạm vi sở hữu: `2-backend-csharp/SmartHome.Api.Tests` + evidence tại `docs/progress/evidence/machine-a-server-2026-12-04`.
> Dùng để coordinator tổng hợp. Không commit/push/merge/deploy.

## 1. Kết quả chạy test

| Chỉ số | Giá trị |
| :--- | :--- |
| Exit code | `0` (thành công) |
| Tổng test (Total) | 38 |
| Đạt (Passed) | 38 |
| Thất bại (Failed) | 0 |
| Bỏ qua (Skipped) | 0 |
| Thời gian | ~11 s |
| Framework | .NET 10.0 (`net10.0`), SDK `10.0.402` |

- Lệnh: `dotnet test 2-backend-csharp/SmartHome.Api.Tests/SmartHome.Api.Tests.csproj --logger "trx;LogFileName=results.trx" --results-directory docs/progress/evidence/machine-a-server-2026-12-04`
- Dự án build OK: `SmartHome.Api -> ...SmartHome.Api.dll`, `SmartHome.Api.Tests -> ...SmartHome.Api.Tests.dll`.
- **Không có lỗi TEST phải sửa.** Không sửa API behavior/controller/services/Data/Program/csproj ứng dụng.

## 2. Phạm vi & Giới hạn

- Unit test controller với fake MQTT (`Moq`) — **không cần HTTP runtime**. Không khởi động API host/MQTT broker, không publish lệnh thật.
- Chỉ kiểm chứng logic trong tiến trình test; **không kiểm thử tích hợp** MQTT thật (`broker.emqx.io:1883`), SignalR end-to-end, hay REST HTTP thực tế.
- Không chạy lint/typecheck riêng (project .NET test dùng `dotnet test` bao gồm build).
- Evidence phản ánh đúng trạng thái checkout hiện tại (thư mục test chưa commit được giữ nguyên, không chỉnh sửa).

## 3. Evidence (RAW)

Thư mục: `docs/progress/evidence/machine-a-server-2026-12-04/`

| File | Nội dung |
| :--- | :--- |
| `test-run-raw.txt` | RAW stdout+stderr của lệnh `dotnet test` (`2>&1`). |
| `exitcode.txt` | Mã thoát lệnh (`0`). |
| `version.txt` | `dotnet --version` + `dotnet --info`. |
| `results.trx` | Báo cáo TRX gốc (38/38 passed). |
| `sha256-sources.txt` | SHA256 của 16 file nguồn backend + test (loại trừ `bin/obj`). |

### SHA256 nguồn (tóm tắt)

| File | SHA256 |
| :--- | :--- |
| `SmartHome.Api.Tests/AnalyticsControllerTests.cs` | `da5cc455ef4a6040b13be2f9341644b61f4c33a38ab4456b3cd48c2ef39a1df4` |
| `SmartHome.Api.Tests/DeviceControllerTests.cs` | `8e24753276cd532ce75f20f5d59596687ce590df79bd8413386623c3f14b2512` |
| `SmartHome.Api.Tests/SmartHome.Api.Tests.csproj` | `97e42a54444c50bd6414a14e57a83dfe0d7a92f3da183c34e6e214f0dd9fe9e7` |
| `SmartHome.Api.Tests/TestSupport.cs` | `dd0af31160fb4206eed5454b16b6a75932675bd10e4361121ec6f67e1203f59e` |
| `SmartHome.Api/Controllers/AnalyticsController.cs` | `2212f07c0de19b9d75c7d8c1c52c332e6c7cfdcd37e8decd11c353443e8d815b` |
| `SmartHome.Api/Controllers/DeviceController.cs` | `c49096cefc5cdfaeaead6994c196bfbb95dc2670ac8f831a2c707b721f1e6caf` |
| `SmartHome.Api/Services/MqttWorkerService.cs` | `4816e2b2359b1413028256baf3f4f39520c1d2d53469b4d35d67475c8591eb4e` |
| `SmartHome.Api/Program.cs` | `785d23ccf336ea930436710395f3beb2d3d069a3eb83e384a29eee98a5686e04` |

*(Danh sách đầy đủ 16 file xem `sha256-sources.txt`.)*

## 4. Kết luận cho coordinator

A3/API-005 trên Máy A: **PASS** — 38/38 test, 0 failed, 0 skipped, exit code 0. Không phát sinh thay đổi source; test project giữ nguyên như checkout.
