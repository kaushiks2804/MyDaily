package com.mydaily;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class MyDailyIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private record AuthSession(String accessToken, Cookie refreshCookie, String email) {}

    private AuthSession registerUser(String name, String email, String password) throws Exception {
        String body = objectMapper.writeValueAsString(Map.of(
                "fullName", name,
                "email", email,
                "password", password
        ));
        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.accessToken").isString())
                .andExpect(jsonPath("$.user.email").value(email.toLowerCase()))
                .andExpect(jsonPath("$.user.preferences.theme").value("LIGHT"))
                .andReturn();

        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        Cookie refreshCookie = result.getResponse().getCookie("mydaily_refresh");
        assertThat(refreshCookie).isNotNull();
        return new AuthSession(json.get("accessToken").asText(), refreshCookie, email.toLowerCase());
    }

    @Test
    void authLifecycleRefreshRotationAndThemePersistence() throws Exception {
        String email = "auth-" + UUID.randomUUID() + "@example.com";
        AuthSession session = registerUser("Asha Nair", email, "SecurePass123!");

        // Protected route rejects unauthenticated access
        mockMvc.perform(get("/api/tasks"))
                .andExpect(status().isUnauthorized());

        // Duplicate registration returns 409
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Asha Duplicate",
                                "email", email,
                                "password", "SecurePass123!"
                        ))))
                .andExpect(status().isConflict());

        // Wrong password rejected
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", "WrongPassword!"
                        ))))
                .andExpect(status().isUnauthorized());

        // Theme update persists in DB
        mockMvc.perform(patch("/api/preferences/theme")
                        .header("Authorization", "Bearer " + session.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("theme", "DARK"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.theme").value("DARK"));

        // Refresh rotates refresh cookie and returns saved DARK theme
        MvcResult refreshed = mockMvc.perform(post("/api/auth/refresh")
                        .cookie(session.refreshCookie()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.preferences.theme").value("DARK"))
                .andReturn();

        Cookie rotatedCookie = refreshed.getResponse().getCookie("mydaily_refresh");
        assertThat(rotatedCookie).isNotNull();
        assertThat(rotatedCookie.getValue()).isNotEqualTo(session.refreshCookie().getValue());

        // Old refresh token is now revoked
        mockMvc.perform(post("/api/auth/refresh")
                        .cookie(session.refreshCookie()))
                .andExpect(status().isUnauthorized());

        // Logout revokes active refresh token
        mockMvc.perform(post("/api/auth/logout")
                        .cookie(rotatedCookie))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/auth/refresh")
                        .cookie(rotatedCookie))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void taskCrudSubtasksRecurringAndUserIsolation() throws Exception {
        AuthSession userA = registerUser("User A", "a-" + UUID.randomUUID() + "@example.com", "Password123!");
        AuthSession userB = registerUser("User B", "b-" + UUID.randomUUID() + "@example.com", "Password123!");

        LocalDate today = LocalDate.of(2026, 12, 27);

        // Create category for user A
        MvcResult catRes = mockMvc.perform(post("/api/categories")
                        .header("Authorization", "Bearer " + userA.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("name", "Study", "color", "#6F8F63"))))
                .andExpect(status().isCreated())
                .andReturn();
        String categoryId = objectMapper.readTree(catRes.getResponse().getContentAsString()).get("id").asText();

        // Create recurring task with subtask
        String taskBody = objectMapper.writeValueAsString(Map.of(
                "title", "Java Practice",
                "description", "Solve 3 problems",
                "categoryId", categoryId,
                "priority", "HIGH",
                "status", "PENDING",
                "dueDate", today.toString(),
                "recurrenceType", "DAILY",
                "recurrenceInterval", 1,
                "subtasks", List.of(Map.of("title", "Streams exercise", "completed", false))
        ));

        MvcResult taskRes = mockMvc.perform(post("/api/tasks")
                        .param("today", today.toString())
                        .header("Authorization", "Bearer " + userA.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(taskBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Java Practice"))
                .andExpect(jsonPath("$.subtasks.length()").value(1))
                .andReturn();

        JsonNode taskJson = objectMapper.readTree(taskRes.getResponse().getContentAsString());
        String taskId = taskJson.get("id").asText();
        String subtaskId = taskJson.get("subtasks").get(0).get("id").asText();

        // User B cannot access User A's task
        mockMvc.perform(get("/api/tasks/" + taskId)
                        .header("Authorization", "Bearer " + userB.accessToken()))
                .andExpect(status().isNotFound());

        // Toggle subtask
        mockMvc.perform(patch("/api/tasks/" + taskId + "/subtasks/" + subtaskId + "/toggle")
                        .header("Authorization", "Bearer " + userA.accessToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.completed").value(true));

        // Complete recurring task -> spawns next occurrence for tomorrow
        mockMvc.perform(patch("/api/tasks/" + taskId + "/status")
                        .param("today", today.toString())
                        .header("Authorization", "Bearer " + userA.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "COMPLETED"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.task.status").value("COMPLETED"))
                .andExpect(jsonPath("$.nextRecurringTask.dueDate").value(today.plusDays(1).toString()))
                .andExpect(jsonPath("$.nextRecurringTask.status").value("PENDING"))
                .andExpect(jsonPath("$.nextRecurringTask.subtasks[0].completed").value(false));

        // Dashboard shows today's completed task
        mockMvc.perform(get("/api/dashboard")
                        .param("today", today.toString())
                        .header("Authorization", "Bearer " + userA.accessToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalTodayTasks").value(1))
                .andExpect(jsonPath("$.completedTodayTasks").value(1))
                .andExpect(jsonPath("$.todayCompletionPercentage").value(100.0));

        // Calendar leap year boundary test (Feb 2028)
        mockMvc.perform(get("/api/calendar/month")
                        .param("year", "2028")
                        .param("month", "2")
                        .header("Authorization", "Bearer " + userA.accessToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.startDate").value("2028-02-01"))
                .andExpect(jsonPath("$.endDate").value("2028-02-29"));
    }

    @Test
    void checklistGenerationCellPersistenceDataPreservationAndCsvExport() throws Exception {
        AuthSession user = registerUser("Habit User", "h-" + UUID.randomUUID() + "@example.com", "Password123!");

        // Create January checklist with 3 rows and 31 days
        String createBody = objectMapper.writeValueAsString(Map.of(
                "title", "January Daily Habits",
                "description", "Consistent daily routine",
                "category", "Personal",
                "startDate", "2027-01-01",
                "endDate", "2027-01-31",
                "columnMode", "DATES",
                "rows", List.of("Wake Up Early", "Gym", "Java Practice")
        ));

        MvcResult createdRes = mockMvc.perform(post("/api/checklists")
                        .header("Authorization", "Bearer " + user.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.rows.length()").value(3))
                .andExpect(jsonPath("$.columns.length()").value(31))
                .andExpect(jsonPath("$.totalBoxes").value(93))
                .andReturn();

        JsonNode detail = objectMapper.readTree(createdRes.getResponse().getContentAsString());
        String checklistId = detail.get("id").asText();
        String row0Id = detail.get("rows").get(0).get("id").asText();
        String colDay5Id = detail.get("columns").get(4).get("id").asText();   // Jan 5
        String colDay28Id = detail.get("columns").get(27).get("id").asText(); // Jan 28

        // Tick Jan 5 and Jan 28
        mockMvc.perform(put("/api/checklists/" + checklistId + "/cells")
                        .header("Authorization", "Bearer " + user.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "rowId", row0Id, "columnId", colDay5Id, "checked", true
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.checkedBoxes").value(1));

        mockMvc.perform(put("/api/checklists/" + checklistId + "/cells")
                        .header("Authorization", "Bearer " + user.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "rowId", row0Id, "columnId", colDay28Id, "checked", true
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.checkedBoxes").value(2));

        // Renaming row preserves existing ticked data
        mockMvc.perform(put("/api/checklists/" + checklistId + "/rows/" + row0Id)
                        .header("Authorization", "Bearer " + user.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("label", "Wake Up 6 AM"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rows[0].label").value("Wake Up 6 AM"))
                .andExpect(jsonPath("$.checkedBoxes").value(2));

        // Deleting row with ticked data without confirmation fails with 409
        mockMvc.perform(delete("/api/checklists/" + checklistId + "/rows/" + row0Id)
                        .header("Authorization", "Bearer " + user.accessToken()))
                .andExpect(status().isConflict());

        // Shrinking range to Jan 1..Jan 20 without confirmation fails with 409 (Jan 28 tick would be lost)
        mockMvc.perform(put("/api/checklists/" + checklistId + "/date-range")
                        .header("Authorization", "Bearer " + user.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "startDate", "2027-01-01",
                                "endDate", "2027-01-20",
                                "regenerateDateColumns", true,
                                "confirmDataLoss", false
                        ))))
                .andExpect(status().isConflict());

        // Confirming shrink removes Jan 21..31 but preserves Jan 5 tick
        mockMvc.perform(put("/api/checklists/" + checklistId + "/date-range")
                        .header("Authorization", "Bearer " + user.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "startDate", "2027-01-01",
                                "endDate", "2027-01-20",
                                "regenerateDateColumns", true,
                                "confirmDataLoss", true
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.columns.length()").value(20))
                .andExpect(jsonPath("$.checkedBoxes").value(1));

        // CSV Export contains updated row label and DONE marker
        MvcResult csvRes = mockMvc.perform(get("/api/checklists/" + checklistId + "/export/csv")
                        .header("Authorization", "Bearer " + user.accessToken()))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("text/csv"))
                .andReturn();
        String csv = csvRes.getResponse().getContentAsString();
        assertThat(csv).contains("Wake Up 6 AM").contains("DONE").contains("2027-01-05");

        // Archive checklist
        mockMvc.perform(patch("/api/checklists/" + checklistId + "/archive")
                        .header("Authorization", "Bearer " + user.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("archived", true))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.archived").value(true));

        // Backup export includes user data
        mockMvc.perform(get("/api/backup/export")
                        .header("Authorization", "Bearer " + user.accessToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.application").value("MyDaily"))
                .andExpect(jsonPath("$.checklists.length()").value(1));
    }
}
