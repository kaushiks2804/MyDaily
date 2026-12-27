package com.mydaily.repository;

import com.mydaily.entity.ChecklistDayAward;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ChecklistDayAwardRepository extends JpaRepository<ChecklistDayAward, UUID> {
    Optional<ChecklistDayAward> findByChecklistIdAndColumnId(UUID checklistId, UUID columnId);
    List<ChecklistDayAward> findByChecklistId(UUID checklistId);
    void deleteByColumnId(UUID columnId);

    @Query("SELECT COALESCE(SUM(a.trophiesAwarded), 0) FROM ChecklistDayAward a WHERE a.user.id = :userId")
    int sumTrophiesAwardedByUserId(@Param("userId") UUID userId);
}
