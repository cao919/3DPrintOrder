using _3DPrintOrder.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Newtonsoft.Json;

namespace _3DPrintOrder.Api.Controllers;

[ApiController]
[Route("api")]
public class UploadController : ControllerBase
{
    private readonly string _uploadDir;
    private readonly string _dataDir;
    private readonly ILogger<UploadController> _logger;
    private static readonly string[] AllowedExtensions = { ".stl", ".obj", ".3mf" };

    public UploadController(ILogger<UploadController> logger)
    {
        _logger = logger;
        var baseDir = AppContext.BaseDirectory;
        _uploadDir = Path.Combine(baseDir, "uploads");
        _dataDir = Path.Combine(baseDir, "data");
        Directory.CreateDirectory(_uploadDir);
        Directory.CreateDirectory(_dataDir);
    }

    [HttpPost("upload")]
    public async Task<IActionResult> Upload(IFormFile file)
    {
        if (file == null || file.Length == 0)
        {
            return BadRequest(new { error = "No file provided" });
        }

        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (!AllowedExtensions.Contains(ext))
        {
            return BadRequest(new { error = $"File type {ext} not supported. Supported: {string.Join(", ", AllowedExtensions)}" });
        }

        var fileId = Guid.NewGuid().ToString("N")[..16];
        var savedFileName = $"{fileId}{ext}";
        var filePath = Path.Combine(_uploadDir, savedFileName);

        await using (var stream = new FileStream(filePath, FileMode.Create))
        {
            await file.CopyToAsync(stream);
        }

        long fileSize = file.Length;
        double estimatedVolume = EstimateVolume(fileSize, ext);

        SaveFileMeta(new UploadResponse
        {
            FileId = fileId,
            FileName = file.FileName,
            FileSize = fileSize,
            FileType = ext.TrimStart('.').ToUpperInvariant(),
            EstimatedVolume = estimatedVolume
        });

        _logger.LogInformation("File uploaded: {FileId}, {FileName}, {Size} bytes", fileId, file.FileName, fileSize);

        return Ok(new UploadResponse
        {
            FileId = fileId,
            FileName = file.FileName,
            FileSize = fileSize,
            FileType = ext.TrimStart('.').ToUpperInvariant(),
            EstimatedVolume = estimatedVolume
        });
    }

    [HttpGet("files/{fileId}")]
    public IActionResult GetFileInfo(string fileId)
    {
        var metaFile = Path.Combine(_dataDir, $"{fileId}.meta.json");
        if (!System.IO.File.Exists(metaFile))
        {
            return NotFound(new { error = "File not found" });
        }

        var meta = JsonConvert.DeserializeObject<UploadResponse>(System.IO.File.ReadAllText(metaFile));
        return Ok(meta);
    }

    private double EstimateVolume(long fileSize, string ext)
    {
        double baseMultiplier = ext switch
        {
            ".stl" => 0.6,
            ".obj" => 0.5,
            ".3mf" => 0.7,
            _ => 0.5
        };

        double kbSize = fileSize / 1024.0;
        double estimatedCm3 = kbSize * baseMultiplier;
        return Math.Round(Math.Max(estimatedCm3, 5.0), 2);
    }

    private void SaveFileMeta(UploadResponse meta)
    {
        var metaFile = Path.Combine(_dataDir, $"{meta.FileId}.meta.json");
        System.IO.File.WriteAllText(metaFile, JsonConvert.SerializeObject(meta, Formatting.Indented));
    }
}
