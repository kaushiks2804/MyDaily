package com.mydaily.repository;

import com.mydaily.entity.TrophyEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface TrophyEventRepository extends JpaRepository<TrophyEvent, UUID> {
    List<TrophyEvent> findTop40ByUserIdOrderByCreatedAtDesc(UUID userId);
}
