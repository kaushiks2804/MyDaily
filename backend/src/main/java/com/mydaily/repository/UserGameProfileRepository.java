package com.mydaily.repository;

import com.mydaily.entity.UserGameProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

public interface UserGameProfileRepository extends JpaRepository<UserGameProfile, UUID> {
}
