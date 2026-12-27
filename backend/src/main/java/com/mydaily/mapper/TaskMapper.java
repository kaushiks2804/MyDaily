package com.mydaily.mapper;

import com.mydaily.dto.task.CategoryDto;
import com.mydaily.dto.task.SubtaskDto;
import com.mydaily.dto.task.TaskDto;
import com.mydaily.entity.Subtask;
import com.mydaily.entity.Task;
import com.mydaily.entity.TaskCategory;
import com.mydaily.entity.enums.TaskStatus;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.List;

@Component
public class TaskMapper {

    public CategoryDto toCategoryDto(TaskCategory category) {
        if (category == null) {
            return null;
        }
        return new CategoryDto(
                category.getId(),
                category.getName(),
                category.getColor(),
                category.getCreatedAt()
        );
    }

    public SubtaskDto toSubtaskDto(Subtask subtask) {
        return new SubtaskDto(
                subtask.getId(),
                subtask.getTitle(),
                subtask.isCompleted(),
                subtask.getSortOrder(),
                subtask.getCreatedAt(),
                subtask.getUpdatedAt()
        );
    }

    public TaskDto toTaskDto(Task task, LocalDate today) {
        boolean overdue = task.getDueDate() != null
                && task.getDueDate().isBefore(today)
                && task.getStatus() != TaskStatus.COMPLETED;

        List<SubtaskDto> subtasks = task.getSubtasks().stream()
                .map(this::toSubtaskDto)
                .toList();

        return new TaskDto(
                task.getId(),
                task.getTitle(),
                task.getDescription(),
                toCategoryDto(task.getCategory()),
                task.getPriority(),
                task.getStatus(),
                task.getDueDate(),
                task.getDueTime(),
                task.getRecurrenceType(),
                task.getRecurrenceInterval(),
                task.getCompletedAt(),
                task.getTrophiesAwarded(),
                subtasks,
                overdue,
                task.getCreatedAt(),
                task.getUpdatedAt()
        );
    }
}
