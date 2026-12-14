"""
Measures how a year of Pomodoro data behaves: file size, query times and
index usage. Uses the exact schema and SQL from src/db so the numbers are
representative of the app.
"""
import os
import sqlite3
import time
import uuid
import random
from datetime import date, timedelta

DB = os.path.join(os.environ.get("TEMP", "."), "pomodoro-bench.db")
if os.path.exists(DB):
    os.remove(DB)

SCHEMA = """
CREATE TABLE categories (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  color_hex TEXT NOT NULL,
  work_duration_sec INTEGER NOT NULL,
  short_break_sec INTEGER NOT NULL,
  long_break_sec INTEGER,
  cycles_count INTEGER NOT NULL,
  background_image_path TEXT,
  overlay_opacity REAL NOT NULL DEFAULT 0.65,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE sessions (
  id TEXT PRIMARY KEY NOT NULL,
  category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  started_at INTEGER NOT NULL,
  ended_at INTEGER NOT NULL,
  actual_duration_sec INTEGER NOT NULL,
  planned_duration_sec INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('completed', 'partial')),
  phase TEXT NOT NULL DEFAULT 'focus' CHECK (phase IN ('focus', 'short_break', 'long_break')),
  date_key TEXT NOT NULL
);
CREATE INDEX idx_sessions_date_key ON sessions (date_key);
CREATE INDEX idx_sessions_category_id ON sessions (category_id);
CREATE INDEX idx_sessions_started_at ON sessions (started_at DESC);
"""

conn = sqlite3.connect(DB)
conn.executescript(SCHEMA)

CATEGORIES = [
    ("Программирование", "#FF6B4A", 3000),
    ("Чтение", "#34D399", 1500),
    ("Английский", "#38BDF8", 1800),
    ("Спорт", "#C084FC", 2700),
]

cat_rows = []
for i, (name, color, work) in enumerate(CATEGORIES):
    cat_rows.append(
        (
            str(uuid.uuid4()),
            name,
            color,
            work,
            work // 5,
            work // 2,
            4,
            None,
            0.65,
            1_760_000_000_000,
            1_760_000_000_000,
            i,
        )
    )
conn.executemany(
    "INSERT INTO categories VALUES (?,?,?,?,?,?,?,?,?,?,?,?)", cat_rows
)
cat_ids = [row[0] for row in cat_rows]

# Realistic heavy usage: 8 focus sessions per day, one year.
DAYS = 365
PER_DAY = 8
start = date(2026, 1, 1)
rows = []
for day_index in range(DAYS):
    day = start + timedelta(days=day_index)
    key = day.isoformat()
    for n in range(PER_DAY):
        cat = random.choice(cat_rows)
        started = int(
            time.mktime(day.timetuple()) * 1000
        ) + n * 3_600_000
        planned = cat[3]
        actual = planned if random.random() > 0.15 else int(planned * 0.6)
        rows.append(
            (
                str(uuid.uuid4()),
                cat[0],
                started,
                started + actual * 1000,
                actual,
                planned,
                "completed" if actual == planned else "partial",
                "focus",
                key,
            )
        )

conn.executemany("INSERT INTO sessions VALUES (?,?,?,?,?,?,?,?,?)", rows)
conn.commit()
total = conn.execute("SELECT COUNT(*) FROM sessions").fetchone()[0]

def bench(label, sql, params=(), runs=20):
    # Warm up
    conn.execute(sql, params).fetchall()
    t0 = time.perf_counter()
    for _ in range(runs):
        res = conn.execute(sql, params).fetchall()
    dt = (time.perf_counter() - t0) / runs * 1000
    print(f"  {label:<38} {dt:7.2f} ms   ({len(res)} rows)")
    return dt

print(f"Sessions: {total:,}  ({PER_DAY}/day x {DAYS} days, {len(CATEGORIES)} categories)")

size = os.path.getsize(DB)
print(f"DB file: {size/1024/1024:.2f} MB\n")

print("Queries used by the app:")
day = "2026-06-15"
bench(
    "Day detail (bottom sheet)",
    "SELECT s.id, s.category_id, s.started_at, s.ended_at, s.actual_duration_sec, "
    "s.planned_duration_sec, s.status, s.phase, s.date_key, c.name, c.color_hex "
    "FROM sessions s LEFT JOIN categories c ON c.id = s.category_id "
    "WHERE s.date_key = ? ORDER BY s.started_at ASC",
    (day,),
)
bench(
    "Day category totals",
    "SELECT s.category_id, c.name, c.color_hex, SUM(s.actual_duration_sec), COUNT(*) "
    "FROM sessions s LEFT JOIN categories c ON c.id = s.category_id "
    "WHERE s.date_key = ? AND s.phase = 'focus' GROUP BY s.category_id",
    (day,),
)
bench(
    "Week totals",
    "SELECT s.date_key, s.category_id, c.name, c.color_hex, "
    "SUM(s.actual_duration_sec), COUNT(*) "
    "FROM sessions s LEFT JOIN categories c ON c.id = s.category_id "
    "WHERE s.phase = 'focus' AND s.date_key BETWEEN ? AND ? "
    "GROUP BY s.date_key, s.category_id",
    ("2026-06-15", "2026-06-21"),
)
bench(
    "Month totals (calendar)",
    "SELECT s.date_key, s.category_id, c.name, c.color_hex, "
    "SUM(s.actual_duration_sec), COUNT(*) "
    "FROM sessions s LEFT JOIN categories c ON c.id = s.category_id "
    "WHERE s.phase = 'focus' AND s.date_key BETWEEN ? AND ? "
    "GROUP BY s.date_key, s.category_id",
    ("2026-06-01", "2026-06-30"),
)
bench(
    "YEAR totals (heatmap)",
    "SELECT s.date_key, s.category_id, c.name, c.color_hex, "
    "SUM(s.actual_duration_sec), COUNT(*) "
    "FROM sessions s LEFT JOIN categories c ON c.id = s.category_id "
    "WHERE s.phase = 'focus' AND s.date_key BETWEEN ? AND ? "
    "GROUP BY s.date_key, s.category_id",
    ("2026-01-01", "2026-12-31"),
)
bench(
    "Goal progress (all goals)",
    "SELECT g.id, COALESCE(SUM(s.actual_duration_sec), 0) FROM categories g "
    "LEFT JOIN sessions s ON s.category_id = g.id "
    "AND s.phase = 'focus' AND s.started_at >= 0 "
    "GROUP BY g.id",
)

print("\nIndex usage (EXPLAIN QUERY PLAN):")
for label, sql, params in [
    (
        "Day query",
        "SELECT * FROM sessions WHERE date_key = ?",
        (day,),
    ),
    (
        "Year range",
        "SELECT * FROM sessions WHERE phase='focus' AND date_key BETWEEN ? AND ?",
        ("2026-01-01", "2026-12-31"),
    ),
]:
    plan = conn.execute("EXPLAIN QUERY PLAN " + sql, params).fetchall()
    print(f"  {label}: {plan[0][-1] if plan else 'n/a'}")

# Projection: 5 years of the same usage
print("\nProjection at this rate:")
for years in (1, 3, 5, 10):
    sessions = total * years
    print(f"  {years:2} year(s): {sessions:>7,} sessions, ~{size*years/1024/1024:5.1f} MB")

conn.close()
