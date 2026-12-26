namespace SmartHome.Api.Data.Entities;

public class SensorReading
{
    public long Id { get; set; }
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
    public double Temp { get; set; }
    public double Hum { get; set; }
    public int Soil { get; set; }
    public int Flame { get; set; }
    public bool FireAlert { get; set; }
    public bool Rain { get; set; }
    public bool? LightOn { get; set; } // Null before lighting history was recorded.
    public bool PumpOn { get; set; }
}
