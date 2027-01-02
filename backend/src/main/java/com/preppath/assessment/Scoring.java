package com.preppath.assessment;

import com.preppath.catalog.Catalog.*;
import java.util.*;

public class Scoring {
  public record Row(
      String skill,
      double score,
      int required,
      int weight,
      boolean mandatory,
      int hours,
      int priority) {}

  public record Report(
      double score,
      String level,
      boolean mandatoryPassed,
      int weeks,
      List<Row> skills,
      List<String> priorities,
      List<String> strengths) {}

  public static String level(double value, boolean passed) {
    if (value < 40) return "Beginner";
    if (value < 60) return "Developing";
    if (value < 80 || !passed) return "Nearly Ready";
    return "Job Ready";
  }

  public static Report compute(List<Skill> matrix, Map<String, Double> scores, int weekly) {
    double sum = 0;
    int total = 0, hours = 0;
    boolean passed = true;
    var rows = new ArrayList<Row>();
    for (var s : matrix) {
      double score = scores.get(s.skill());
      if (!Double.isFinite(score) || score < 0 || score > 100 || weekly < 1)
        throw new IllegalArgumentException();
      double gap = Math.max(0, s.required() - score);
      int time = (int) Math.ceil(s.hours() * gap / s.required());
      hours += time;
      if (gap > 0 && s.mandatory()) passed = false;
      sum += score * s.weight();
      total += s.weight();
      rows.add(
          new Row(
              s.skill(),
              score,
              s.required(),
              s.weight(),
              s.mandatory(),
              time,
              (int) Math.ceil(gap * s.weight())));
    }
    if (total <= 0) throw new IllegalArgumentException();
    double result = sum / total;
    var priorities =
        rows.stream()
            .filter(r -> r.priority > 0)
            .sorted(Comparator.comparing(Row::mandatory).thenComparingInt(Row::priority).reversed())
            .map(Row::skill)
            .limit(5)
            .toList();
    return new Report(
        result,
        level(result, passed),
        passed,
        (int) Math.ceil((double) hours / weekly),
        rows,
        priorities,
        rows.stream().filter(r -> r.priority == 0).map(Row::skill).toList());
  }
}
