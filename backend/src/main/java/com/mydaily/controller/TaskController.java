package com.mydaily.controller;

import com.mydaily.dto.task.*;
import com.mydaily.entity.enums.TaskPriority;
import com.mydaily.entity.enums.TaskStatus;
import com.mydaily.entity.enums.TaskView;
import com.mydaily.security.SecurityUtils;
import com.mydaily.service.TaskService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/tasks")
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    @GetMapping
    public ResponseEntity<List<TaskDto>> listTasks(
            @RequestParam(required = false) TaskView view,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) TaskStatus status,
            @RequestParam(required = false) TaskPriority priority,
            @RequestParam(required = false) UUID categoryId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false, defaultValue = "dueDate") String sortBy,
            @RequestParam(required = false, defaultValue = "asc") String sortDir,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate today
    ) {
        return ResponseEntity.ok(taskService.listTasks(
                SecurityUtils.currentUserId(), view, search, status, priority, categoryId, date, sortBy, sortDir, today
        ));
    }

    @GetMapping("/{id}")
    public ResponseEntity<TaskDto> getTask(
            @PathVariable UUID id,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate today
    ) {
        return ResponseEntity.ok(taskService.getTask(SecurityUtils.currentUserId(), id, today));
    }

    @PostMapping
    public ResponseEntity<TaskDto> createTask(
            @Valid @RequestBody TaskRequest request,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate today
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(taskService.createTask(SecurityUtils.currentUserId(), request, today));
    }

    @PutMapping("/{id}")
    public ResponseEntity<TaskDto> updateTask(
            @PathVariable UUID id,
            @Valid @RequestBody TaskRequest request,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate today
    ) {
        return ResponseEntity.ok(taskService.updateTask(SecurityUtils.currentUserId(), id, request, today));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<TaskStatusUpdateResponse> updateStatus(
            @PathVariable UUID id,
            @Valid @RequestBody TaskStatusRequest request,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate today
    ) {
        return ResponseEntity.ok(taskService.updateStatus(
                SecurityUtils.currentUserId(), id, request.status(), today
        ));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTask(@PathVariable UUID id) {
        taskService.deleteTask(SecurityUtils.currentUserId(), id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{taskId}/subtasks")
    public ResponseEntity<SubtaskDto> addSubtask(
            @PathVariable UUID taskId,
            @Valid @RequestBody SubtaskRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(taskService.addSubtask(SecurityUtils.currentUserId(), taskId, request));
    }

    @PutMapping("/{taskId}/subtasks/{subtaskId}")
    public ResponseEntity<SubtaskDto> updateSubtask(
            @PathVariable UUID taskId,
            @PathVariable UUID subtaskId,
            @Valid @RequestBody SubtaskRequest request
    ) {
        return ResponseEntity.ok(taskService.updateSubtask(
                SecurityUtils.currentUserId(), taskId, subtaskId, request
        ));
    }

    @PatchMapping("/{taskId}/subtasks/{subtaskId}/toggle")
    public ResponseEntity<SubtaskDto> toggleSubtask(
            @PathVariable UUID taskId,
            @PathVariable UUID subtaskId
    ) {
        return ResponseEntity.ok(taskService.toggleSubtask(
                SecurityUtils.currentUserId(), taskId, subtaskId
        ));
    }

    @DeleteMapping("/{taskId}/subtasks/{subtaskId}")
    public ResponseEntity<Void> deleteSubtask(
            @PathVariable UUID taskId,
            @PathVariable UUID subtaskId
    ) {
        taskService.deleteSubtask(SecurityUtils.currentUserId(), taskId, subtaskId);
        return ResponseEntity.noContent().build();
    }
}
