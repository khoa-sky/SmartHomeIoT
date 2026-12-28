# SmartHomeIoT · Ngữ cảnh chung

- 26/12 · V111-011 · Chọn một giao diện Web responsive cho máy tính, Android và iPhone. Dừng phát triển React Native, giữ mã và APK 1.2.0 mã 15 để đối chiếu. Không yêu cầu TestFlight hay APK mới trong hướng Web.

- 26/12 · V111-008 · [Web 1.2.1](../progress/evidence/V111-008-web121.md) đã lên VPS, tag web121. D:/w12 chưa hợp nhất. Android vẫn ở 1.2.0 mã 15. Chờ nhận xét và thử bo thật.

- 26/12/2026 · V111-008 · [Web và Android 1.2.0 mã 15](../progress/evidence/V111-008-v15.md) đã phát hành thử, D:/w12 và D:/m12 chưa hợp nhất. Chờ thử người dùng và bo thật.

Dự án Sora Home gồm ESP32, API C#, Web React và Android React Native. ESP32 gửi dữ liệu qua MQTT, backend lưu PostgreSQL và chuyển cập nhật qua SignalR. Giữ [hợp đồng](../MQTT_API_CONTRACT.md) và [phân công](../TEAM_WORKFLOW_AND_GIT_RULES.md). Bảng [tiến độ](../progress/index.html) dùng dữ liệu chính thức trong [data.js](../progress/data.js).

Mốc đã đối chiếu ngày 26/12/2026 là [Web và Android 1.1.10 mã 14](../progress/evidence/NET-001-v120.md). Bo COM6 có minh chứng nạp 1.1.5. NET120 mới biên dịch. Chưa xác minh ghép LCD trên bo thật, chưa hợp nhất vào master. Xem [hướng dẫn Wi-Fi](../SYSTEM_SPECIFICATION.md#wifi).

Bắt đầu với [việc đang làm](CURRENT_TASK.md), [quyết định](DECISIONS.md), [worktree](WORKTREES.md) và [hướng dẫn phục hồi](README.md). Luôn kiểm tra mốc mới hơn trong Git, nhật ký và tracker.
