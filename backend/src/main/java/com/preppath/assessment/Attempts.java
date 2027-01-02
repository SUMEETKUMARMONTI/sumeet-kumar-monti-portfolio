package com.preppath.assessment;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.preppath.catalog.Catalog.*;
import java.time.*;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
class Attempts {
  private final JdbcTemplate db;

  Object draft(long uid, long id, long qid) {
    return db.queryForList(
        "select language,source from code_drafts d join attempts a on d.attempt=a.id where a.uid=?"
            + " and a.id=? and d.question=?",
        uid,
        id,
        qid);
  }

  void saveDraft(long id, long question, String language, String source) {
    db.update(
        "insert into code_drafts values(?,?,?,?) on conflict(attempt,question) do update set"
            + " language=excluded.language,source=excluded.source",
        id,
        question,
        language,
        source);
  }

  final ObjectMapper json;

  Attempts(JdbcTemplate db, ObjectMapper json) {
    this.db = db;
    this.json = json;
  }

  record Attempt(
      long id,
      long uid,
      int target,
      String kind,
      Instant expires,
      List<Question> items,
      List<Skill> matrix,
      Map<Long, String> answers,
      Scoring.Report report) {}

  <T> T read(String raw, TypeReference<T> type) {
    try {
      return json.readValue(raw, type);
    } catch (Exception e) {
      throw new IllegalStateException(e);
    }
  }

  String write(Object o) {
    try {
      return json.writeValueAsString(o);
    } catch (Exception e) {
      throw new IllegalStateException(e);
    }
  }

  Attempt load(long uid, long id) {
    return db
        .query(
            "select * from attempts where uid=? and id=? for update",
            (r, i) ->
                new Attempt(
                    id,
                    uid,
                    r.getInt("target"),
                    r.getString("kind"),
                    r.getTimestamp("expires").toInstant(),
                    read(r.getString("items"), new TypeReference<>() {}),
                    read(r.getString("requirements"), new TypeReference<>() {}),
                    read(r.getString("answers"), new TypeReference<>() {}),
                    r.getString("report") == null
                        ? null
                        : read(r.getString("report"), new TypeReference<>() {})),
            uid,
            id)
        .stream()
        .findFirst()
        .orElseThrow(IllegalArgumentException::new);
  }

  Long active(long uid) {
    return db.queryForObject(
        "select max(id) from attempts where uid=? and report is null", Long.class, uid);
  }

  long start(
      long uid, int target, String kind, List<Question> items, List<Skill> matrix, int seconds) {
    for (var q : items)
      db.update(
          "insert into seen values(?,?,now()) on conflict(uid,qid) do update set last_used=now()",
          uid,
          q.id());
    return db.queryForObject(
        "insert into attempts(uid,target,kind,expires,items,requirements) values(?,?,?,now()+? *"
            + " interval '1 second',?,?) returning id",
        Long.class,
        uid,
        target,
        kind,
        seconds,
        write(items),
        write(matrix));
  }
}
