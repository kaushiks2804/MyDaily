package com.mydaily.service;

import com.mydaily.dto.game.TrophyAwardResult;
import com.mydaily.dto.task.*;
import com.mydaily.entity.Subtask;
import com.mydaily.entity.Task;
import com.mydaily.entity.TaskCategory;
import com.mydaily.entity.User;
import com.mydaily.entity.enums.RecurrenceType;
import com.mydaily.entity.enums.TaskPriority;
import com.mydaily.entity.enums.TaskStatus;
import com.mydaily.entity.enums.TaskView;
import com.mydaily.exception.ResourceNotFoundException;
import com.mydaily.mapper.TaskMapper;
import com.mydaily.repository.SubtaskRepository;
import com.mydaily.repository.TaskCategoryRepository;
import com.mydaily.repository.TaskRepository;
import com.mydaily.repository.UserRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

@Service
public class TaskService {

    private final TaskRepository taskRepository;
    private final SubtaskRepository subtaskRepository;
    private final TaskCategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final TaskMapper taskMapper;
    private final GamificationService gamificationService;

    public TaskService(
            TaskRepository taskRepository,
            SubtaskRepository subtaskRepository,
            TaskCategoryRepository categoryRepository,
            UserRepository userRepository,
            TaskMapper taskMapper,
            GamificationService gamificationService
    ) {
        this.taskRepository = taskRepository;
        this.subtaskRepository = subtaskRepository;
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
        this.taskMapper = taskMapper;
        this.gamificationService = gamificationService;
    }

