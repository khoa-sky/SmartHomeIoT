using System.Reflection;
using System.Text;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using SmartHome.Api.Services;
using Xunit;

namespace SmartHome.Api.Tests;
public class WifiRelayTests
{
    private static MqttWorkerService Worker(string name, bool tls=true, bool enable=true)
    {
        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string,string?> {
            ["Network:Device"]=name, ["Network:Enabled"]=enable.ToString(), ["MqttSettings:UseTls"]=tls.ToString()
        }).Build();
        return new MqttWorkerService(NullLogger<MqttWorkerService>.Instance,config,null!,null!);
    }
    [Fact]
    public void FailsClosed()
    {
        Assert.Null(Worker("SoraHome-1234",false).NetworkDevice);
        Assert.Null(Worker("SoraHome-1234",true,false).NetworkDevice);
        Assert.Null(Worker("SoraHome-1234/#").NetworkDevice);
        Assert.False(WifiRelay.IsId("bad"));
        Assert.False(WifiRelay.IsEnvelope("{\"password\":\"not accepted\"}",1064));
        Assert.False(WifiRelay.IsEnvelope(new string('A',1068),1064));
    }
    [Fact]
    public async Task RoutesOnlyOneRequestAndMatchesReply()
    {
        var w=Worker("SoraHome-1234");
        using var sink=new MemoryStream();
        var flags=BindingFlags.Instance|BindingFlags.NonPublic;
        typeof(MqttWorkerService).GetField("_readyStream",flags)!.SetValue(w,sink);
        var receive=typeof(MqttWorkerService).GetMethod("ReceiveNetwork",flags)!;
        var packet=new WifiRelay.Packet(Guid.NewGuid().ToString("N"),Convert.ToBase64String(new byte[80]));
        var waiting=w.ExchangeAsync(packet,default);
        Assert.Contains("smarthome/khoa2026/network/SoraHome-1234/request"+packet.Id+"."+packet.Envelope,Encoding.ASCII.GetString(sink.ToArray()));
        Assert.Null(await w.ExchangeAsync(packet,default));
        receive.Invoke(w,new object[]{Guid.NewGuid().ToString("N")+"."+packet.Envelope});
        receive.Invoke(w,new object[]{packet.Id+".invalid"});
        Assert.False(waiting.IsCompleted);
        receive.Invoke(w,new object[]{packet.Id+"."+packet.Envelope});
        Assert.Equal(packet,await waiting);
    }
}
