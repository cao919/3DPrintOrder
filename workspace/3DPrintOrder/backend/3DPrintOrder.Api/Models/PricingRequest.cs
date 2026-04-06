namespace _3DPrintOrder.Api.Models;

public class PricingRequest
{
    public string FileId { get; set; } = string.Empty;
    public string Material { get; set; } = string.Empty;
    public string Color { get; set; } = string.Empty;
    public double Size { get; set; } = 100;
    public string Quality { get; set; } = string.Empty;
}

public class PricingResponse
{
    public double BasePrice { get; set; }
    public double MaterialCost { get; set; }
    public double LaborCost { get; set; }
    public double DifficultyMultiplier { get; set; }
    public double TotalPrice { get; set; }
    public double Volume { get; set; }
}

public class UploadResponse
{
    public string FileId { get; set; } = string.Empty;
    public string FileName { get; set; } = string.Empty;
    public long FileSize { get; set; }
    public string FileType { get; set; } = string.Empty;
    public double EstimatedVolume { get; set; }
}

public class CreateOrderRequest
{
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
}