    @Transactional(readOnly = true)
    public List<TaskDto> listTasks(
            UUID userId,
            TaskView view,
            String search,
            TaskStatus status,
            TaskPriority priority,
            UUID categoryId,
            LocalDate date,
            String sortBy,
            String sortDir,
            LocalDate todayParam
    ) {
        LocalDate today = todayParam != null ? todayParam : LocalDate.now();
        Specification<Task> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("user").get("id"), userId));

            if (view != null) {
                switch (view) {
                    case TODAY -> predicates.add(cb.equal(root.get("dueDate"), today));
                    case UPCOMING -> {
                        predicates.add(cb.greaterThan(root.get("dueDate"), today));
                        predicates.add(cb.notEqual(root.get("status"), TaskStatus.COMPLETED));
                    }
                    case PENDING -> predicates.add(cb.equal(root.get("status"), TaskStatus.PENDING));
                    case IN_PROGRESS -> predicates.add(cb.equal(root.get("status"), TaskStatus.IN_PROGRESS));
                    case COMPLETED -> predicates.add(cb.equal(root.get("status"), TaskStatus.COMPLETED));
                    case OVERDUE -> {
                        predicates.add(cb.lessThan(root.get("dueDate"), today));
                        predicates.add(cb.notEqual(root.get("status"), TaskStatus.COMPLETED));
                    }
                    case ALL -> {
                        // no extra predicate
                    }
                }
            }

            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (priority != null) {
                predicates.add(cb.equal(root.get("priority"), priority));
            }
            if (categoryId != null) {
                predicates.add(cb.equal(root.get("category").get("id"), categoryId));
            }
            if (date != null) {
                predicates.add(cb.equal(root.get("dueDate"), date));
            }
            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("title")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("description"), "")), pattern)
                ));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        List<Task> tasks = new ArrayList<>(taskRepository.findAll(spec));
        Comparator<Task> comparator = buildComparator(sortBy, sortDir);
        tasks.sort(comparator);

        return tasks.stream()
                .map(task -> taskMapper.toTaskDto(task, today))
                .toList();
    }

    @Transactional(readOnly = true)
    public TaskDto getTask(UUID userId, UUID taskId, LocalDate todayParam) {
        LocalDate today = todayParam != null ? todayParam : LocalDate.now();
        Task task = taskRepository.findByIdAndUserId(taskId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found."));
        return taskMapper.toTaskDto(task, today);
    }

    @Transactional
    public TaskDto createTask(UUID userId, TaskRequest request, LocalDate todayParam) {
        LocalDate today = todayParam != null ? todayParam : LocalDate.now();
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        Task task = new Task();
        task.setUser(user);
        applyTaskFields(userId, task, request);

        if (request.subtasks() != null) {
            int order = 0;
            for (SubtaskRequest stReq : request.subtasks()) {
                Subtask sub = new Subtask();
                sub.setTask(task);
                sub.setTitle(stReq.title().trim());
                sub.setCompleted(Boolean.TRUE.equals(stReq.completed()));
                sub.setSortOrder(stReq.sortOrder() != null ? stReq.sortOrder() : order);
                task.getSubtasks().add(sub);
                order++;
            }
        }

        if (task.getStatus() == TaskStatus.COMPLETED && task.getCompletedAt() == null) {
            task.setCompletedAt(Instant.now());
        }

        return taskMapper.toTaskDto(taskRepository.save(task), today);
    }

    @Transactional
    public TaskDto updateTask(UUID userId, UUID taskId, TaskRequest request, LocalDate todayParam) {
        LocalDate today = todayParam != null ? todayParam : LocalDate.now();
        Task task = taskRepository.findByIdAndUserId(taskId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found."));

        TaskStatus previousStatus = task.getStatus();
        applyTaskFields(userId, task, request);

        if (task.getStatus() == TaskStatus.COMPLETED && previousStatus != TaskStatus.COMPLETED) {
            task.setCompletedAt(Instant.now());
        } else if (task.getStatus() != TaskStatus.COMPLETED) {
            task.setCompletedAt(null);
        }

        if (request.subtasks() != null) {
            task.getSubtasks().clear();
            int order = 0;
            for (SubtaskRequest stReq : request.subtasks()) {
                Subtask sub = new Subtask();
                sub.setTask(task);
                sub.setTitle(stReq.title().trim());
                sub.setCompleted(Boolean.TRUE.equals(stReq.completed()));
                sub.setSortOrder(stReq.sortOrder() != null ? stReq.sortOrder() : order);
                task.getSubtasks().add(sub);
                order++;
            }
        }

        return taskMapper.toTaskDto(taskRepository.save(task), today);
    }

    @Transactional
    public TaskStatusUpdateResponse updateStatus(UUID userId, UUID taskId, TaskStatus newStatus, LocalDate todayParam) {
        LocalDate today = todayParam != null ? todayParam : LocalDate.now();
        Task task = taskRepository.findByIdAndUserId(taskId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found."));

        TaskStatus previousStatus = task.getStatus();
        task.setStatus(newStatus);

        TaskDto nextRecurringDto = null;
        TrophyAwardResult trophyAward = null;
        if (newStatus == TaskStatus.COMPLETED && previousStatus != TaskStatus.COMPLETED) {
            task.setCompletedAt(Instant.now());
            trophyAward = gamificationService.awardTaskCompletion(task, today);
            if (task.getRecurrenceType() != null && task.getRecurrenceType() != RecurrenceType.NONE) {
                Task next = spawnNextOccurrence(task, today);
                nextRecurringDto = taskMapper.toTaskDto(taskRepository.save(next), today);
            }
        } else if (newStatus != TaskStatus.COMPLETED) {
            task.setCompletedAt(null);
            if (previousStatus == TaskStatus.COMPLETED) {
                trophyAward = gamificationService.revertTaskCompletion(task, today);
            }
        }

        TaskDto updatedDto = taskMapper.toTaskDto(taskRepository.save(task), today);
        return new TaskStatusUpdateResponse(updatedDto, nextRecurringDto, trophyAward);
    }

    @Transactional
    public void deleteTask(UUID userId, UUID taskId) {
        Task task = taskRepository.findByIdAndUserId(taskId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found."));
        taskRepository.delete(task);
    }

    @Transactional
    public SubtaskDto addSubtask(UUID userId, UUID taskId, SubtaskRequest request) {
        Task task = taskRepository.findByIdAndUserId(taskId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found."));

        int nextOrder = request.sortOrder() != null ? request.sortOrder() : task.getSubtasks().size();
        Subtask sub = new Subtask();
        sub.setTask(task);
        sub.setTitle(request.title().trim());
        sub.setCompleted(Boolean.TRUE.equals(request.completed()));
        sub.setSortOrder(nextOrder);
        return taskMapper.toSubtaskDto(subtaskRepository.save(sub));
    }

    @Transactional
    public SubtaskDto updateSubtask(UUID userId, UUID taskId, UUID subtaskId, SubtaskRequest request) {
        Subtask sub = subtaskRepository.findByIdAndTaskIdAndTaskUserId(subtaskId, taskId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Subtask not found."));
        if (request.title() != null && !request.title().isBlank()) {
            sub.setTitle(request.title().trim());
        }
        if (request.completed() != null) {
            sub.setCompleted(request.completed());
        }
        if (request.sortOrder() != null) {
            sub.setSortOrder(request.sortOrder());
        }
        return taskMapper.toSubtaskDto(subtaskRepository.save(sub));
    }

    @Transactional
    public SubtaskDto toggleSubtask(UUID userId, UUID taskId, UUID subtaskId) {
        Subtask sub = subtaskRepository.findByIdAndTaskIdAndTaskUserId(subtaskId, taskId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Subtask not found."));
        sub.setCompleted(!sub.isCompleted());
        return taskMapper.toSubtaskDto(subtaskRepository.save(sub));
    }

    @Transactional
    public void deleteSubtask(UUID userId, UUID taskId, UUID subtaskId) {
        Subtask sub = subtaskRepository.findByIdAndTaskIdAndTaskUserId(subtaskId, taskId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Subtask not found."));
        subtaskRepository.delete(sub);
    }

    private void applyTaskFields(UUID userId, Task task, TaskRequest request) {
        task.setTitle(request.title().trim());
        task.setDescription(request.description() != null && !request.description().isBlank()
                ? request.description().trim() : null);

        if (request.categoryId() != null) {
            TaskCategory category = categoryRepository.findByIdAndUserId(request.categoryId(), userId)
                    .orElseThrow(() -> new ResourceNotFoundException("Selected category not found."));
            task.setCategory(category);
        } else {
            task.setCategory(null);
        }

        task.setPriority(request.priority() != null ? request.priority() : TaskPriority.MEDIUM);
        task.setStatus(request.status() != null ? request.status() : TaskStatus.PENDING);
        task.setDueDate(request.dueDate());
        task.setDueTime(request.dueTime());
        task.setRecurrenceType(request.recurrenceType() != null ? request.recurrenceType() : RecurrenceType.NONE);
        task.setRecurrenceInterval(request.recurrenceInterval() != null ? request.recurrenceInterval() : 1);
    }

    private Task spawnNextOccurrence(Task completedTask, LocalDate today) {
        LocalDate baseDate = completedTask.getDueDate() != null ? completedTask.getDueDate() : today;
        int interval = Math.max(1, completedTask.getRecurrenceInterval());
        LocalDate nextDate = switch (completedTask.getRecurrenceType()) {
            case DAILY -> baseDate.plusDays(interval);
            case WEEKLY -> baseDate.plusWeeks(interval);
            case MONTHLY -> baseDate.plusMonths(interval);
            case WEEKDAYS -> nextWeekday(baseDate, interval);
            case NONE -> baseDate;
        };

        Task next = new Task();
        next.setUser(completedTask.getUser());
        next.setCategory(completedTask.getCategory());
        next.setTitle(completedTask.getTitle());
        next.setDescription(completedTask.getDescription());
        next.setPriority(completedTask.getPriority());
        next.setStatus(TaskStatus.PENDING);
        next.setDueDate(nextDate);
        next.setDueTime(completedTask.getDueTime());
        next.setRecurrenceType(completedTask.getRecurrenceType());
        next.setRecurrenceInterval(interval);

        for (Subtask oldSub : completedTask.getSubtasks()) {
            Subtask sub = new Subtask();
            sub.setTask(next);
            sub.setTitle(oldSub.getTitle());
            sub.setCompleted(false);
            sub.setSortOrder(oldSub.getSortOrder());
            next.getSubtasks().add(sub);
        }
        return next;
    }

    private LocalDate nextWeekday(LocalDate date, int steps) {
        LocalDate current = date;
        int added = 0;
        while (added < steps) {
            current = current.plusDays(1);
            DayOfWeek dow = current.getDayOfWeek();
            if (dow != DayOfWeek.SATURDAY && dow != DayOfWeek.SUNDAY) {
                added++;
            }
        }
        return current;
    }

    private Comparator<Task> buildComparator(String sortBy, String sortDir) {
        boolean desc = "desc".equalsIgnoreCase(sortDir);
        String key = sortBy == null ? "dueDate" : sortBy.toLowerCase();

        Comparator<Task> cmp = switch (key) {
            case "priority" -> Comparator.comparingInt((Task t) -> t.getPriority().getWeight())
                    .thenComparing(t -> t.getDueDate() == null ? LocalDate.MAX : t.getDueDate());
            case "createdat", "created" -> Comparator.comparing(Task::getCreatedAt);
            case "title" -> Comparator.comparing(t -> t.getTitle().toLowerCase());
            default -> Comparator.comparing(
                    (Task t) -> t.getDueDate() == null ? LocalDate.MAX : t.getDueDate()
            ).thenComparing(t -> t.getDueTime() == null ? java.time.LocalTime.MAX : t.getDueTime())
                    .thenComparing(Comparator.comparingInt((Task t) -> t.getPriority().getWeight()).reversed());
        };

        return desc ? cmp.reversed() : cmp;
    }
}
