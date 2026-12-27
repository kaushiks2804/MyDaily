package com.mydaily.controller;

import com.mydaily.dto.auth.UserDto;
import com.mydaily.dto.checklist.ChecklistDetailDto;
import com.mydaily.dto.checklist.ChecklistSummaryDto;
import com.mydaily.dto.task.CategoryDto;
import com.mydaily.dto.task.TaskDto;
import com.mydaily.security.SecurityUtils;
import com.mydaily.service.AuthService;
import com.mydaily.service.ChecklistService;
import com.mydaily.service.TaskCategoryService;
import com.mydaily.service.TaskService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/backup")
public class BackupController {

    private final AuthService authService;
    private final TaskCategoryService categoryService;
    private final TaskService taskService;
    private final ChecklistService checklistService;

    public BackupController(
            AuthService authService,
            TaskCategoryService categoryService,
            TaskService taskService,
            ChecklistService checklistService
    ) {
        this.authService = authService;
        this.categoryService = categoryService;
        this.taskService = taskService;
        this.checklistService = checklistService;
    }

    @GetMapping("/export")
    @Transactional(readOnly = true)
    public ResponseEntity<Map<String, Object>> exportPersonalData() {
        UUID userId = SecurityUtils.currentUserId();
        UserDto user = authService.getCurrentUser(userId);
        List<CategoryDto> categories = categoryService.listCategories(userId);
        List<TaskDto> tasks = taskService.listTasks(userId, null, null, null, null, null, null, "createdAt", "asc", LocalDate.now());
        List<ChecklistSummaryDto> summaries = checklistService.listChecklists(userId, null);
        List<ChecklistDetailDto> checklists = summaries.stream()
                .map(s -> checklistService.getChecklist(userId, s.id()))
                .toList();

        Map<String, Object> backup = new LinkedHashMap<>();
        backup.put("application", "MyDaily");
        backup.put("schemaVersion", 1);
        backup.put("exportedAt", Instant.now().toString());
        backup.put("user", user);
        backup.put("categories", categories);
        backup.put("tasks", tasks);
        backup.put("checklists", checklists);

        String filename = "mydaily-backup-" + LocalDate.now() + ".json";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(MediaType.APPLICATION_JSON)
                .body(backup);
    }
}
