using System.Globalization;
using SmartHome.Api.Data.Entities;

namespace SmartHome.Api.Controllers;

public record ReportEvent(long Id, DateTime Timestamp, string Category, string Group, string Source, string Message);

public static class ReportText
{
    public static string Time(DateTime time) => time.AddHours(7).ToString("dd/MM/yyyy HH:mm:ss", CultureInfo.InvariantCulture);
    public static string Cell(object value)
    {
        var text = Convert.ToString(value, CultureInfo.GetCultureInfo("vi-VN")) ?? "";
        if (value is string && text.TrimStart().FirstOrDefault() is '=' or '+' or '-' or '@') text = "'" + text;
        return "\"" + text.Replace("\"", "\"\"") + "\"";
    }
    private static string Request(string message)
    {
        var action = message.Split('[').Last().Split(']')[0].Trim() switch {
            "LIGHT = ON" => "bật đèn", "LIGHT = OFF" => "tắt đèn",
            "SERVO = IN" => "thu giàn phơi", "SERVO = OUT" => "đưa giàn phơi ra",
            "SERVO = AUTO" => "bật chế độ giàn phơi tự động",
            "PIR_LOCK = LOCK" => "tắt đèn và chế độ tự bật", "PIR_LOCK = UNLOCK" => "bật chế độ đèn tự động",
            "PUMP = START" => "tưới cây", "PUMP = STOP" => "dừng tưới", "PUMP = UNLOCK" => "đặt lại số lần tưới",
            "ALARM_TEST = ON" => "thử còi", "ALARM_TEST = OFF" => "dừng thử còi",
            _ => "điều khiển thiết bị"
        };
        return $"Đã gửi yêu cầu {action}.";
    }
    public static ReportEvent Describe(EventLog e)
    {
        var group = e.Category switch {
            "BAO_CHAY" => "Báo cháy", "PIR" => "Chuyển động", "DEN" => "Đèn phòng khách",
            "GIAN_PHOI" => "Giàn phơi", "TUOI_CAY" => "Tưới cây", "DIEU_KHIEN" => "Điều khiển từ xa", _ => "Hệ thống"
        };
        var source = e.Source switch {
            "HE_THONG" => "Hệ thống", "WEB_MOBILE" => "Điều khiển từ xa", "CAM_BIEN_PIR" => "Cảm biến chuyển động",
            "CAM_BIEN_MUA" => "Cảm biến mưa", "SERVO_SG90" or "RACK_IN" or "RACK_OUT" => "Giàn phơi", "CAM_BIEN_LUA" => "Cảm biến lửa",
            "MAY_BOM" => "Máy bơm", "BAO_VE_BOM" => "Bảo vệ máy bơm", "NUT_VAT_LY" => "Nút trên thiết bị", _ => "Bộ điều khiển"
        };
        var m = e.Message;
        var text = e.Category switch {
            "DIEU_KHIEN" => Request(m),
            "DEN" when m.Contains("BẬT SÁNG") => "Đèn phòng khách đã bật.",
            "DEN" when m.Contains("TẮT") => "Đèn phòng khách đã tắt.",
            "PIR" when e.Source == "CAM_BIEN_PIR" => "Phát hiện chuyển động.",
            "PIR" when m.Contains("KHÓA") => "Đã tắt chế độ tự bật đèn khi có chuyển động.",
            "PIR" when m.Contains("MỞ LẠI") => "Đã bật chế độ tự bật đèn khi có chuyển động.",
            "BAO_CHAY" when m.StartsWith("Đám cháy đã") => "Cảm biến không còn báo cháy. Chưa xác nhận tình trạng tại nhà.",
            "BAO_CHAY" => "Cảm biến phát hiện dấu hiệu cháy.",
            "GIAN_PHOI" when e.Source == "CAM_BIEN_MUA" => m.StartsWith("Phát hiện") ? "Phát hiện mưa." : "Không còn phát hiện mưa.",
            "GIAN_PHOI" when e.Source == "RACK_IN" => "Giàn phơi đã thu vào.",
            "GIAN_PHOI" when e.Source == "RACK_OUT" => "Giàn phơi đã đưa ra.",
            "GIAN_PHOI" => m.Contains("THU ĐỒ") ? "Giàn phơi ở vị trí thu vào." : "Giàn phơi ở vị trí đưa ra.",
            "TUOI_CAY" when e.Source == "BAO_VE_BOM" => "Bơm đã khóa sau 5 lần tưới. Hãy kiểm tra nguồn nước và máy bơm.",
            "TUOI_CAY" => "Máy bơm bắt đầu tưới.",
            _ => "Đã ghi nhận hoạt động của hệ thống."
        };
        return new(e.Id,e.Timestamp,e.Category,group,source,text);
    }
}
