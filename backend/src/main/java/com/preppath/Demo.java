package com.preppath;

import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
class Demo {
  final JdbcTemplate db;

  Demo(JdbcTemplate db) {
    this.db = db;
  }

  @EventListener(ApplicationReadyEvent.class)
  void sample() {
    db.update(
        """
        insert into entries(uid,kind,title,body,due)
        select id,'Task','Trace a binary search','Use 16 sorted values and record each midpoint.',current_date
        from users where email='demo@preppath.test' and not exists(select 1 from entries where uid=users.id)
        """);
  }
}
