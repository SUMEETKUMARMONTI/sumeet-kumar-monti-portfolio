package com.preppath.quick;

import java.util.*;
import org.springframework.stereotype.Service;

@Service
public class QuickCheck {
  public record Question(
      int id, String topic, String prompt, List<String> options, String reviewed) {}

  record Key(Question question, int correct, String why) {}

  public record Review(Question question, int selected, int correct, String explanation) {}

  public record Gap(String topic, int missed, String exercise, String solution) {}

  public record Result(
      Integer estimate, int hits, int skipped, List<Gap> gaps, List<Review> review) {}

  public record Submission(String company, String role, List<Integer> answers) {}

  private static Key q(
      int id, String topic, String prompt, String a, String b, String c, int correct, String why) {
    return new Key(new Question(id, topic, prompt, List.of(a, b, c), "2026-12-29"), correct, why);
  }

  static final List<Key> bank =
      List.of(
          q(
              1,
              "Aptitude",
              "A ₹24,000 monthly stipend rises by 12.5%. What is the new stipend?",
              "₹25,200",
              "₹27,000",
              "₹28,000",
              1,
              "12.5% is one eighth. Add ₹3,000 to ₹24,000."),
          q(
              2,
              "Aptitude",
              "Three identical machines process 90 forms in 5 minutes. How many can two process in"
                  + " 10 minutes at the same rate?",
              "120",
              "60",
              "180",
              0,
              "Each processes 90 ÷ 15 = 6 forms per minute. Two process 6 × 2 × 10."),
          q(
              3,
              "Reasoning",
              "Asha presents before Bilal. Charu presents after Bilal. Who presents second among"
                  + " these three?",
              "Asha",
              "Charu",
              "Bilal",
              2,
              "The only order is Asha, Bilal, Charu."),
          q(
              4,
              "Reasoning",
              "Every shortlisted candidate took a test. Ria took the test. What follows?",
              "Ria was shortlisted",
              "Her shortlist status is unknown",
              "Ria was rejected",
              1,
              "Taking the test is necessary but may not be sufficient."),
          q(
              5,
              "Verbal ability",
              "Choose the correct sentence.",
              "The list of issues is ready.",
              "The list of issues are ready.",
              "The list of issues be ready.",
              0,
              "The singular subject is list, so use is."),
          q(
              6,
              "Verbal ability",
              "The patch reduced latency but increased memory usage. Which summary preserves the"
                  + " meaning?",
              "Both measures improved",
              "The patch used less memory",
              "Responses became faster at a memory cost",
              2,
              "Lower latency means faster responses. The memory requirement grew."),
          q(
              7,
              "Programming",
              "Set n to 2. Repeat n = 2 × n + 1 three times. What is n?",
              "17",
              "23",
              "15",
              1,
              "The consecutive values are 5, 11 and 23."),
          q(
              8,
              "Programming",
              "In a zero-based array of length 8, which index points to the final item?",
              "7",
              "8",
              "9",
              0,
              "Indices run from 0 through length minus one."),
          q(
              9,
              "SQL",
              "A column has values 4, NULL, 4 and 9. What does COUNT(DISTINCT column_name) return?",
              "4",
              "3",
              "2",
              2,
              "COUNT ignores NULL. DISTINCT keeps one 4 and one 9."),
          q(
              10,
              "SQL",
              "Which clause filters grouped results to teams with at least five members?",
              "WHERE COUNT(*) >= 5",
              "HAVING COUNT(*) >= 5",
              "ORDER BY COUNT(*)",
              1,
              "HAVING applies a condition after grouping."),
          q(
              11,
              "OOP",
              "Which change best protects an account balance from invalid direct updates?",
              "Public writable field",
              "Private field with validated operations",
              "Public global variable",
              1,
              "Encapsulation lets operations enforce the balance rules."),
          q(
              12,
              "OOP",
              "Several unrelated classes must support exporting a file. What expresses the shared"
                  + " operation without requiring a shared implementation?",
              "An interface declaring export",
              "A global file name",
              "A database index",
              0,
              "An interface specifies behaviour that each class can implement differently."),
          q(
              13,
              "APIs",
              "An API has finished creating a new resource. Which HTTP status specifically means"
                  + " Created?",
              "204",
              "202",
              "201",
              2,
              "201 means Created. 202 means Accepted and 204 means No Content."),
          q(
              14,
              "APIs",
              "Which HTTP method is intended for retrieving a resource without changing its state?",
              "GET",
              "POST",
              "PATCH",
              0,
              "GET has safe retrieval semantics. POST and PATCH can change state."),
          q(
              15,
              "Debugging",
              "A previously passing test fails on a specific input. What makes the failure"
                  + " reproducible?",
              "A screenshot of the IDE",
              "A minimal test with the input and expected output",
              "Removing the assertion",
              1,
              "A small repeatable case helps isolate the cause and guards against regression."),
          q(
              16,
              "Debugging",
              "Which measurement directly checks whether a change reduced p95 response time?",
              "Lines of code",
              "Build size",
              "Before and after p95 under the same workload",
              2,
              "Compare the same percentile and workload to isolate the effect."),
          q(
              17,
              "DSA",
              "Which structure processes tasks in arrival order?",
              "A FIFO queue",
              "A stack",
              "A max heap by task cost",
              0,
              "The oldest entry leaves a first-in, first-out queue first."),
          q(
              18,
              "DSA",
              "A sorted array has 1,024 distinct entries. After three exact halvings, how many"
                  + " candidates remain?",
              "256",
              "64",
              "128",
              2,
              "Divide 1,024 by 2 three times to obtain 128."),
          q(
              19,
              "Java",
              "In Java, what is the value of 11 / 4 when both operands are int?",
              "2.75",
              "2",
              "3",
              1,
              "Java integer division truncates toward zero."),
          q(
              20,
              "Java",
              "Which Java collection contract excludes duplicate elements?",
              "List",
              "Queue",
              "Set",
              2,
              "A Set contains no duplicate elements."),
          q(
              21,
              "Python",
              "What does len({2, 2, 3}) return in Python?",
              "2",
              "3",
              "1",
              0,
              "A set retains only the distinct values 2 and 3."),
          q(
              22,
              "Python",
              "What is [4, 6, 8, 10][1:3] in Python?",
              "[4, 6]",
              "[6, 8]",
              "[6, 8, 10]",
              1,
              "Index 1 is included and index 3 excluded."),
          q(
              23,
              "Web development",
              "Which browser API sends an HTTP request and returns a Promise?",
              "JSON.parse",
              "fetch",
              "querySelector",
              1,
              "fetch returns a Promise that resolves to a Response on an HTTP response."),
          q(
              24,
              "Web development",
              "What is the main purpose of a stable key in a React list?",
              "Encrypt data",
              "Set the visual order",
              "Identify the same item across renders",
              2,
              "Keys help React match list items as they move, appear or disappear."));
  static final Map<String, List<String>> companies =
      Map.of(
          "Mass hiring", List.of("Aptitude", "Reasoning", "Verbal ability", "Programming"),
          "Service-based", List.of("SQL", "Programming", "OOP", "Verbal ability"),
          "Startup", List.of("APIs", "Debugging", "SQL", "Programming"));
  static final Map<String, String> roles =
      Map.of(
          "SDE",
          "DSA",
          "Java Developer",
          "Java",
          "Python Developer",
          "Python",
          "Full Stack Developer",
          "Web development");
  private static final List<Gap> drills =
      List.of(
          drill(
              "Aptitude",
              "A ₹20,000 stipend rises 15%. Find the increase and new amount.",
              "₹3,000 more, giving ₹23,000. Multiply the original by 0.15 first."),
          drill(
              "Reasoning",
              "All selected applicants submitted a CV. Anil did not submit one. Could he be"
                  + " selected?",
              "No. A required condition is missing."),
          drill(
              "Verbal ability",
              "Correct this sentence and identify the subject. The bundle of files are missing.",
              "The bundle of files is missing. Bundle is singular."),
          drill(
              "Programming",
              "Starting at 1, apply n = 3 × n − 1 three times. Write each value.",
              "2, 5, 14. Use the previous result each time."),
          drill(
              "SQL",
              "Write a query to list team IDs with more than two employees in staff.",
              "SELECT team_id FROM staff GROUP BY team_id HAVING COUNT(*) > 2"),
          drill(
              "OOP",
              "How would you prevent a wallet from accepting a negative deposit?",
              "Keep the balance private and reject non-positive values in the deposit operation."),
          drill(
              "APIs",
              "Choose methods to read and partially update a profile.",
              "GET retrieves the profile. PATCH applies a partial update."),
          drill(
              "Debugging",
              "A checkout fails only with an empty cart. What should a regression test assert?",
              "Use an empty cart and verify the specified validation response and that no order was"
                  + " created."),
          drill(
              "DSA",
              "Enqueue A and B, dequeue once, then enqueue C. What leaves next?",
              "B. A left first and C joined behind B."),
          drill(
              "Java",
              "Evaluate 17 / 5 and 17 % 5 for Java ints.",
              "3 and 2. The quotient is truncated and 2 is the remainder."),
          drill("Python", "Predict list(range(5))[1:4].", "[1, 2, 3]. The stop index is excluded."),
          drill(
              "Web development",
              "Why can an array index be a bad key for a sortable list?",
              "Sorting changes positions. Use a stable item ID so state follows the item."));

