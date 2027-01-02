package com.preppath.quick;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
class QuickRepository {
  private final JdbcTemplate db;
  private final ObjectMapper json;

  QuickRepository(JdbcTemplate db, ObjectMapper json) {
    this.db = db;
    this.json = json;
  }

  void save(long uid, QuickCheck.Submission s) throws Exception {
    db.update(
        "insert into quick_results(uid,submission) values(?,?) on conflict(uid) do update set"
            + " submission=excluded.submission,saved_at=now()",
        uid,
        json.writeValueAsString(s));
  }

  Optional<QuickCheck.Submission> load(long uid) throws Exception {
    var rows =
        db.queryForList("select submission from quick_results where uid=?", String.class, uid);
    return rows.isEmpty()
        ? Optional.empty()
        : Optional.of(json.readValue(rows.getFirst(), QuickCheck.Submission.class));
  }

  void flag(int id, String reason) {
    db.update(
        "insert into quick_issues(question_id,reason) values(?,?) on conflict(question_id,reason)"
            + " do update set reports=quick_issues.reports+1,last_report=now(),resolved=false",
        id,
        reason);
  }

  List<Map<String, Object>> issues() {
    return db.queryForList(
        "select question_id,reason,reports,last_report from quick_issues where not resolved order"
            + " by last_report desc");
  }

  void resolve(int id, String reason) {
    db.update("update quick_issues set resolved=true where question_id=? and reason=?", id, reason);
  }
}
