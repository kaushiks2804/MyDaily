package com.mydaily.repository;

import com.mydaily.entity.Checklist;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ChecklistRepository extends JpaRepository<Checklist, UUID> {
    Optional<Checklist> findByIdAndUserId(UUID id, UUID userId);
    List<Checklist> findByUserIdOrderByArchivedAscUpdatedAtDesc(UUID userId);
    List<Checklist> findByUserIdAndArchivedOrderByUpdatedAtDesc(UUID userId, boolean archived);

    @Query("SELECT c FROM Checklist c WHERE c.user.id = :userId AND c.startDate <= :endDate AND c.endDate >= :startDate ORDER BY c.archived ASC, c.startDate DESC")
    List<Checklist> findOverlappingRange(
            @Param("userId") UUID userId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate);
}
