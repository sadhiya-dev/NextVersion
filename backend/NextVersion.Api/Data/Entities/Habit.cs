namespace NextVersion.Api.Data.Entities;

public sealed class Habit
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid OwnerId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public DateOnly CreatedAt { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public string? Frequency { get; set; }
    public byte? WeekdayMask { get; set; }
    public string? Color { get; set; }
    public string? Icon { get; set; }

    public ApplicationUser Owner { get; set; } = null!;
    public ICollection<HabitLog> Logs { get; } = new List<HabitLog>();
}