  static Gap drill(String t, String p, String s) {
    return new Gap(t, 0, p, s);
  }

  static List<Key> select(String company, String role) {
    if (company == null
        || role == null
        || !companies.containsKey(company)
        || !roles.containsKey(role))
      throw new IllegalArgumentException("Choose a supported company type and role.");
    var topics = new ArrayList<>(companies.get(company));
    topics.add(roles.get(role));
    return topics.stream()
        .flatMap(t -> bank.stream().filter(k -> k.question.topic.equals(t)))
        .toList();
  }

  public List<Question> questions(String company, String role) {
    return select(company, role).stream().map(Key::question).toList();
  }

  public Result score(Submission s) {
    var keys = select(s.company, s.role);
    if (s.answers == null || s.answers.size() != keys.size())
      throw new IllegalArgumentException("Expected ten answers.");
    int hits = 0, skipped = 0;
    var missed = new LinkedHashMap<String, Integer>();
    var review = new ArrayList<Review>();
    for (int i = 0; i < keys.size(); i++) {
      var k = keys.get(i);
      Integer a = s.answers.get(i);
      if (a == null || a < -1 || a > 2) throw new IllegalArgumentException("Invalid selection.");
      if (a == -1) skipped++;
      else if (a == k.correct) hits++;
      else missed.merge(k.question.topic, 1, Integer::sum);
      review.add(new Review(k.question, a, k.correct, k.why));
    }
    var gaps =
        missed.entrySet().stream()
            .sorted(Map.Entry.<String, Integer>comparingByValue().reversed())
            .limit(3)
            .map(
                e -> {
                  var d =
                      drills.stream()
                          .filter(g -> g.topic.equals(e.getKey()))
                          .findFirst()
                          .orElseThrow();
                  return new Gap(d.topic, e.getValue(), d.exercise, d.solution);
                })
            .toList();
    return new Result(skipped > 5 ? null : hits * 10, hits, skipped, gaps, review);
  }
}
