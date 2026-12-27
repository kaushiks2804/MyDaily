package com.mydaily.entity;

import com.mydaily.entity.enums.TaskView;
import com.mydaily.entity.enums.ThemeMode;
import com.mydaily.entity.enums.WeekStartDay;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "user_preferences")
public class UserPreference {

    @Id
    @Column(nullable = false, updatable = false)
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private ThemeMode theme = ThemeMode.LIGHT;

    @Enumerated(EnumType.STRING)
    @Column(name = "week_starts_on", nullable = false, length = 16)
    private WeekStartDay weekStartsOn = WeekStartDay.MONDAY;

    @Enumerated(EnumType.STRING)
    @Column(name = "default_task_view", nullable = false, length = 32)
    private TaskView defaultTaskView = TaskView.TODAY;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    public void prePersist() {
        if (this.id == null) {
            this.id = UUID.randomUUID();
        }
        this.updatedAt = Instant.now();
    }

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }

    public ThemeMode getTheme() { return theme; }
    public void setTheme(ThemeMode theme) { this.theme = theme; }

    public WeekStartDay getWeekStartsOn() { return weekStartsOn; }
    public void setWeekStartsOn(WeekStartDay weekStartsOn) { this.weekStartsOn = weekStartsOn; }

    public TaskView getDefaultTaskView() { return defaultTaskView; }
    public void setDefaultTaskView(TaskView defaultTaskView) { this.defaultTaskView = defaultTaskView; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
