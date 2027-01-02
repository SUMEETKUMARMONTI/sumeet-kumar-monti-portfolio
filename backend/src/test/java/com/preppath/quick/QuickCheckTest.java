package com.preppath.quick;

import static org.junit.jupiter.api.Assertions.*;

import java.util.*;
import org.junit.jupiter.api.Test;

class QuickCheckTest {
  final QuickCheck check = new QuickCheck();

  @Test
  void allTwelveProfiles() {
    for (String c : QuickCheck.companies.keySet())
      for (String r : QuickCheck.roles.keySet()) {
        var keys = QuickCheck.select(c, r);
        assertEquals(10, keys.size());
        assertEquals(10, keys.stream().map(k -> k.question().id()).distinct().count());
        for (var k : keys) assertEquals(3, new HashSet<>(k.question().options()).size());
        var perfect =
            check.score(
                new QuickCheck.Submission(
                    c, r, keys.stream().map(QuickCheck.Key::correct).toList()));
        assertEquals(100, perfect.estimate());
        assertTrue(perfect.gaps().isEmpty());
        var wrong =
            check.score(
                new QuickCheck.Submission(
                    c, r, keys.stream().map(k -> (k.correct() + 1) % 3).toList()));
        assertEquals(0, wrong.estimate());
        assertEquals(3, wrong.gaps().size());
      }
  }

  @Test
  void skipsAndRanking() {
    var r =
        check.score(
            new QuickCheck.Submission(
                "Mass hiring", "SDE", List.of(1, 0, 1, 2, 0, 2, -1, -1, 2, -1)));
    assertEquals(40, r.estimate());
    assertEquals(3, r.skipped());
    assertEquals(2, r.gaps().size());
    assertEquals("Reasoning", r.gaps().getFirst().topic());
    var empty =
        check.score(new QuickCheck.Submission("Startup", "SDE", Collections.nCopies(10, -1)));
    assertNull(empty.estimate());
    assertTrue(empty.gaps().isEmpty());
    assertThrows(
        IllegalArgumentException.class,
        () -> check.score(new QuickCheck.Submission("Startup", "SDE", Collections.nCopies(10, 3))));
  }
}
