package com.preppath.catalog;

import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class Catalog {
  final JdbcTemplate db;

  public Catalog(JdbcTemplate db) {
    this.db = db;
  }

  public record Skill(
      String skill,
      int weight,
      String difficulty,
      int required,
      boolean mandatory,
      int hours,
      String prerequisites,
      boolean estimated) {}

  public List<Skill> skills(int target) {
    return db.query(
        "select * from requirements where target=? order by weight desc, skill",
        (r, i) ->
            new Skill(
                r.getString("skill"),
                r.getInt("weight"),
                r.getString("difficulty"),
                r.getInt("required"),
                r.getBoolean("mandatory"),
                r.getInt("hours"),
                r.getString("prerequisites"),
                r.getBoolean("estimated")),
        target);
  }

  public record Question(
      long id,
      String skill,
      String topic,
      String difficulty,
      String kind,
      String prompt,
      List<String> choices,
      String answer,
      String explanation,
      String tests) {}

  public List<Question> select(long uid, String skill, String kind, String difficulty, int limit) {
    return db.query(
        """
        select q.* from questions q left join seen s on q.id=s.qid and s.uid=?
        where q.skill=? and q.kind=? and status='ACTIVE'
        order by s.last_used asc nulls first,(q.difficulty=?) desc,random() limit ?
        """,
        (r, i) ->
            new Question(
                r.getLong("id"),
                skill,
                r.getString("topic"),
                r.getString("difficulty"),
                kind,
                r.getString("prompt"),
                Arrays.asList((String[]) r.getArray("choices").getArray()),
                r.getString("answer"),
                r.getString("explanation"),
                r.getString("tests")),
        uid,
        skill,
        kind,
        difficulty,
        limit);
  }

  public long draft(
      String skill,
      String topic,
      String difficulty,
      String kind,
      String prompt,
      List<String> choices,
      String answer,
      String explanation,
      String source) {
    if (!List.of("MCQ", "INTERVIEW", "SHORT").contains(kind)
        || !List.of("Easy", "Medium", "Hard").contains(difficulty)
        || kind.equals("MCQ")
            && (!choices.contains(answer)
                || new HashSet<>(choices).size() != 4
                || choices.size() != 4)
        || db.queryForObject(
                "select count(*) from requirements where skill=?", Integer.class, skill)
            == 0) throw new IllegalArgumentException();
    return db.queryForObject(
        "insert into"
            + " questions(skill,topic,difficulty,kind,prompt,choices,answer,explanation,source,status)"
            + " values(?,?,?,?,?,?,?,?,?,'DRAFT') returning id",
        Long.class,
        skill,
        topic,
        difficulty,
        kind,
        prompt,
        choices.toArray(String[]::new),
        answer,
        explanation,
        source);
  }
}
