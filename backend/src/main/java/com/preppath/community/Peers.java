package com.preppath.community;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.security.Principal;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/peers")
class Peers {
  private final JdbcTemplate db;

  Peers(JdbcTemplate db) {
    this.db = db;
  }

  long user(Principal p) {
    return Long.parseLong(p.getName());
  }

  @PostMapping
  Object create(Principal p) {
    db.update("delete from peer_rooms where expires<=now()");
    UUID code = UUID.randomUUID();
    if (db.update(
            "insert into peer_rooms(code,host) select ?,? where (select count(*) from peer_rooms"
                + " where host=?)<5",
            code,
            user(p),
            user(p))
        != 1) throw new IllegalArgumentException("Close an existing room first.");
    return read(p, code);
  }

  @PostMapping("/{code}/join")
  Object join(Principal p, @PathVariable UUID code) {
    db.update(
        "update peer_rooms set guest=? where code=? and host<>? and guest is null and"
            + " expires>now()",
        user(p),
        code,
        user(p));
    return read(p, code);
  }

  @GetMapping("/{code}")
  Object read(Principal p, @PathVariable UUID code) {
    var rows =
        db.queryForList(
            "select code,host=? as creator,guest is not null as"
                + " paired,expires,array_to_json(turns)::text as messages from peer_rooms where"
                + " code=? and ? in(host,guest) and expires>now()",
            user(p),
            code,
            user(p));
    if (rows.isEmpty()) throw new IllegalArgumentException("Room closed, full or unavailable.");
    return rows.getFirst();
  }

  record Turn(@Min(0) @Max(5) int step, @NotBlank @Size(max = 1200) String message) {}

  @PostMapping("/{code}")
  Object send(Principal p, @PathVariable UUID code, @Valid @RequestBody Turn t) {
    // The host asks, listens and reviews. Then the pair switches roles.
    String actor = Set.of(0, 2, 4).contains(t.step) ? "host" : "guest";
    if (db.update(
            "update peer_rooms set turns=array_append(turns,?::text) where code=? and guest is not"
                + " null and expires>now() and cardinality(turns)=? and "
                + actor
                + "=?",
            t.message,
            code,
            t.step,
            user(p))
        != 1) throw new IllegalArgumentException("Check the current turn.");
    return read(p, code);
  }

  @DeleteMapping("/{code}")
  void end(Principal p, @PathVariable UUID code) {
    db.update("delete from peer_rooms where code=? and ? in(host,guest)", code, user(p));
  }
}
