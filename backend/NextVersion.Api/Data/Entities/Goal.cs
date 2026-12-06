namespace NextVersion.Api.Data.Entities;

public sealed class Goal
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid OwnerId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public DateOnly? StartDate { get; set; }
    public DateOnly TargetDate { get; set; }
    public decimal Progress { get; set; }
    public decimal? TargetValue { get; set; }
    public decimal? CurrentValue { get; set; }
    public DateOnly CreatedAt { get; set; }
    public DateTime CreatedAtUtc { get; set; }

    public ApplicationUser Owner { get; set; } = null!;
    public ICollection<GoalMilestone> Milestones { get; } = new List<GoalMilestone>();
}
