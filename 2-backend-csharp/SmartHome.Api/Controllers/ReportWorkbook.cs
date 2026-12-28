using System.IO.Compression;
using System.Xml.Linq;
using System.Globalization;

namespace SmartHome.Api.Controllers;

internal record ReportPoint(DateTime First,DateTime Last,int Count,double Temp,double Hum,double Soil,double Low,double High);
internal record ReportTotals(int? Lights,int? Pumps,int? In,int? Out,int? Motion,int? Rain,int? Fire,int? Locks,int Total);

// Shares the dashboard time buckets and event limit with the PDF.
internal static class ReportWorkbook
{
    static readonly XNamespace X="http://schemas.openxmlformats.org/spreadsheetml/2006/main";
    static readonly XNamespace R="http://schemas.openxmlformats.org/officeDocument/2006/relationships";
    static readonly XNamespace Rel="http://schemas.openxmlformats.org/package/2006/relationships";
    static readonly XNamespace Types="http://schemas.openxmlformats.org/package/2006/content-types";
    static XAttribute A(string key, object value)=>new(key,value);
    static XElement Link(int id,string type,string path)=>new(Rel+"Relationship",A("Id","rId"+id),A("Type",R.NamespaceName+"/"+type),A("Target",path));
    static XElement Part(string path,string type)=>new(Types+"Override",A("PartName","/xl/"+path+".xml"),
        A("ContentType","application/vnd.openxmlformats-officedocument.spreadsheetml."+type+"+xml"));

