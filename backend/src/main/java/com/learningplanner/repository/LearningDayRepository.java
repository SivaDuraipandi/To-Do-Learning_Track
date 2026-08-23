package com.learningplanner.repository;

import com.learningplanner.entity.LearningDay;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface LearningDayRepository extends JpaRepository<LearningDay, Long> {

    List<LearningDay> findByCourseIdOrderByDayNumberAsc(Long courseId);

    Optional<LearningDay> findByCourseIdAndId(Long courseId, Long id);

    Optional<LearningDay> findByCourseIdAndDayNumber(Long courseId, Integer dayNumber);

    long countByCourseId(Long courseId);

    List<LearningDay> findByPlannedDateBetweenOrderByPlannedDateAsc(java.time.LocalDate start, java.time.LocalDate end);

    List<LearningDay> findByPlannedDate(java.time.LocalDate date);

    @Modifying
    @Query("DELETE FROM LearningDay d WHERE d.course.id = :courseId")
    void deleteByCourseId(@Param("courseId") Long courseId);
}
