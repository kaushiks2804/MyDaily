package com.mydaily.service;

import com.mydaily.dto.task.CategoryDto;
import com.mydaily.dto.task.CategoryRequest;
import com.mydaily.entity.TaskCategory;
import com.mydaily.entity.User;
import com.mydaily.exception.ConflictException;
import com.mydaily.exception.ResourceNotFoundException;
import com.mydaily.mapper.TaskMapper;
import com.mydaily.repository.TaskCategoryRepository;
import com.mydaily.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class TaskCategoryService {

    private final TaskCategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final TaskMapper taskMapper;

    public TaskCategoryService(
            TaskCategoryRepository categoryRepository,
            UserRepository userRepository,
            TaskMapper taskMapper
    ) {
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
        this.taskMapper = taskMapper;
    }

    @Transactional(readOnly = true)
    public List<CategoryDto> listCategories(UUID userId) {
        return categoryRepository.findByUserIdOrderByNameAsc(userId)
                .stream()
                .map(taskMapper::toCategoryDto)
                .toList();
    }

    @Transactional
    public CategoryDto createCategory(UUID userId, CategoryRequest request) {
        String name = request.name().trim();
        if (categoryRepository.existsByUserIdAndNameIgnoreCase(userId, name)) {
            throw new ConflictException("A category named '" + name + "' already exists.");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        TaskCategory category = new TaskCategory();
        category.setUser(user);
        category.setName(name);
        category.setColor(request.color() != null ? request.color() : "#6F8F63");
        return taskMapper.toCategoryDto(categoryRepository.save(category));
    }

    @Transactional
    public CategoryDto updateCategory(UUID userId, UUID categoryId, CategoryRequest request) {
        TaskCategory category = categoryRepository.findByIdAndUserId(categoryId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found."));
        String newName = request.name().trim();
        if (!category.getName().equalsIgnoreCase(newName)
                && categoryRepository.existsByUserIdAndNameIgnoreCase(userId, newName)) {
            throw new ConflictException("A category named '" + newName + "' already exists.");
        }
        category.setName(newName);
        if (request.color() != null) {
            category.setColor(request.color());
        }
        return taskMapper.toCategoryDto(categoryRepository.save(category));
    }

    @Transactional
    public void deleteCategory(UUID userId, UUID categoryId) {
        TaskCategory category = categoryRepository.findByIdAndUserId(categoryId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found."));
        categoryRepository.delete(category);
    }
}