    public static byte[] Create(DateOnly from,DateOnly to,bool simulation,bool partial,ReportCoverage seen,ReportTotals n,
        List<ReportPoint> points,ReportEvent[] events)
    {
        using var output=new MemoryStream();
        using (var zip=new ZipArchive(output,ZipArchiveMode.Create,true))
        {
            void Save(string file,XElement root){
                using var stream=zip.CreateEntry(file,CompressionLevel.Fastest).Open();
                root.Save(stream,SaveOptions.DisableFormatting);
            }
            string[] names=["Tổng quan","Môi trường","Nhật ký"];
            int[] ids=[1,2,3];
            Save("[Content_Types].xml",new XElement(Types+"Types",
                new XElement(Types+"Default",A("Extension","rels"),A("ContentType","application/vnd.openxmlformats-package.relationships+xml")),
                new XElement(Types+"Default",A("Extension","xml"),A("ContentType","application/xml")),
                Part("workbook","sheet.main"),Part("styles","styles"),ids.Select(i=>Part("worksheets/sheet"+i,"worksheet"))));
            Save("_rels/.rels",new XElement(Rel+"Relationships",Link(1,"officeDocument","xl/workbook.xml")));
            Save("xl/_rels/workbook.xml.rels",new XElement(Rel+"Relationships",
                ids.Select(i=>Link(i,"worksheet",$"worksheets/sheet{i}.xml")),Link(4,"styles","styles.xml")));
            Save("xl/workbook.xml",new XElement(X+"workbook",new XAttribute(XNamespace.Xmlns+"r",R),
                new XElement(X+"sheets",ids.Select(i=>new XElement(X+"sheet",A("name",names[i-1]),A("sheetId",i),new XAttribute(R+"id","rId"+i))))));
            Save("xl/styles.xml",Styles());
            var brand=simulation?"SORA HOME   /   MÔ PHỎNG":"SORA HOME";
            var period=$"{from:dd/MM/yyyy}   —   {to:dd/MM/yyyy}     ·     Giờ Việt Nam (UTC+7)";
            var summary=new Sheet([20,18,20,18,20,18]);
            summary.Banner(1,46,brand+"      •      Báo cáo hoạt động");
            summary.Banner(2,29,period);
            summary.Banner(7,31,points.Count==0?"Chưa có dữ liệu đo trong kỳ.":(partial?"Dữ liệu một phần":"Có dữ liệu trong kỳ")+
                $"     ·     {points.Sum(p=>p.Count):N0} lần đo     ·     Lần đo cuối lúc {ReportText.Time(points[^1].Last)}");
            object Count(int? v)=>v>0 || points.Count>0 ? v??0 : "—";
            object Average(Func<ReportPoint,double> get)=>points.Count==0?"—":Math.Round(points.Sum(p=>p.Count*get(p))/points.Sum(p=>p.Count),1);
            string Duration(double seconds)=>seconds>=60?$"{(int)(seconds/60)} phút {seconds%60:0.#} giây":$"{seconds:0.#} giây";
            summary.Banner(3,25,"01     /     MÔI TRƯỜNG TRUNG BÌNH");
            summary.Trio(4,25,"Nhiệt độ phòng (°C)","Độ ẩm không khí (%)","Độ ẩm đất (%)");
            summary.Trio(5,42,Average(p=>p.Temp),Average(p=>p.Hum),Average(p=>p.Soil));
            summary.Banner(3,25,"02     /     HOẠT ĐỘNG THIẾT BỊ");
            summary.Trio(4,25,"Lần bật đèn","Lần tưới cây","Lần khóa bơm");
            summary.Trio(5,36,Count(n.Lights),Count(n.Pumps),Count(n.Locks));
            summary.Trio(4,25,"Thời gian đèn sáng","Thời gian bơm chạy","Giàn phơi  ·  Thu vào / Đưa ra");
            summary.Trio(6,31,seen.LightCoverage>0?Duration(seen.LightSeconds):"—",seen.Observed>0?Duration(seen.PumpSeconds):"—",
                seen.LightCoverage>0 || n.In>0 || n.Out>0?$"{n.In??0} / {n.Out??0}":"—");
            summary.Banner(3,25,"03     /     SỰ KIỆN CẢM BIẾN");
            summary.Trio(4,25,"Chuyển động","Phát hiện mưa","Cảnh báo cháy");
            summary.Trio(5,36,Count(n.Motion),Count(n.Rain),Count(n.Fire));
            if(points.Count>0)
                summary.Banner(2,26,$"Biên độ nhiệt trong kỳ     /     Thấp nhất  {points.Min(p=>p.Low):0.#} °C      •      Cao nhất  {points.Max(p=>p.High):0.#} °C");
            summary.Banner(n.Fire>0?8:7,32,n.Fire>0?"Đã ghi nhận cảnh báo cháy trong kỳ. Xem thời gian và chi tiết tại trang Nhật ký.":"Dấu — cho biết chưa đủ dữ liệu. Thời gian hoạt động không tính các khoảng mất liên lạc.");
            summary.Banner(2,26,$"Nhật ký hiển thị {events.Length} / {n.Total} sự kiện.     ·     Xem số liệu theo thời gian tại trang Môi trường.");
            Save("xl/worksheets/sheet1.xml",summary.Finish());
            var env=new Sheet([25,25,13,15,15,15,16,16]);
            env.Banner(1,36,brand+"     /     Môi trường");
            var scale=to==from?"15 phút":to.DayNumber-from.DayNumber<7?"giờ":"ngày";
            env.Banner(2,26,period+"     ·     Trung bình theo "+scale);
            env.Row(3,36,"Lần đo đầu","Lần đo cuối","Số mẫu","TB (°C)","Thấp (°C)","Cao (°C)","Không khí (%)","Đất (%)");
            foreach(var p in points)
                env.Row(env.Stripe,24,ReportText.Time(p.First),ReportText.Time(p.Last),p.Count,Math.Round(p.Temp,1),
                    Math.Round(p.Low,1),Math.Round(p.High,1),Math.Round(p.Hum,1),Math.Round(p.Soil,1));
            Save("xl/worksheets/sheet2.xml",env.Finish(true));
            var log=new Sheet([26,24,28,70]);
            log.Banner(1,36,brand+"     /     Nhật ký hoạt động");
            log.Banner(2,26,period+$"     ·     {events.Length} / {n.Total} sự kiện mới nhất");
            log.Row(3,28,"Thời gian","Nhóm","Nguồn","Hoạt động");
            foreach(var e in events)
                log.Row(e.Category=="BAO_CHAY"?8:log.Stripe,Math.Max(36,18*(1+e.Message.Length/54)),ReportText.Time(e.Timestamp),e.Group,e.Source,e.Message);
            Save("xl/worksheets/sheet3.xml",log.Finish(true));
        }
        return output.ToArray();
    }

