package com.preppath.catalog;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.security.Principal;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
class CatalogController {
  final Catalog bank;
  final JdbcTemplate db;

  CatalogController(Catalog bank, JdbcTemplate db) {
    this.bank = bank;
    this.db = db;
  }

  @GetMapping("/targets")
  Object targets() {
    return db.queryForList("select * from targets order by id");
  }

  @GetMapping("/targets/{id}")
  Object requirements(@PathVariable int id) {
    return bank.skills(id);
  }

  @GetMapping("/ratings")
  Object ratings(Principal p) {
    return db.queryForList(
        "select skill,rating from ratings where uid=?", Long.valueOf(p.getName()));
  }

  @PutMapping("/ratings")
  @Transactional
  void rate(Principal p, @RequestBody Map<String, Integer> ratings) {
    ratings.forEach(
        (s, r) ->
            db.update(
                "insert into ratings values(?,?,?) on conflict(uid,skill) do update set"
                    + " rating=excluded.rating",
                Long.valueOf(p.getName()),
                s,
                r));
  }

  @PutMapping("/admin/targets/{id}")
  @Transactional
  void update(Principal p, @PathVariable int id, @RequestBody List<Catalog.Skill> skills) {
    var names = new HashSet<>(bank.skills(id).stream().map(Catalog.Skill::skill).toList());
    if (skills.size() != names.size()
        || !names.equals(new HashSet<>(skills.stream().map(Catalog.Skill::skill).toList()))
        || skills.stream().mapToLong(Catalog.Skill::weight).sum() != 100)
      throw new IllegalArgumentException();
    var pending = new ArrayList<>(skills);
    var done = new HashSet<String>();
    while (!pending.isEmpty()) {
      var s =
          pending.stream()
              .filter(
                  x ->
                      x.prerequisites().isBlank()
                          || done.containsAll(Arrays.asList(x.prerequisites().split(", *"))))
              .findFirst()
              .orElseThrow(IllegalArgumentException::new);
      if (s.hours() < 1
          || s.hours() > 500
          || !List.of("Easy", "Medium", "Hard").contains(s.difficulty()))
        throw new IllegalArgumentException();
      db.update(
          "update requirements set"
              + " weight=?,difficulty=?,required=?,mandatory=?,hours=?,prerequisites=?,estimated=?"
              + " where target=? and skill=?",
          s.weight(),
          s.difficulty(),
          s.required(),
          s.mandatory(),
          s.hours(),
          s.prerequisites(),
          s.estimated(),
          id,
          s.skill());
      done.add(s.skill());
      pending.remove(s);
    }
    audit(p, "Edited target " + id);
  }

  void audit(Principal p, String msg) {
    db.update("insert into audit(uid,action) values(?,?)", Long.valueOf(p.getName()), msg);
  }

  @GetMapping("/admin/overview")
  Object overview() {
    return Map.of(
        "users",
        db.queryForList("select id,email,name,enabled,role from users order by id"),
        "audit",
        db.queryForList("select * from audit order by id desc limit 50"),
        "usage",
        db.queryForList("select feature,count(*) from ai_usage group by feature"),
        "attempts",
        db.queryForObject("select count(*) from attempts where report is not null", Long.class));
  }

  @PutMapping("/admin/users/{id}")
  @Transactional
  void enable(Principal p, @PathVariable long id, @RequestParam boolean enabled) {
    db.update("update users set enabled=? where id=? and role='STUDENT'", enabled, id);
    if (!enabled) db.update("delete from sessions where uid=?", id);
    audit(p, "Account " + id + " enabled " + enabled);
  }

  @GetMapping("/admin/questions")
  Object list(
      @RequestParam(defaultValue = "") String search, @RequestParam(defaultValue = "0") int page) {
    return db.query(
        "select id,skill,topic,prompt,kind,choices,answer,explanation,status,source,difficulty from"
            + " questions where prompt ilike ? order by (status='DRAFT') desc,id desc limit 25"
            + " offset ?",
        (rs, index) -> {
          Map<String, Object> row = new LinkedHashMap<>();
          for (String key :
              List.of(
                  "id",
                  "skill",
                  "topic",
                  "prompt",
                  "kind",
                  "answer",
                  "explanation",
                  "status",
                  "source",
                  "difficulty")) row.put(key, rs.getObject(key));
          row.put("choices", rs.getArray("choices").getArray());
          return row;
        },
        "%" + search + "%",
        page * 25);
  }

  record Draft(
      @NotBlank String skill,
      @NotBlank String topic,
      @NotBlank String difficulty,
      @NotBlank String kind,
      @NotBlank String prompt,
      @NotNull List<@NotBlank String> choices,
      @NotBlank String answer,
      @NotBlank String explanation) {}

  @PostMapping("/admin/questions")
  long draft(@Valid @RequestBody Draft q) {
    return bank.draft(
        q.skill,
        q.topic,
        q.difficulty,
        q.kind,
        q.prompt,
        q.choices,
        q.answer,
        q.explanation,
        "Admin");
  }

  @PutMapping("/admin/questions/{id}")
  @Transactional
  void review(Principal p, @PathVariable long id, @RequestParam boolean approved) {
    db.update("update questions set status=? where id=?", approved ? "ACTIVE" : "RETIRED", id);
    audit(p, "Question " + id + " approved " + approved);
  }
}
