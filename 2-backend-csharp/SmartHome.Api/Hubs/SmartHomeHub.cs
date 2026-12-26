using Microsoft.AspNetCore.SignalR;

namespace SmartHome.Api.Hubs;

/// <summary>
/// Lớp 1 (Presentation Layer): SignalR Hub kết nối thời gian thực 2 chiều với giao diện React (Web & Mobile).
/// </summary>
public class SmartHomeHub(SmartHome.Api.Security.AccountConnections? sessions = null) : Hub
{
    public override async Task OnConnectedAsync()
    {
        if(sessions!=null)await sessions.Add(Context);
        await base.OnConnectedAsync();
    }
    public override Task OnDisconnectedAsync(Exception? error)
    {
        sessions?.Remove(Context);
        return base.OnDisconnectedAsync(error);
    }
}
