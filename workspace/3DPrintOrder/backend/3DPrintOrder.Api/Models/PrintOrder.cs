namespace _3DPrintOrder.Api.Models;

public enum OrderStatus
{
    Pending,
    Confirmed,
    Slicing,
    Printing,
    Completed,
    Cancelled
}

public class PrintOrder
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..12].ToUpper();
    public string FileId { get; set; } = string.Empty;
    public string FileName { get; set; } = string.Empty;
    public string Material { get; set; } = string.Empty;
    public string Color { get; set; } = string.Empty;
    public double Size { get; set; } = 100;
    public string Quality { get; set; } = string.Empty;
    public string CustomerName { get; set; } = string.Empty;
    public string CustomerPhone { get; set; } = string.Empty;
    public string CustomerNote { get; set; } = string.Empty;
    public double Volume { get; set; }
    public double BasePrice { get; set; }
    public double MaterialCost { get; set; }
    public double LaborCost { get; set; }
    public double DifficultyMultiplier { get; set; }
    public double TotalPrice { get; set; }
    public OrderStatus Status { get; set; } = OrderStatus.Pending;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
}
