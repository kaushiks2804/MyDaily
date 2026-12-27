package com.mydaily.repository;

import com.mydaily.entity.Task;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TaskRepository extends JpaRepository<Task, UUID>, JpaSpecificationExecutor<Task> {
    Optional<Task> findByIdAndUserId(UUID id, UUID userId);

    List<Task> findByUserIdOrderByCreatedAtDesc(UUID userId);

    @Query("SELECT DISTINCT t FROM Task t LEFT JOIN FETCH t.category LEFT JOIN FETCH t.subtasks WHERE t.user.id = :userId AND t.dueDate BETWEEN :start AND :end ORDER BY t.dueDate ASC, t.dueTime ASC")
    List<Task> findByUserIdAndDueDateBetween(
            @Param("userId") UUID userId,
            @Param("start") LocalDate start,
            @Param("end") LocalDate end);

    @Query("SELECT DISTINCT t FROM Task t LEFT JOIN FETCH t.category LEFT JOIN FETCH t.subtasks WHERE t.user.id = :userId AND t.dueDate = :date ORDER BY t.dueTime ASC, t.createdAt ASC")
    List<Task> findByUserIdAndDueDate(@Param("userId") UUID userId, @Param("date") LocalDate date);

    @Query("SELECT COUNT(t) FROM Task t WHERE t.user.id = :userId AND t.dueDate = :today")
    long countTodayTotal(@Param("userId") UUID userId, @Param("today") LocalDate today);

    @Query("SELECT COUNT(t) FROM Task t WHERE t.user.id = :userId AND t.dueDate = :today AND t.status = 'COMPLETED'")
    long countTodayCompleted(@Param("userId") UUID userId, @Param("today") LocalDate today);

    @Query("SELECT COUNT(t) FROM Task t WHERE t.user.id = :userId AND t.dueDate = :today AND t.status <> 'COMPLETED'")
    long countTodayPending(@Param("userId") UUID userId, @Param("today") LocalDate today);

    @Query("SELECT COUNT(t) FROM Task t WHERE t.user.id = :userId AND t.dueDate < :today AND t.status <> 'COMPLETED'")
    long countOverdue(@Param("userId") UUID userId, @Param("today") LocalDate today);

    @Query("SELECT COALESCE(SUM(t.trophiesAwarded), 0) FROM Task t WHERE t.user.id = :userId")
    int sumTrophiesAwardedByUserId(@Param("userId") UUID userId);

    @Query("SELECT DISTINCT t FROM Task t LEFT JOIN FETCH t.category LEFT JOIN FETCH t.subtasks WHERE t.user.id = :userId AND t.dueDate >= :today AND t.dueDate <= :endDate AND t.status <> 'COMPLETED' ORDER BY t.dueDate ASC, t.dueTime ASC")
    List<Task> findUpcomingDeadlines(
            @Param("userId") UUID userId,
            @Param("today") LocalDate today,
            @Param("endDate") LocalDate endDate);
}
