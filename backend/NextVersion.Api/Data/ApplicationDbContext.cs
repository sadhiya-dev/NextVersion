using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using NextVersion.Api.Data.Entities;

namespace NextVersion.Api.Data;

public sealed class ApplicationDbContext(
    DbContextOptions<ApplicationDbContext> options)
    : IdentityDbContext<ApplicationUser, IdentityRole<Guid>, Guid>(options)
{
    public DbSet<Habit> Habits => Set<Habit>();
    public DbSet<HabitLog> HabitLogs => Set<HabitLog>();
    public DbSet<TaskItem> TaskItems => Set<TaskItem>();
    public DbSet<Goal> Goals => Set<Goal>();
    public DbSet<GoalMilestone> GoalMilestones => Set<GoalMilestone>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<ApplicationUser>()
            .HasIndex(user => user.NormalizedEmail)
            .HasDatabaseName("EmailIndex")
            .IsUnique()
            .HasFilter("[NormalizedEmail] IS NOT NULL");

        ConfigureHabit(modelBuilder);
        ConfigureHabitLog(modelBuilder);
        ConfigureTaskItem(modelBuilder);
        ConfigureGoal(modelBuilder);
        ConfigureGoalMilestone(modelBuilder);
    }

    private static void ConfigureHabit(ModelBuilder modelBuilder)
    {
        var entity = modelBuilder.Entity<Habit>();
        entity.ToTable("Habits", table =>
        {
            table.HasCheckConstraint(
                "CK_Habits_Frequency",
                "[Frequency] IS NULL OR [Frequency] IN (N'daily', N'selected')");
            table.HasCheckConstraint(
                "CK_Habits_WeekdayMask",
                "[WeekdayMask] IS NULL OR [WeekdayMask] <= 127");
            table.HasCheckConstraint(
                "CK_Habits_SelectedWeekdays",
                "[Frequency] IS NULL OR [Frequency] <> N'selected' OR " +
                "([WeekdayMask] IS NOT NULL AND [WeekdayMask] BETWEEN 1 AND 127)");
        });

        entity.HasKey(habit => habit.Id);
        entity.HasAlternateKey(habit => new { habit.Id, habit.OwnerId })
            .HasName("AK_Habits_Id_OwnerId");

        entity.Property(habit => habit.Name).HasMaxLength(120).IsRequired();
        entity.Property(habit => habit.Description).HasMaxLength(2000).IsRequired();
        entity.Property(habit => habit.Category).HasMaxLength(32).IsRequired();
        entity.Property(habit => habit.CreatedAt).HasColumnType("date");
        entity.Property(habit => habit.CreatedAtUtc).HasColumnType("datetime2(7)");
        entity.Property(habit => habit.Frequency).HasMaxLength(16);
        entity.Property(habit => habit.WeekdayMask).HasColumnType("tinyint");
        entity.Property(habit => habit.Color).HasMaxLength(7);
        entity.Property(habit => habit.Icon).HasMaxLength(64);

        entity.HasOne(habit => habit.Owner)
            .WithMany(user => user.Habits)
            .HasForeignKey(habit => habit.OwnerId)
            .OnDelete(DeleteBehavior.Cascade);

        entity.HasIndex(habit => new { habit.OwnerId, habit.CreatedAt });
    }

    private static void ConfigureHabitLog(ModelBuilder modelBuilder)
    {
        var entity = modelBuilder.Entity<HabitLog>();
        entity.ToTable("HabitLogs");
        entity.HasKey(log => log.Id);

        entity.Property(log => log.LocalDate).HasColumnType("date");
        entity.Property(log => log.CreatedAtUtc).HasColumnType("datetime2(7)");

        entity.HasOne(log => log.Habit)
            .WithMany(habit => habit.Logs)
            .HasForeignKey(log => new { log.HabitId, log.OwnerId })
            .HasPrincipalKey(habit => new { habit.Id, habit.OwnerId })
            .OnDelete(DeleteBehavior.Cascade);

        entity.HasIndex(log => new { log.HabitId, log.LocalDate })
            .IsUnique();
        entity.HasIndex(log => new { log.OwnerId, log.LocalDate });
    }

    private static void ConfigureTaskItem(ModelBuilder modelBuilder)
    {
        var entity = modelBuilder.Entity<TaskItem>();
        entity.ToTable("Tasks", table =>
            table.HasCheckConstraint(
                "CK_Tasks_Priority",
                "[Priority] IN (N'Low', N'Medium', N'High')"));
        entity.HasKey(task => task.Id);

        entity.Property(task => task.Title).HasMaxLength(200).IsRequired();
        entity.Property(task => task.Description).HasMaxLength(2000).IsRequired();
        entity.Property(task => task.DueDate).HasColumnType("date");
        entity.Property(task => task.ReminderTime).HasColumnType("time(0)");
        entity.Property(task => task.Priority).HasMaxLength(16).IsRequired();
        entity.Property(task => task.Category).HasMaxLength(32).IsRequired();
        entity.Property(task => task.CompletedAtDate).HasColumnType("date");
        entity.Property(task => task.CreatedAtUtc).HasColumnType("datetime2(7)");

        entity.HasOne(task => task.Owner)
            .WithMany(user => user.TaskItems)
            .HasForeignKey(task => task.OwnerId)
            .OnDelete(DeleteBehavior.Cascade);

        entity.HasIndex(task => new { task.OwnerId, task.DueDate });
        entity.HasIndex(task => new { task.OwnerId, task.CompletedAtDate });
    }

    private static void ConfigureGoal(ModelBuilder modelBuilder)
    {
        var entity = modelBuilder.Entity<Goal>();
        entity.ToTable("Goals", table =>
        {
            table.HasCheckConstraint(
                "CK_Goals_Progress",
                "[Progress] >= 0 AND [Progress] <= 100");
            table.HasCheckConstraint(
                "CK_Goals_TargetValue",
                "[TargetValue] IS NULL OR [TargetValue] > 0");
            table.HasCheckConstraint(
                "CK_Goals_CurrentValue",
                "[CurrentValue] IS NULL OR [CurrentValue] >= 0");
        });

        entity.HasKey(goal => goal.Id);
        entity.HasAlternateKey(goal => new { goal.Id, goal.OwnerId })
            .HasName("AK_Goals_Id_OwnerId");

        entity.Property(goal => goal.Title).HasMaxLength(200).IsRequired();
        entity.Property(goal => goal.Description).HasMaxLength(2000).IsRequired();
        entity.Property(goal => goal.Category).HasMaxLength(32).IsRequired();
        entity.Property(goal => goal.StartDate).HasColumnType("date");
        entity.Property(goal => goal.TargetDate).HasColumnType("date");
        entity.Property(goal => goal.Progress).HasPrecision(9, 4);
        entity.Property(goal => goal.TargetValue).HasPrecision(18, 4);
        entity.Property(goal => goal.CurrentValue).HasPrecision(18, 4);
        entity.Property(goal => goal.CreatedAt).HasColumnType("date");
        entity.Property(goal => goal.CreatedAtUtc).HasColumnType("datetime2(7)");

        entity.HasOne(goal => goal.Owner)
            .WithMany(user => user.Goals)
            .HasForeignKey(goal => goal.OwnerId)
            .OnDelete(DeleteBehavior.Cascade);

        entity.HasIndex(goal => new { goal.OwnerId, goal.TargetDate });
        entity.HasIndex(goal => new { goal.OwnerId, goal.Category });
    }

    private static void ConfigureGoalMilestone(ModelBuilder modelBuilder)
    {
        var entity = modelBuilder.Entity<GoalMilestone>();
        entity.ToTable("GoalMilestones", table =>
            table.HasCheckConstraint("CK_GoalMilestones_Position", "[Position] >= 0"));
        entity.HasKey(milestone => milestone.Id);

        entity.Property(milestone => milestone.Title).HasMaxLength(200).IsRequired();
        entity.Property(milestone => milestone.CreatedAtUtc).HasColumnType("datetime2(7)");

        entity.HasOne(milestone => milestone.Goal)
            .WithMany(goal => goal.Milestones)
            .HasForeignKey(milestone => new { milestone.GoalId, milestone.OwnerId })
            .HasPrincipalKey(goal => new { goal.Id, goal.OwnerId })
            .OnDelete(DeleteBehavior.Cascade);

        entity.HasIndex(milestone => new { milestone.GoalId, milestone.Position })
            .IsUnique();
    }
}
