package com.preppath.community;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.security.Principal;
import java.time.LocalDate;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
class Experiences {
  final JdbcTemplate db;

  Experiences(JdbcTemplate db) {
    this.db = db;
  }

  record Story(
      @NotNull
          @Pattern(regexp = "SDE|Java Developer|Python Developer|Full Stack Developer|IT support")
          String role,
      @NotNull @Pattern(regexp = "Mass hiring|Service-based|Startup") String company,
      @NotNull @PastOrPresent LocalDate date,
      @NotBlank @Size(min = 30, max = 800) String advice,
      @AssertTrue boolean safe) {}

  @PostMapping("/experiences")
  void submit(Principal user, @Valid @RequestBody Story s) {
    if (s.advice.matches(
        "(?is).*(https?://|@|\\d{8}|confidential|leaked|answer key|actual question).*"))
      throw new IllegalArgumentException("Remove links, contact details and test content.");
    db.update(
        "insert into experiences(uid,role,company,interview_date,advice) values (?,?,?,?,?)",
        Long.valueOf(user.getName()),
        s.role,
        s.company,
        s.date,
        s.advice);
  }

  @GetMapping("/experiences")
  Object published() {
    return list("Approved");
  }

  @GetMapping("/admin/experiences")
  Object pending() {
    return list("Pending");
  }

  private Object list(String state) {
    return db.queryForList(
        "select id,role,company,interview_date,advice from experiences where status=? order by id"
            + " desc limit 100",
        state);
  }

  @PutMapping("/admin/experiences/{id}")
  void moderate(@PathVariable long id, @RequestParam boolean approve) {
    db.update(
        "update experiences set status=? where id=? and status='Pending'",
        approve ? "Approved" : "Rejected",
        id);
  }
}
