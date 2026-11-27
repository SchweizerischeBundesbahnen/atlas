package ch.sbb.line.directory.module.line.repository;

import ch.sbb.line.directory.module.line.entity.LineOverviewV3;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
@Transactional(readOnly = true)
public interface LineOverviewV3Repository extends JpaRepository<LineOverviewV3, Long>, JpaSpecificationExecutor<LineOverviewV3> {

}
