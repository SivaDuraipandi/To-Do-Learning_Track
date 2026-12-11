package com.learningplanner.repository;

import com.learningplanner.entity.Task;
import com.learningplanner.entity.TaskStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface TaskRepository extends JpaRepository<Task, Long> {

    List<Task> findByLearningDayIdOrderByCreatedAtAsc(Long learningDayId);

    List<Task> findByLearningDay_Course_Id(Long courseId);

    List<Task> findByLearningDay_PlannedDateOrderByLearningDay_DayNumberAsc(LocalDate date);

    long countByLearningDayId(Long learningDayId);

    long countByLearningDayIdAndStatus(Long learningDayId, TaskStatus status);

    long countByLearningDay_Course_Id(Long courseId);

    long countByLearningDay_Course_IdAndStatus(Long courseId, TaskStatus status);

    long countByStatus(TaskStatus status);

    List<Task> findByStatus(TaskStatus status);

    @Query("SELECT t FROM Task t WHERE t.completedDate BETWEEN :startDate AND :endDate")
    List<Task> findByCompletedDateBetween(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    @Query("SELECT t FROM Task t WHERE t.learningDay.plannedDate = :today AND t.status != com.learningplanner.entity.TaskStatus.COMPLETED")
    List<Task> findPendingTasksForDate(@Param("today") LocalDate today);
}
