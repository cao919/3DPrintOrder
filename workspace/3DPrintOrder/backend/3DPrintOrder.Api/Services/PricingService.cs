using _3DPrintOrder.Api.Models;

namespace _3DPrintOrder.Api.Services;

public class PricingService
{
    private static readonly Dictionary<string, double> MaterialPrices = new()
    {
        { "PLA", 0.5 },
        { "ABS", 0.6 },
        { "树脂", 0.8 },
        { "金属", 5.0 }
    };

    private static readonly Dictionary<string, double> QualityMultipliers = new()
    {
        { "低", 1.0 },
        { "中", 1.3 },
        { "高", 1.8 }
    };

    private static readonly Dictionary<string, double> DifficultyByMaterial = new()
    {
        { "PLA", 1.0 },
        { "ABS", 1.1 },
        { "树脂", 1.2 },
        { "金属", 2.0 }
    };

    public PricingResponse CalculatePrice(PricingRequest request, double volume)
    {
        double materialPricePerGram = MaterialPrices.GetValueOrDefault(request.Material, 0.5);

        double weightGrams = volume * 1.2;
        double materialCost = Math.Round(weightGrams * materialPricePerGram, 2);

        double laborCost = Math.Round(50.0 + volume * 0.1, 2);

        double qualityMultiplier = QualityMultipliers.GetValueOrDefault(request.Quality, 1.0);

        double materialDiffMultiplier = DifficultyByMaterial.GetValueOrDefault(request.Material, 1.0);

        double sizeMultiplier = request.Size / 100.0;
        double difficultyMultiplier = qualityMultiplier * materialDiffMultiplier * sizeMultiplier;
        difficultyMultiplier = Math.Round(Math.Min(difficultyMultiplier, 2.5), 2);

        double basePrice = materialCost + laborCost;
        double totalPrice = Math.Round(basePrice * difficultyMultiplier, 2);

        return new PricingResponse
        {
            BasePrice = Math.Round(basePrice, 2),
            MaterialCost = materialCost,
            LaborCost = laborCost,
            DifficultyMultiplier = difficultyMultiplier,
            TotalPrice = totalPrice,
            Volume = Math.Round(volume, 2)
        };
    }
}
