namespace NextVersion.Api.Data.Entities;

public sealed class TaskItem
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid OwnerId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public DateOnly DueDate { get; set; }
    public TimeOnly? ReminderTime { get; set; }
    public string Priority { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public DateOnly? CompletedAtDate { get; set; }
    public DateTime CreatedAtUtc { get; set; }

    public ApplicationUser Owner { get; set; } = null!;
}
