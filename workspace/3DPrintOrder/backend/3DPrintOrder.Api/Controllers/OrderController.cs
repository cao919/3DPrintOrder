using _3DPrintOrder.Api.Models;
using _3DPrintOrder.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Newtonsoft.Json;

namespace _3DPrintOrder.Api.Controllers;

[ApiController]
[Route("api")]
public class OrderController : ControllerBase
{
    private readonly string _ordersFile;
    private readonly ILogger<OrderController> _logger;
    private readonly PricingService _pricingService;

    public OrderController(ILogger<OrderController> logger)
    {
        _logger = logger;
        var baseDir = AppContext.BaseDirectory;
        var dataDir = Path.Combine(baseDir, "data");
        Directory.CreateDirectory(dataDir);
        _ordersFile = Path.Combine(dataDir, "orders.json");
        _pricingService = new PricingService();
    }

    [HttpPost("pricing")]
    public IActionResult CalculatePrice([FromBody] PricingRequest request)
    {
        if (string.IsNullOrEmpty(request.Material))
        {
            return BadRequest(new { error = "Material is required" });
        }

        double volume = request.Size / 100.0 * 50.0;
        if (!string.IsNullOrEmpty(request.FileId))
        {
            var metaFile = Path.Combine(AppContext.BaseDirectory, "data", $"{request.FileId}.meta.json");
            if (System.IO.File.Exists(metaFile))
            {
                var meta = JsonConvert.DeserializeObject<UploadResponse>(System.IO.File.ReadAllText(metaFile));
                if (meta != null)
                {
                    volume = meta.EstimatedVolume * (request.Size / 100.0);
                }
            }
        }

        var result = _pricingService.CalculatePrice(request, volume);
        _logger.LogInformation("Pricing calculated for {FileId}: {Total} RMB", request.FileId, result.TotalPrice);
        return Ok(result);
    }

    [HttpPost("orders")]
    public IActionResult CreateOrder([FromBody] CreateOrderRequest request)
    {
        if (string.IsNullOrEmpty(request.CustomerName) || string.IsNullOrEmpty(request.CustomerPhone))
        {
            return BadRequest(new { error = "Customer name and phone are required" });
        }

        var orders = LoadOrders();
        var order = new PrintOrder
        {
            FileId = request.FileId,
            FileName = request.FileName,
            Material = request.Material,
            Color = request.Color,
            Size = request.Size,
            Quality = request.Quality,
            CustomerName = request.CustomerName,
            CustomerPhone = request.CustomerPhone,
            CustomerNote = request.CustomerNote,
            Volume = request.Volume,
            BasePrice = request.BasePrice,
            MaterialCost = request.MaterialCost,
            LaborCost = request.LaborCost,
            DifficultyMultiplier = request.DifficultyMultiplier,
            TotalPrice = request.TotalPrice,
            Status = OrderStatus.Pending,
            CreatedAt = DateTime.UtcNow
        };

        orders.Add(order);
        SaveOrders(orders);

        _logger.LogInformation("Order created: {OrderId} - {CustomerName}", order.Id, order.CustomerName);
        return Ok(order);
    }

    [HttpGet("orders/{id}")]
    public IActionResult GetOrder(string id)
    {
        var orders = LoadOrders();
        var order = orders.FirstOrDefault(o => o.Id.Equals(id, StringComparison.OrdinalIgnoreCase));
        if (order == null)
        {
            return NotFound(new { error = "Order not found" });
        }
        return Ok(order);
    }

    private List<PrintOrder> LoadOrders()
    {
        if (!System.IO.File.Exists(_ordersFile))
        {
            return new List<PrintOrder>();
        }
        var json = System.IO.File.ReadAllText(_ordersFile);
        return JsonConvert.DeserializeObject<List<PrintOrder>>(json) ?? new List<PrintOrder>();
    }

    private void SaveOrders(List<PrintOrder> orders)
    {
        System.IO.File.WriteAllText(_ordersFile, JsonConvert.SerializeObject(orders, Formatting.Indented));
    }
}
