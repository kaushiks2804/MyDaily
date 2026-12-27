package com.mydaily.service;

import com.mydaily.dto.auth.UpdatePreferenceRequest;
import com.mydaily.dto.auth.UserPreferenceDto;
import com.mydaily.entity.User;
import com.mydaily.entity.UserPreference;
import com.mydaily.entity.enums.TaskView;
import com.mydaily.entity.enums.ThemeMode;
import com.mydaily.entity.enums.WeekStartDay;
import com.mydaily.exception.ResourceNotFoundException;
import com.mydaily.repository.UserPreferenceRepository;
import com.mydaily.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class PreferenceService {

    private final UserPreferenceRepository preferenceRepository;
    private final UserRepository userRepository;

    public PreferenceService(UserPreferenceRepository preferenceRepository, UserRepository userRepository) {
        this.preferenceRepository = preferenceRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public UserPreference getOrCreatePreference(User user) {
        return preferenceRepository.findByUserId(user.getId()).orElseGet(() -> {
            UserPreference pref = new UserPreference();
            pref.setUser(user);
            pref.setTheme(ThemeMode.LIGHT);
            pref.setWeekStartsOn(WeekStartDay.MONDAY);
            pref.setDefaultTaskView(TaskView.TODAY);
            return preferenceRepository.save(pref);
        });
    }

    @Transactional
    public UserPreferenceDto getPreferences(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        return toDto(getOrCreatePreference(user));
    }

    @Transactional
    public UserPreferenceDto updatePreferences(UUID userId, UpdatePreferenceRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        UserPreference pref = getOrCreatePreference(user);

        if (request.theme() != null) {
            pref.setTheme(request.theme());
        }
        if (request.weekStartsOn() != null) {
            pref.setWeekStartsOn(request.weekStartsOn());
        }
        if (request.defaultTaskView() != null) {
            pref.setDefaultTaskView(request.defaultTaskView());
        }
        return toDto(preferenceRepository.save(pref));
    }

    public UserPreferenceDto toDto(UserPreference pref) {
        return new UserPreferenceDto(
                pref.getTheme(),
                pref.getWeekStartsOn(),
                pref.getDefaultTaskView(),
                pref.getUpdatedAt()
        );
    }
}
