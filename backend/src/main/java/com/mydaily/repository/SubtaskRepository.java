package com.mydaily.repository;

import com.mydaily.entity.Subtask;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface SubtaskRepository extends JpaRepository<Subtask, UUID> {
    Optional<Subtask> findByIdAndTaskIdAndTaskUserId(UUID id, UUID taskId, UUID userId);
}
