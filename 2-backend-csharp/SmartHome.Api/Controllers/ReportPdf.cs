using System.Globalization;
using PdfSharp.Drawing;
using PdfSharp.Fonts;
using PdfSharp.Pdf;

namespace SmartHome.Api.Controllers;

internal static class ReportPdf
{
    // Embed the same Vietnamese-capable fonts for Windows and the Linux container.
    sealed class Fonts : IFontResolver
    {
        public FontResolverInfo ResolveTypeface(string familyName,bool bold,bool italic)
            => new(bold ? "DejaVuSans-Bold" : "DejaVuSans");
        public byte[] GetFont(string faceName)
        {
            using var source=typeof(ReportPdf).Assembly.GetManifestResourceStream($"SmartHome.Api.ReportFonts.{faceName}.ttf")!;
            using var target=new MemoryStream();
            source.CopyTo(target);
            return target.ToArray();
        }
    }
    static ReportPdf() => GlobalFontSettings.FontResolver = new Fonts();
    static readonly CultureInfo Vi=CultureInfo.GetCultureInfo("vi-VN");
    static string Number(double x)=>x.ToString("0.#",Vi);
    static string Elapsed(double seconds)=>seconds>=60 ? $"{(int)(seconds/60)} phút {Number(seconds%60)} giây" : Number(seconds)+" giây";
    static XColor Color(string hex)=>XColor.FromArgb(Convert.ToInt32(hex[..2],16),Convert.ToInt32(hex[2..4],16),Convert.ToInt32(hex[4..],16));

