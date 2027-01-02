package com.preppath.community;

import java.security.Principal;
import java.util.*;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
class Sharing {
  final JdbcTemplate db;

  Sharing(JdbcTemplate db) {
    this.db = db;
  }

  @GetMapping("/shares/{id}")
  Object status(Principal user, @PathVariable long id) {
    return db.queryForList(
        "select token,s.expires from shared_results s join attempts a on a.id=s.attempt where uid=?"
            + " and attempt=? and s.expires>now()",
        Long.valueOf(user.getName()),
        id);
  }

  @PostMapping("/shares/{id}")
  Object create(Principal user, @PathVariable long id) {
    UUID token = UUID.randomUUID();
    int n =
        db.update(
            "insert into shared_results select id,?,now()+interval '7 days' from attempts where"
                + " uid=? and id=? and report is not null and kind='Assessment' on"
                + " conflict(attempt) do update set token=excluded.token,expires=excluded.expires",
            token,
            Long.valueOf(user.getName()),
            id);
    if (n != 1) throw new IllegalArgumentException("Completed assessment required");
    return status(user, id);
  }

  @DeleteMapping("/shares/{id}")
  void revoke(Principal user, @PathVariable long id) {
    db.update(
        "delete from shared_results s using attempts a where a.id=s.attempt and uid=? and"
            + " attempt=?",
        Long.valueOf(user.getName()),
        id);
  }

  @GetMapping("/shared")
  ResponseEntity<?> read(@RequestParam UUID token) {
    var rows =
        db.queryForList(
            "select t.role,t.company,a.created,a.report::jsonb->>'score' as"
                + " score,a.report::jsonb->>'level' as level from shared_results s join attempts a"
                + " on a.id=s.attempt join targets t on a.target=t.id where s.token=? and"
                + " s.expires>now()",
            token);
    return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(rows);
  }
}
