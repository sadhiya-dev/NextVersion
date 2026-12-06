namespace NextVersion.Api.Data.Entities;

public sealed class HabitLog
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid HabitId { get; set; }
    public Guid OwnerId { get; set; }
    public DateOnly LocalDate { get; set; }
    public DateTime CreatedAtUtc { get; set; }

    public Habit Habit { get; set; } = null!;
}