    public static byte[] Create(DateOnly from,DateOnly to,bool simulation,bool partial,ReportCoverage coverage,ReportTotals stats,
        List<ReportPoint> points,ReportEvent[] events,CancellationToken token)
    {
        using var doc=new PdfDocument();
        doc.Info.Title="Sora Home • Báo cáo hoạt động";
        doc.Info.Author="Sora Home";
        const string ink="183F37", muted="506760", paper="F6F8F4",green="27735B",red="A43729",white="FFFFFF";
        const double width=523;
        var date=from==to?$"{from:dd/MM/yyyy}":$"{from:dd/MM/yyyy}  –  {to:dd/MM/yyyy}";
        var fonts=new Dictionary<(double,bool),XFont>();
        XFont Font(double size,bool bold=false){
            if(!fonts.TryGetValue((size,bold),out var f))
                fonts[(size,bold)]=f=new XFont("DejaVu Sans",size,bold?XFontStyleEx.Bold:XFontStyleEx.Regular);
            return f;
        }
        XGraphics g=null!;
        void Rect(double x,double y,double w,double h,string color)=>g.DrawRectangle(new XSolidBrush(Color(color)),x,y,w,h);
        void Text(string text,double x,double y,double size=10,string color=ink,bool bold=false,bool right=false){
            var font=Font(size,bold);
            if(right)x-=g.MeasureString(text,font).Width;
            g.DrawString(text,font,new XSolidBrush(Color(color)),new XPoint(x,y),XStringFormats.TopLeft);
        }
        void Page(string title){
            token.ThrowIfCancellationRequested();
            g?.Dispose();
            var page=doc.AddPage();
            page.Size=PdfSharp.PageSize.A4;
            g=XGraphics.FromPdfPage(page);
            Rect(0,0,596,101,ink);
            Rect(36,24,5,12,"EABD7A");
            Text(simulation?"SORA HOME    /    MÔ PHỎNG":"SORA HOME",49,23,10,"D8E9D8",true);
            Text(date,559,23,10,"E4EEE8",false,true);
            Text(title,35,46,24,white,true);
            Rect(36,798,width,1,"DAE3DC");
            Text("Sora Home     /     Giờ Việt Nam (UTC+7)",36,808,8,muted);
            Text($"Trang {doc.PageCount:00}",559,808,8,muted,true,true);
        }
        void Heading(string number,string title,double y){
            Text(number,36,y+2,10,green,true);
            Text(title,62,y,13,ink,true);
        }
        string Count(int? n)=>n>0||points.Count>0?(n??0).ToString(Vi):"—";
        Page("Báo cáo hoạt động");
        var samples=points.Sum(p=>p.Count);
        Text(samples==0?"Chưa có dữ liệu đo":partial?"Dữ liệu một phần":"Có dữ liệu trong kỳ",36,118,10,partial?"945619":green,true);
        if(samples>0)Text($"{samples.ToString("N0",Vi)} lần đo    ·    Lần cuối {ReportText.Time(points[^1].Last)}",559,118,9,muted,false,true);
        Heading("01","Môi trường trong nhà và vườn",155);
        void Metric(int index,string label,string unit,Func<ReportPoint,double> get,string fill,string accent)
        {
            double x=36+index*178;
            Rect(x,183,167,152,fill);
            Text(label,x+11,195,9,accent,true);
            Text(samples==0?"—":Number(points.Sum(p=>get(p)*p.Count)/samples)+unit,x+11,213,20,ink,true);
            Text("Trung bình",x+11,242,8,muted);
            if(samples==0)return;
            var low=points.Min(get);var high=points.Max(get);
            var interval=from==to?15:to.DayNumber-from.DayNumber<7?60:1440;
            int Slot(ReportPoint p)=>(int)((p.First.AddHours(7)-from.ToDateTime(TimeOnly.MinValue)).TotalMinutes/interval);
            var slots=Math.Max(1,Slot(points[^1])-Slot(points[0]));
            var pen=new XPen(Color(accent),1.6);
            XPoint? prev=null;
            int previousSlot=-2;
            foreach(var p in points){
                int slot=Slot(p);
                var pt=new XPoint(x+12+142.0*(slot-Slot(points[0]))/slots,high==low?279:296-35*(get(p)-low)/(high-low));
                if(prev.HasValue && slot==previousSlot+1)g.DrawLine(pen,prev.Value,pt);
                if(!prev.HasValue || slot!=previousSlot+1 || points.Count<30)
                    g.DrawEllipse(new XSolidBrush(Color(accent)),pt.X-1.6,pt.Y-1.6,3.2,3.2);
                prev=pt;previousSlot=slot;
            }
            Text($"Từ {Number(low)} đến {Number(high)}{unit}",x+11,310,8,muted);
        }
        Metric(0,"Nhiệt độ phòng"," °C",p=>p.Temp,"FCF0DE","9B521B");
        Metric(1,"Độ ẩm không khí","%",p=>p.Hum,"E8F1F6","2D6384");
        Metric(2,"Độ ẩm đất","%",p=>p.Soil,"E6F2E8",green);
        var scale=from==to?"15 phút":to.DayNumber-from.DayNumber<7?"giờ":"ngày";
        Text("Biểu đồ theo "+scale+"   ·   Khoảng trống thể hiện thời gian thiếu dữ liệu.",36,346,8.5,muted);
        Heading("02","Hoạt động thiết bị",380);
        void Device(int i,string label,string value,string detail){
            var y=407+i*41;
            Rect(36,y,width,40,i%2==0?paper:"EFF3EE");
            Text(label,47,y+12,10,ink,true);
            Text(value,228,y+12,10,green,true);
            Text(detail,547,y+12,9,muted,false,true);
        }
        Device(0,"Đèn phòng khách",Count(stats.Lights)+" lần bật",coverage.LightCoverage>0?"Đã sáng "+Elapsed(coverage.LightSeconds):"Chưa rõ thời gian sáng");
        Device(1,"Bơm tưới cây",Count(stats.Pumps)+" lần tưới",coverage.Observed>0?"Đã chạy "+Elapsed(coverage.PumpSeconds):"Chưa rõ thời gian chạy");
        Device(2,"Giàn phơi",stats.In>0||coverage.LightCoverage>0?$"{stats.In??0} lần thu vào":"—",
            stats.Out>0||coverage.LightCoverage>0?$"{stats.Out??0} lần đưa ra":"Chưa rõ số lần đưa ra");
        Device(3,"Bảo vệ máy bơm",Count(stats.Locks)+" lần khóa","Theo nhật ký thiết bị");
        Heading("03","Sự kiện cảm biến",597);
        string[] labels=["Chuyển động","Phát hiện mưa","Cảnh báo cháy"];
        int?[] counts=[stats.Motion,stats.Rain,stats.Fire];
        for(int i=0;i<3;i++){
            var x=36+i*178;
            bool alert=i==2&&stats.Fire>0;
            Rect(x,625,167,72,alert?"FCE7DF":paper);
            Text(labels[i],x+12,637,9,alert?red:muted,true);
            Text(Count(counts[i]),x+12,653,21,alert?red:ink,true);
        }
        Text($"Nhật ký gồm {events.Length} / {stats.Total} sự kiện gần nhất trong kỳ.",36,718,10,ink,true);
        Text("Dấu — cho biết chưa đủ dữ liệu. Thời gian hoạt động không tính lúc mất liên lạc.",36,739,9,muted);
        Text("Các cảnh báo trong báo cáo là lịch sử, không xác nhận tình trạng hiện tại.",36,756,9,muted);
        double y=0;
        void Table(string title,string subtitle,string[] labels,int[] xs){
            Page(title);
            Text(subtitle,36,118,9,muted);
            Rect(36,144,width,29,green);
            for(int i=0;i<xs.Length;i++)Text(labels[i],xs[i],152,8.5,white,true);
            y=173;
        }
        int[] envX=[43,155,233,305,381,470];
        void Env()=>Table("Môi trường","Trung bình theo "+scale+"   /   Nhiệt độ tính bằng °C, độ ẩm tính bằng %.",
            ["Lần đo đầu","Số mẫu","Nhiệt độ","Thấp – cao","Không khí","Đất"],envX);
        Env();
        if(points.Count==0)Text("Chưa có lần đo nào trong kỳ.",43,190);
        int stripe=0;
        foreach(var p in points){
            if(y+24>786) Env();
            if(stripe++%2==0)Rect(36,y,width,24,paper);
            string[] cells=[p.First.AddHours(7).ToString("dd/MM/yyyy HH:mm"),p.Count.ToString(Vi),Number(p.Temp),Number(p.Low)+" – "+Number(p.High),Number(p.Hum),Number(p.Soil)];
            for(int i=0;i<cells.Length;i++)Text(cells[i],envX[i],y+6,8.5);
            y+=24;
        }
        void Logs()=>Table("Nhật ký hoạt động",$"{events.Length} / {stats.Total} sự kiện gần nhất trong kỳ    ·    Sắp xếp từ mới đến cũ",
            ["Thời gian","Nhóm và nguồn","Hoạt động"],[43,151,289]);
        Logs();
        if(events.Length==0)Text("Chưa ghi nhận sự kiện trong kỳ.",43,190);
        stripe=0;
        foreach(var e in events){
            token.ThrowIfCancellationRequested();
            var lines=new List<string>();
            var line="";
            foreach(var word in e.Message.Split(' ',StringSplitOptions.RemoveEmptyEntries)){
                if(line.Length>0 && g.MeasureString(line+" "+word,Font(9)).Width>259){lines.Add(line);line="";}
                line=line.Length==0?word:line+" "+word;
            }
            lines.Add(line);
            int height=Math.Max(42,lines.Count*13+15);
            if(y+height>786) Logs();
            bool fire=e.Category=="BAO_CHAY";
            Rect(36,y,width,height,fire?"FCE7DF":stripe++%2==0?paper:white);
            Text(e.Timestamp.AddHours(7).ToString("dd/MM/yyyy"),43,y+7,9,ink,true);
            Text(e.Timestamp.AddHours(7).ToString("HH:mm:ss"),43,y+21,8.5,muted);
            Text(e.Group,151,y+7,9,fire?red:ink,true);
            Text(e.Source,151,y+21,8,muted);
            for(int i=0;i<lines.Count;i++)Text(lines[i],289,y+8+i*13,9,fire?red:ink);
            y+=height;
        }
        g.Dispose();
        using var output=new MemoryStream();
        doc.Save(output,false);
        return output.ToArray();
    }
}
