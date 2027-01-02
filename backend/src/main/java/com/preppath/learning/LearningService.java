package com.preppath.learning;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.preppath.assessment.Scoring.*;
import com.preppath.catalog.Catalog;
import java.time.*;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class LearningService {
  final JdbcTemplate db;
  final ObjectMapper json;
  final Catalog bank;

  LearningService(JdbcTemplate db, ObjectMapper json, Catalog bank) {
    this.db = db;
    this.json = json;
    this.bank = bank;
  }

  public String latest(long uid) {
    return db.queryForObject(
        "select coalesce((select report from attempts a join users u on a.uid=u.id and"
            + " a.target=u.target where a.uid=? and kind='Assessment' and report is not null order"
            + " by a.id desc limit 1),'')",
        String.class,
        uid);
  }

  public List<Map<String, Object>> roadmap(long uid) {
    return db.queryForList(
        "select title,body,due,done from entries where uid=? and kind='Roadmap' order by id", uid);
  }

  @Transactional
  public Object generate(long uid) throws Exception {
    String raw = latest(uid);
    if (raw.isEmpty()) throw new IllegalArgumentException();
    var report = json.readValue(raw, Report.class);
    var profile = db.queryForMap("select target,hours from users where id=?", uid);
    int weekly = (Integer) profile.get("hours");
    var matrix = bank.skills((int) profile.get("target"));
    var remaining =
        new ArrayList<>(
            report.skills().stream()
                .filter(s -> s.hours() > 0)
                .sorted(
                    Comparator.comparing(Row::mandatory).thenComparingInt(Row::priority).reversed())
                .toList());
    db.update("delete from entries where kind='Roadmap' and uid=? and not done", uid);
    int used = 0;
    while (!remaining.isEmpty()) {
      var item =
          remaining.stream()
              .filter(
                  row -> {
                    var pre =
                        matrix.stream()
                            .filter(s -> s.skill().equals(row.skill()))
                            .findFirst()
                            .orElseThrow()
                            .prerequisites();
                    return remaining.stream()
                        .noneMatch(r -> Arrays.asList(pre.split(", *")).contains(r.skill()));
                  })
              .findFirst()
              .orElseThrow(IllegalArgumentException::new);
      for (int i = 0; i < item.hours(); i++) {
        var day = LocalDate.now().plusDays(used * 7L / weekly);
        used++;
        db.update(
            "insert into entries(uid,kind,title,body,due) values(?,'Roadmap',?,?,?)",
            uid,
            item.skill(),
            "60 min · "
                + List.of(
                        "Study one concept and write a small example",
                        "Practise timed questions and explain your approach",
                        "Review mistakes and solve a variation")
                    .get(i % 3),
            day);
      }
      remaining.remove(item);
    }
    return roadmap(uid);
  }

  int streak(long uid) {
    var days =
        new HashSet<>(
            db.queryForList("select day from activity where uid=?", java.sql.Date.class, uid));
    LocalDate date = LocalDate.now();
    if (!days.contains(java.sql.Date.valueOf(date))) date = date.minusDays(1);
    int n = 0;
    while (days.contains(java.sql.Date.valueOf(date.minusDays(n)))) n++;
    return n;
  }
}
