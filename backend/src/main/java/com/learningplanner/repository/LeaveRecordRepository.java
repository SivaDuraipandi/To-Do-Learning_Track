package com.learningplanner.repository;

import com.learningplanner.entity.LeaveRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface LeaveRecordRepository extends JpaRepository<LeaveRecord, Long> {

    List<LeaveRecord> findByCourseId(Long courseId);

    List<LeaveRecord> findByStartDateLessThanEqualAndEndDateGreaterThanEqual(LocalDate date1, LocalDate date2);

    List<LeaveRecord> findByEndDateGreaterThanEqualOrderByStartDateAsc(LocalDate date);
}
