package com.preppath.quick;

import java.security.Principal;
import java.util.*;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
class QuickController {
  private final QuickCheck check;
  private final QuickRepository repo;

  QuickController(QuickCheck check, QuickRepository repo) {
    this.check = check;
    this.repo = repo;
  }

  record Issue(int id, String reason) {}

  @GetMapping("/quick/questions")
  List<QuickCheck.Question> questions(@RequestParam String company, @RequestParam String role) {
    return check.questions(company, role);
  }

  @PostMapping("/quick/score")
  QuickCheck.Result score(@RequestBody QuickCheck.Submission s) {
    return check.score(s);
  }

  @PutMapping("/quick/saved")
  void save(Principal p, @RequestBody QuickCheck.Submission s) throws Exception {
    check.score(s);
    repo.save(Long.parseLong(p.getName()), s);
  }

  @GetMapping("/quick/saved")
  Object saved(Principal p) throws Exception {
    var s = repo.load(Long.parseLong(p.getName()));
    return s.isEmpty() ? Map.of() : Map.of("submission", s.get(), "result", check.score(s.get()));
  }

  @PostMapping("/quick/report")
  void flag(@RequestBody Issue i) {
    if (i.reason == null
        || !List.of("Incorrect answer", "Unclear wording", "Outdated information", "Other")
            .contains(i.reason)
        || (!(i.id >= 1001 && i.id <= 1036)
            && QuickCheck.bank.stream().noneMatch(k -> k.question().id() == i.id)))
      throw new IllegalArgumentException("Unknown question or reason.");
    repo.flag(i.id, i.reason);
  }

  @GetMapping("/admin/quick")
  Object issues() {
    return Map.of("issues", repo.issues(), "bank", QuickCheck.bank);
  }

  @PutMapping("/admin/quick")
  void resolve(@RequestBody Issue i) {
    repo.resolve(i.id, i.reason);
  }
}
