using Microsoft.AspNetCore.Identity;

namespace NextVersion.Api.Data.Entities;

public sealed class ApplicationUser : IdentityUser<Guid>
{
    public ICollection<Habit> Habits { get; } = new List<Habit>();
    public ICollection<TaskItem> TaskItems { get; } = new List<TaskItem>();
    public ICollection<Goal> Goals { get; } = new List<Goal>();
}
