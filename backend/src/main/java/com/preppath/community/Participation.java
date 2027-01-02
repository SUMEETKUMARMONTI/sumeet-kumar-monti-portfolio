package com.preppath.community;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.security.Principal;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
class Participation {
  final JdbcTemplate db;

  Participation(JdbcTemplate db) {
    this.db = db;
  }

  @GetMapping("/consent")
  boolean status(Principal p) {
    return db.queryForObject(
        "select exists(select from participation where uid=?)",
        Boolean.class,
        Long.valueOf(p.getName()));
  }

  @PutMapping("/consent")
  boolean change(Principal p, @RequestParam boolean enabled) {
    db.update(
        enabled
            ? "insert into participation(uid) values(?) on conflict do nothing"
            : "delete from participation where uid=?",
        Long.valueOf(p.getName()));
    return status(p);
  }

  @PostMapping("/visit")
  void visit(Principal p) {
    db.update(
        "insert into visits(uid) select uid from participation where uid=? on conflict do nothing",
        Long.valueOf(p.getName()));
  }

  @GetMapping("/admin/metrics")
  Object metrics() {
    return db.queryForMap(
        """
        with cohort as (select uid,(since at time zone 'Asia/Kolkata')::date joined,
        (now() at time zone 'Asia/Kolkata')::date-(since at time zone 'Asia/Kolkata')::date age from participation),
        tests as (select a.uid,target,a.id,report from attempts a join participation p using(uid)
        where a.kind='Assessment' and a.created>=p.since),
        gains as (select array_agg((report::jsonb->>'score')::numeric order by id) scores from tests
        where report is not null group by uid,target having count(*)>=2)
        select count(*) participants,
        count(*) filter(where age>=1) eligible_day_1,
        count(*) filter(where exists(select from visits v where v.uid=c.uid and day=joined+1)) returned_day_1,
        count(*) filter(where age>=7) eligible_day_7,
        count(*) filter(where exists(select from visits v where v.uid=c.uid and day=joined+7)) returned_day_7,
        (select count(*) from tests) started,(select count(report) from tests) completed,
        (select count(*) from task_events) roadmap_completed,
        (select count(*) from gains) comparable_pairs,
        (select round(avg(scores[cardinality(scores)]-scores[1]),1) from gains) mean_point_change
        from cohort c
        """);
  }

  record Flag(@NotBlank @Size(max = 600) String prompt, @NotBlank @Size(max = 300) String reason) {}

  @PostMapping("/flags")
  void flag(Principal p, @Valid @RequestBody Flag f) {
    db.update(
        "insert into question_flags(uid,prompt,reason) values(?,?,?) on conflict(uid,prompt) do"
            + " update set reason=excluded.reason,created=now()",
        Long.valueOf(p.getName()),
        f.prompt,
        f.reason);
  }

  @GetMapping("/admin/flags")
  Object flags() {
    return db.queryForList(
        "select prompt,reason,created from question_flags order by created desc limit 100");
  }
}
