package com.preppath;

import static org.junit.jupiter.api.Assertions.*;

import com.preppath.assessment.Scoring;
import com.preppath.catalog.Catalog.Skill;
import java.util.*;
import org.junit.jupiter.api.Test;

class ScoringTest {
  @Test
  void boundaries() {
    assertEquals("Beginner", Scoring.level(39.99, true));
    assertEquals("Developing", Scoring.level(40, true));
    assertEquals("Developing", Scoring.level(59.99, true));
    assertEquals("Nearly Ready", Scoring.level(60, true));
    assertEquals("Nearly Ready", Scoring.level(79.99, true));
    assertEquals("Job Ready", Scoring.level(80, true));
  }

  @Test
  void mandatoryGate() {
    var m =
        List.of(
            new Skill("Java", 80, "Easy", 60, true, 10, "", true),
            new Skill("SQL", 20, "Hard", 80, true, 20, "", true));
    var r = Scoring.compute(m, Map.of("Java", 100d, "SQL", 40d), 5);
    assertEquals(88, r.score());
    assertEquals("Nearly Ready", r.level());
    assertFalse(r.mandatoryPassed());
    assertEquals(2, r.weeks());
    assertEquals(List.of("SQL"), r.priorities());
  }
}
