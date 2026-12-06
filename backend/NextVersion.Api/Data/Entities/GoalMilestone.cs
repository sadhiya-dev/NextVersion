namespace NextVersion.Api.Data.Entities;

public sealed class GoalMilestone
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid GoalId { get; set; }
    public Guid OwnerId { get; set; }
    public string Title { get; set; } = string.Empty;
    public bool IsCompleted { get; set; }
    public int Position { get; set; }
    public DateTime CreatedAtUtc { get; set; }

    public Goal Goal { get; set; } = null!;
}
