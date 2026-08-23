package com.learningplanner.repository;

import com.learningplanner.entity.TaskAccountability;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TaskAccountabilityRepository extends JpaRepository<TaskAccountability, Long> {

    List<TaskAccountability> findByTaskIdOrderByRecordedAtDesc(Long taskId);

    Optional<TaskAccountability> findTopByTaskIdOrderByRecordedAtDesc(Long taskId);
}
