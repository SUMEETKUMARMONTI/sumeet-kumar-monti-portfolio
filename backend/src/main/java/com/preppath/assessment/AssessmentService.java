package com.preppath.assessment;

import com.preppath.assessment.Attempts.Attempt;
import com.preppath.catalog.Catalog;
import com.preppath.catalog.Catalog.*;
import java.time.*;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
class AssessmentService {
  final Attempts store;
  final Catalog catalog;
  final JdbcTemplate db;

  AssessmentService(Attempts store, Catalog catalog, JdbcTemplate db) {
    this.store = store;
    this.catalog = catalog;
    this.db = db;
  }

  record Item(
      long id,
      String skill,
      String difficulty,
      String kind,
      String prompt,
      List<String> choices,
      String answer,
      String explanation,
      boolean correct) {}

  record View(
      long id,
      int target,
      String kind,
      Instant expires,
      List<Item> items,
      Map<Long, String> answers,
      Scoring.Report report) {}

  View start(long uid, String skill, String kind) {
    var target =
        db.queryForObject("select target from users where id=? for update", Integer.class, uid);
    if (target == null) throw new IllegalArgumentException();
    var active = store.active(uid);
    if (active != null) return get(uid, active, false);
    var matrix = catalog.skills(target);
    var items = new ArrayList<Question>();
    boolean mixed = skill.isBlank() && kind.equals("MIXED");
    if (skill.isBlank()) {
      for (var s : matrix) {
        var pool = catalog.select(uid, s.skill(), "MCQ", s.difficulty(), 100);
        for (String difficulty : List.of("Easy", "Medium", "Hard")) {
          var matches = pool.stream().filter(q -> q.difficulty().equals(difficulty)).toList();
          items.add(
              matches.isEmpty()
                  ? pool.stream()
                      .filter(q -> !items.contains(q))
                      .findFirst()
                      .orElseThrow(IllegalArgumentException::new)
                  : matches.getFirst());
        }
      }
      if (mixed) {
        for (String format : List.of("CODE", "SQL", "SHORT")) {
          var pool =
              catalog.select(
                  uid,
                  format.equals("SQL") ? "SQL" : format.equals("SHORT") ? "OOP" : "DSA",
                  format,
                  "Medium",
                  1);
          if (pool.isEmpty()) throw new IllegalArgumentException();
          items.add(pool.getFirst());
        }
      }
      kind = "Assessment";
    } else {
      if (!Set.of("MCQ", "SHORT", "CODE", "SQL").contains(kind))
        throw new IllegalArgumentException();
      items.addAll(catalog.select(uid, skill, kind, "Medium", kind.equals("MCQ") ? 5 : 1));
      if (items.isEmpty()) throw new IllegalArgumentException();
      matrix = List.of(new Skill(skill, 100, "Medium", 70, false, 5, "", true));
    }
    Collections.shuffle(items);
    return get(
        uid,
        store.start(
            uid,
            target,
            kind,
            items,
            matrix,
            kind.equals("CODE") || kind.equals("SQL")
                ? 1800
                : items.size() * 60 + (mixed ? 3480 : 0)),
        false);
  }

  boolean correct(Question q, String text) {
    return q.answer().equalsIgnoreCase(text.trim());
  }

  static boolean executable(Question q) {
    return Set.of("CODE", "SQL").contains(q.kind());
  }

  void submitCode(
      long uid, long id, long question, boolean passed, String language, String source) {
    save(uid, id, question, passed ? "Passed" : "Failed", true);
    db.update(
        "insert into submitted_code values(?,?,?,?) on conflict(attempt,question) do update set"
            + " language=excluded.language,source=excluded.source",
        id,
        question,
        language,
        source);
  }

  void save(long uid, long id, long qid, String text, boolean verified) {
    var a = store.load(uid, id);
    if (a.report() != null || !Instant.now().isBefore(a.expires()))
      throw new IllegalArgumentException();
    var q =
        a.items().stream()
            .filter(x -> x.id() == qid)
            .findFirst()
            .orElseThrow(IllegalArgumentException::new);
    if (executable(q) != verified
        || text.length() > 4000
        || !q.choices().isEmpty() && !q.choices().contains(text))
      throw new IllegalArgumentException();
    a.answers().put(qid, text);
    db.update("update attempts set answers=? where id=?", store.write(a.answers()), id);
  }

  View get(long uid, long id, boolean submit) {
    var a = store.load(uid, id);
    var report = a.report();
    if (report == null && (submit || !Instant.now().isBefore(a.expires()))) report = finish(a);
    boolean reveal = report != null;
    var items =
        a.items().stream()
            .map(
                q ->
                    new Item(
                        q.id(),
                        q.skill(),
                        q.difficulty(),
                        q.kind(),
                        q.prompt(),
                        q.choices(),
                        reveal ? q.answer() : null,
                        reveal ? q.explanation() : null,
                        reveal && correct(q, a.answers().getOrDefault(q.id(), ""))))
            .toList();
    return new View(id, a.target(), a.kind(), a.expires(), items, a.answers(), report);
  }

  Scoring.Report finish(Attempt a) {
    var scores = new HashMap<String, Double>();
    for (var s : a.matrix()) {
      var qs = a.items().stream().filter(q -> q.skill().equals(s.skill())).toList();
      long hits = qs.stream().filter(q -> correct(q, a.answers().getOrDefault(q.id(), ""))).count();
      scores.put(s.skill(), 100.0 * hits / qs.size());
    }
    var result =
        Scoring.compute(
            a.matrix(),
            scores,
            db.queryForObject("select hours from users where id=?", Integer.class, a.uid()));
    db.update("update attempts set report=? where id=?", store.write(result), a.id());
    db.update("insert into activity(uid) values(?) on conflict do nothing", a.uid());
    for (var q : a.items())
      if (!correct(q, a.answers().getOrDefault(q.id(), "")))
        db.update(
            "insert into entries(uid,kind,title,body,due,stage)"
                + " values(?,'Revision',?,?,current_date+1,?)",
            a.uid(),
            q.prompt(),
            q.answer() + " — " + q.explanation(),
            q.skill());
    return result;
  }
}
