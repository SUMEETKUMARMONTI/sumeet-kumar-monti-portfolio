package com.preppath.assessment;

import java.security.Principal;
import java.util.*;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/attempts")
class AssessmentController {
  final AssessmentService service;
  final Attempts store;
  final org.springframework.jdbc.core.JdbcTemplate db;

  AssessmentController(
      AssessmentService service, Attempts store, org.springframework.jdbc.core.JdbcTemplate db) {
    this.store = store;
    this.db = db;
    this.service = service;
  }

  @PostMapping
  Object start(
      Principal p,
      @RequestParam(defaultValue = "") String skill,
      @RequestParam(defaultValue = "MCQ") String kind) {
    return service.start(Long.parseLong(p.getName()), skill, kind);
  }

  @GetMapping
  Object history(Principal p) {
    long uid = Long.parseLong(p.getName());
    Long active = store.active(uid);
    if (active != null) service.get(uid, active, false);
    return db.queryForList(
        "select id,kind,target,created,expires,(report::jsonb->>'score')::float as"
            + " score,report::jsonb->>'level' as level from attempts where uid=? order by id desc",
        uid);
  }

  @GetMapping("/{id}")
  Object view(Principal p, @PathVariable long id) {
    return service.get(Long.parseLong(p.getName()), id, false);
  }

  record Answer(String value) {}

  @PutMapping("/{id}/{qid}")
  void answer(
      Principal p, @PathVariable long id, @PathVariable long qid, @RequestBody Answer answer) {
    service.save(
        Long.parseLong(p.getName()), id, qid, Objects.requireNonNullElse(answer.value, ""), false);
  }

  @PostMapping("/{id}/submit")
  Object submit(Principal p, @PathVariable long id) {
    return service.get(Long.parseLong(p.getName()), id, true);
  }
}
