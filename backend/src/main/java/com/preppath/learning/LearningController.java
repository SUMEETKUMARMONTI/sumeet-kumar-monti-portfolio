package com.preppath.learning;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.security.Principal;
import java.time.*;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
class LearningController {
  final LearningService learning;
  final JdbcTemplate db;

  LearningController(LearningService learning, JdbcTemplate db) {
    this.learning = learning;
    this.db = db;
  }

  @GetMapping("/entries")
  Object list(Principal p) {
    long uid = Long.parseLong(p.getName());
    return Map.of(
        "items",
        db.queryForList(
            "select id,title,body,kind,stage,due,done from entries where uid=? order by due asc"
                + " nulls last,id desc",
            uid),
        "streak",
        learning.streak(uid),
        "today",
        LocalDate.now());
  }

  @PostMapping("/roadmap")
  Object generate(Principal p) throws Exception {
    return learning.generate(Long.parseLong(p.getName()));
  }

  record Entry(
      @Pattern(regexp = "Task|Application|Note|Bookmark|Revision|Roadmap") @NotBlank String kind,
      @NotBlank @Size(max = 1500) String title,
      @Size(max = 8000) String body,
      @Size(max = 50) String stage,
      LocalDate due,
      boolean done) {}

  @PostMapping("/entries")
  void create(Principal p, @Valid @RequestBody Entry e) {
    db.update(
        "insert into entries(uid,kind,title,body,stage,due) values(?,?,?,?,?,?)",
        Long.valueOf(p.getName()),
        e.kind,
        e.title,
        e.body,
        e.stage,
        e.due);
  }

  @PutMapping("/entries/{id}")
  @Transactional
  void edit(Principal p, @PathVariable long id, @Valid @RequestBody Entry e) {
    long uid = Long.parseLong(p.getName());
    var prev =
        db.queryForList(
            "select done from entries where uid=? and id=? and kind=? for update",
            Boolean.class,
            uid,
            id,
            e.kind);
    if (prev.isEmpty()) throw new IllegalArgumentException();
    db.update(
        "update entries set title=?,body=?,stage=?,due=?,done=? where id=? and uid=?",
        e.title,
        e.body,
        e.stage,
        e.due,
        e.done,
        id,
        uid);
    if (!prev.getFirst() && e.done && e.kind.equals("Roadmap")) db.update("insert into task_events select uid,? from participation where uid=? on conflict do nothing",id,uid);
    if (!prev.getFirst() && e.done && Set.of("Task", "Roadmap", "Revision").contains(e.kind))
      db.update("insert into activity(uid) values(?) on conflict do nothing", uid);
  }

  @DeleteMapping("/entries/{id}")
  void remove(Principal p, @PathVariable long id) {
    db.update("delete from entries where uid=? and id=?", Long.valueOf(p.getName()), id);
  }

  @GetMapping("/resources")
  Object resources() {
    return db.queryForList("select * from resources order by skill,provider");
  }

  record Resource(
      @NotBlank String provider,
      @NotBlank String skill,
      @NotBlank String level,
      @NotBlank String language,
      @NotBlank String kind,
      @Pattern(regexp = "https://[a-zA-Z0-9.-]+/.*") @NotBlank String url) {}

  @PostMapping("/admin/resources")
  void add(@Valid @RequestBody Resource r) {
    db.update(
        "insert into resources(provider,skill,level,language,kind,url) values(?,?,?,?,?,?)",
        r.provider,
        r.skill,
        r.level,
        r.language,
        r.kind,
        r.url);
  }

  @DeleteMapping("/admin/resources/{id}")
  void delete(@PathVariable long id) {
    db.update("delete from resources where id=?", id);
  }
}