    sealed class Sheet(double[] widths)
    {
        readonly XElement data=new(X+"sheetData");
        readonly List<XElement> merges=[];
        int row;
        public int Stripe=>row%2==0?9:10;
        public void Banner(int style,int height,string title)=>Write(style,height,widths.Length,[title]);
        public void Trio(int style,int height,params object[] cells)=>Write(style,height,2,cells);
        public void Row(int style,int height,params object[] cells)=>Write(style,height,1,cells);
        void Write(int style,int height,int span,object[] cells)
        {
            var line=new XElement(X+"row",A("r",++row),A("ht",height),A("customHeight",1));
            for(int i=0;i<cells.Length;i++){
                var col=(char)('A'+i*span);
                var address=$"{col}{row}";
                var cell=new XElement(X+"c",A("r",address),A("s",span==2 && style==5 ? 11+i : style));
                // Inline text keeps user-entered labels literal, including formula prefixes.
                if(cells[i] is string text)
                    cell.Add(A("t","inlineStr"),new XElement(X+"is",new XElement(X+"t",text)));
                else cell.Add(new XElement(X+"v",Convert.ToString(cells[i],CultureInfo.InvariantCulture)));
                line.Add(cell);
                if(span>1) merges.Add(new XElement(X+"mergeCell",A("ref",$"{address}:{(char)(col+span-1)}{row}")));
            }
            data.Add(line);
        }
        public XElement Finish(bool table=false)
        {
            if(table && row==3) Banner(7,32,"Chưa có dữ liệu trong khoảng thời gian này.");
            return new XElement(X+"worksheet",
                new XElement(X+"sheetPr",new XElement(X+"tabColor",A("rgb",widths.Length==6?"FF194941":widths.Length==8?"FF357692":"FFBD753C")),new XElement(X+"pageSetUpPr",A("fitToPage",1))),
                new XElement(X+"sheetViews",new XElement(X+"sheetView",A("workbookViewId",0),A("showGridLines",0),
                    table?new XElement(X+"pane",A("ySplit",3),A("topLeftCell","A4"),A("activePane","bottomLeft"),A("state","frozen")):null)),
                new XElement(X+"cols",widths.Select((w,i)=>new XElement(X+"col",A("min",i+1),A("max",i+1),A("width",w),A("customWidth",1)))),
                data,table && merges.Count==2?new XElement(X+"autoFilter",A("ref",$"A3:{(char)('A'+widths.Length-1)}{row}")):null,
                new XElement(X+"mergeCells",A("count",merges.Count),merges),
                table && widths.Length==8 && merges.Count==2
                    ? new[]{"D","G","H"}.Select((column,i)=>new XElement(X+"conditionalFormatting",A("sqref",$"{column}4:{column}{row}"),
                        new XElement(X+"cfRule",A("type","dataBar"),A("priority",i+1),new XElement(X+"dataBar",
                            new XElement(X+"cfvo",A("type","num"),A("val",0)),new XElement(X+"cfvo",A("type",i==0?"max":"num"),A("val",i==0?0:100)),
                            new XElement(X+"color",A("rgb",new[]{"FFF0B681","FF85C6E3","FF8DCCAC"}[i])))))) : null,
                new XElement(X+"printOptions",A("horizontalCentered",1)),
                new XElement(X+"pageMargins",A("left","0.3"),A("right","0.3"),A("top","0.5"),A("bottom","0.5"),A("header","0.2"),A("footer","0.2")),
                new XElement(X+"pageSetup",A("paperSize",9),A("orientation","landscape"),A("fitToWidth",1),A("fitToHeight",table?0:1)),
                new XElement(X+"headerFooter",new XElement(X+"oddFooter","&LSora Home&RTrang &P / &N")));
        }
    }

    static XElement Styles()
    {
        XElement Font(int size,string color,bool bold=false)=>new(X+"font",bold?new XElement(X+"b"):null,
            new XElement(X+"sz",A("val",size)),new XElement(X+"color",A("rgb","FF"+color)),new XElement(X+"name",A("val","Calibri")));
        XElement Fill(string color)=>new(X+"fill",new XElement(X+"patternFill",A("patternType","solid"),new XElement(X+"fgColor",A("rgb","FF"+color)),new XElement(X+"bgColor",A("indexed",64))));
        XElement Style(int font,int fill,bool center=false)=>new(X+"xf",A("fontId",font),A("fillId",fill),A("borderId",0),A("numFmtId",0),A("xfId",0),
            A("applyFont",1),A("applyFill",1),A("applyAlignment",1),new XElement(X+"alignment",A("vertical","center"),A("horizontal",center?"center":"left"),A("indent",center?0:1),A("wrapText",1)));
        return new XElement(X+"styleSheet",
            new XElement(X+"fonts",A("count",7),Font(11,"213B34"),Font(19,"FFFFFF",true),Font(11,"FFFFFF",true),
                Font(11,"315D51",true),Font(20,"164F40",true),Font(13,"234D42",true),Font(11,"962F28",true)),
            new XElement(X+"fills",A("count",9),new XElement(X+"fill",new XElement(X+"patternFill",A("patternType","none"))),
                new XElement(X+"fill",new XElement(X+"patternFill",A("patternType","gray125"))),
                Fill("183E36"),Fill("E2EEE6"),Fill("35705D"),Fill("EFF6F1"),Fill("FAF3E4"),Fill("FCE6E1"),Fill("FFFFFF")),
            new XElement(X+"borders",A("count",1),new XElement(X+"border")),
            new XElement(X+"cellStyleXfs",A("count",1),new XElement(X+"xf",A("numFmtId",0),A("fontId",0),A("fillId",0),A("borderId",0))),
            new XElement(X+"cellXfs",A("count",14),Style(0,0),Style(1,2),Style(0,3),Style(2,4),Style(3,5,true),
                Style(4,8,true),Style(5,8,true),Style(0,6),Style(6,7),Style(0,8),Style(0,5),Style(4,6,true),Style(4,3,true),Style(4,5,true)),
            new XElement(X+"cellStyles",A("count",1),new XElement(X+"cellStyle",A("name","Normal"),A("xfId",0),A("builtinId",0))));
    }
}
