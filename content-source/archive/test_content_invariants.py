#!/usr/bin/env python3
"""Content invariants for the bundled SQLite DB (the curriculum source of truth).

Run before shipping any content change:

    python3 scripts/test_content_invariants.py
    python3 scripts/test_content_invariants.py --db path/to/other.sqlite

Checks the things the app and the backend silently rely on: required fields,
rubric and follow-up shape (and the server's sync limits), a valid prerequisite
graph that agrees with path order, MCQ integrity, and house style.
"""
from __future__ import annotations

import argparse
import json
import re
import sqlite3
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_DB = ROOT / "Probe" / "Resources" / "Content" / "probe-content.sqlite"
DB_PATH = DEFAULT_DB
# Sibling seed/export modules live next to this file.
sys.path.insert(0, str(Path(__file__).resolve().parent))

# Mirrors AttemptDtos.ID_PATTERN and field limits in the backend.
SERVER_ID = re.compile(r"^[a-z0-9][a-z0-9._-]{1,127}$")
MAX_PROMPT_CHARS = 4000
MAX_FOLLOWUPS = 10
MAX_FOLLOWUP_CHARS = 2000
MAX_RUBRIC_DIMS = 12

EM_DASH = "\u2014"
# Legacy MCQ/glossary bank predates the no-em-dash rule. This ceiling may only go down.
LEGACY_EM_DASH_CEILING = 17

UNIT_TEXT_FIELDS = (
    "title", "why_one_liner", "why_it_matters", "explanation", "worked_example",
    "takeaway", "explain_prompt", "model_answer",
)


def connect() -> sqlite3.Connection:
    conn = sqlite3.connect(f"file:{DB_PATH}?mode=ro", uri=True)
    conn.row_factory = sqlite3.Row
    return conn


class ContentInvariants(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        if not DB_PATH.exists():
            raise unittest.SkipTest(f"content DB not found: {DB_PATH}")
        cls.db = connect()
        cls.units = [dict(r) for r in cls.db.execute("SELECT * FROM units ORDER BY sort_order")]
        cls.published = [u for u in cls.units if u["status"] == "published"]
        cls.by_id = {u["id"]: u for u in cls.units}

    @classmethod
    def tearDownClass(cls) -> None:
        cls.db.close()

    def meta(self, key: str) -> str | None:
        row = self.db.execute("SELECT value FROM meta WHERE key = ?", (key,)).fetchone()
        return row["value"] if row else None

    # --- versions -----------------------------------------------------------

    def test_schema_and_content_version(self) -> None:
        self.assertEqual(self.meta("schema_version"), "2")
        version = self.meta("content_version")
        self.assertIsNotNone(version)
        self.assertGreaterEqual(int(version), 1)

    # --- units --------------------------------------------------------------

    def test_path_has_published_units(self) -> None:
        self.assertGreaterEqual(len(self.published), 1)

    def test_unit_ids_fit_server_contract(self) -> None:
        for u in self.units:
            with self.subTest(unit=u["id"]):
                self.assertRegex(u["id"], SERVER_ID)

    def test_required_text_present(self) -> None:
        for u in self.published:
            for field in UNIT_TEXT_FIELDS:
                with self.subTest(unit=u["id"], field=field):
                    self.assertTrue((u[field] or "").strip(), f"{field} is empty")
            with self.subTest(unit=u["id"], field="explain_prompt length"):
                self.assertLessEqual(len(u["explain_prompt"]), MAX_PROMPT_CHARS)
            with self.subTest(unit=u["id"], field="model_answer vs prompt"):
                self.assertGreater(len(u["model_answer"]), 80, "model answer too thin to grade against")

    def test_rubric_shape(self) -> None:
        for u in self.published:
            with self.subTest(unit=u["id"]):
                rubric = json.loads(u["rubric_json"])
                self.assertIsInstance(rubric, list)
                self.assertGreaterEqual(len(rubric), 2)
                self.assertLessEqual(len(rubric), MAX_RUBRIC_DIMS)
                ids = [d.get("id") for d in rubric]
                self.assertEqual(len(ids), len(set(ids)), "duplicate rubric ids")
                for dim in rubric:
                    self.assertRegex(dim.get("id", ""), SERVER_ID)
                    self.assertTrue((dim.get("label") or "").strip(), "rubric label empty")

    def test_followups_shape(self) -> None:
        for u in self.published:
            with self.subTest(unit=u["id"]):
                followups = json.loads(u["followups_json"])
                self.assertIsInstance(followups, list)
                self.assertGreaterEqual(len(followups), 1, "every unit needs an interviewer follow-up")
                self.assertLessEqual(len(followups), MAX_FOLLOWUPS)
                for f in followups:
                    self.assertIsInstance(f, str)
                    self.assertTrue(f.strip())
                    self.assertLessEqual(len(f), MAX_FOLLOWUP_CHARS)

    def test_sort_order_unique(self) -> None:
        orders = [u["sort_order"] for u in self.published]
        self.assertEqual(len(orders), len(set(orders)), "two published units share a sort_order")

    def test_term_refs_exist(self) -> None:
        term_ids = {r["id"] for r in self.db.execute("SELECT id FROM terms")}
        for u in self.published:
            for term in json.loads(u["term_ids_json"] or "[]"):
                with self.subTest(unit=u["id"], term=term):
                    self.assertIn(term, term_ids)

    # --- prerequisite graph -------------------------------------------------

    def prereqs(self) -> dict[str, list[str]]:
        graph: dict[str, list[str]] = {u["id"]: [] for u in self.units}
        for row in self.db.execute("SELECT unit_id, prereq_unit_id FROM unit_prereqs"):
            graph.setdefault(row["unit_id"], []).append(row["prereq_unit_id"])
        return graph

    def test_prereqs_reference_existing_units(self) -> None:
        for unit, reqs in self.prereqs().items():
            for req in reqs:
                with self.subTest(unit=unit, prereq=req):
                    self.assertIn(unit, self.by_id)
                    self.assertIn(req, self.by_id)
                    self.assertNotEqual(unit, req)

    def test_prereqs_are_acyclic(self) -> None:
        graph = self.prereqs()
        WHITE, GREY, BLACK = 0, 1, 2
        color = {n: WHITE for n in graph}

        def visit(node: str, trail: list[str]) -> None:
            color[node] = GREY
            for nxt in graph.get(node, []):
                if color.get(nxt) == GREY:
                    self.fail("prerequisite cycle: " + " -> ".join(trail + [node, nxt]))
                if color.get(nxt) == WHITE:
                    visit(nxt, trail + [node])
            color[node] = BLACK

        for n in graph:
            if color[n] == WHITE:
                visit(n, [])

    def test_prereqs_come_earlier_on_the_path(self) -> None:
        for unit, reqs in self.prereqs().items():
            u = self.by_id.get(unit)
            if not u or u["status"] != "published":
                continue
            for req in reqs:
                p = self.by_id[req]
                with self.subTest(unit=unit, prereq=req):
                    self.assertEqual(p["status"], "published", "published unit depends on an unpublished one")
                    self.assertLess(p["sort_order"], u["sort_order"], "prerequisite sits later on the path")

    def test_path_starts_with_intro_then_java(self) -> None:
        self.assertEqual(self.published[0]["id"], "unit.w1.process-thread")
        self.assertEqual(self.published[1]["id"], "unit.w2.java-concurrency")
        self.assertEqual(self.published[1]["track"], "java")

    # --- MCQ bank -----------------------------------------------------------

    def test_every_question_has_its_correct_choice(self) -> None:
        rows = self.db.execute(
            """SELECT q.id FROM questions q
               WHERE NOT EXISTS (SELECT 1 FROM choices c WHERE c.question_id = q.id AND c.id = q.correct_choice_id)"""
        ).fetchall()
        self.assertEqual([r["id"] for r in rows], [])

    def test_mcq_has_at_least_two_choices(self) -> None:
        rows = self.db.execute(
            """SELECT q.id, COUNT(c.id) AS n FROM questions q LEFT JOIN choices c ON c.question_id = q.id
               WHERE q.type = 'mcq' GROUP BY q.id HAVING n < 2"""
        ).fetchall()
        self.assertEqual([r["id"] for r in rows], [])

    # --- house style --------------------------------------------------------

    def test_no_em_dashes_in_learning_path(self) -> None:
        for u in self.units:
            for field in UNIT_TEXT_FIELDS + ("followups_json", "diagram_caption", "rubric_json"):
                with self.subTest(unit=u["id"], field=field):
                    self.assertNotIn(EM_DASH, u[field] or "")

    def test_legacy_em_dashes_only_go_down(self) -> None:
        count = 0
        for sql in (
            "SELECT prompt || explanation AS t FROM questions",
            "SELECT text || COALESCE(rationale, '') AS t FROM choices",
            "SELECT term_a || term_b || definition || contrast || when_choose AS t FROM glossary",
        ):
            count += sum(1 for r in self.db.execute(sql) if EM_DASH in (r["t"] or ""))
        self.assertLessEqual(count, LEGACY_EM_DASH_CEILING,
                             f"{count} rows with em dashes; ceiling is {LEGACY_EM_DASH_CEILING}")

    def test_no_old_brand_in_learning_path(self) -> None:
        for u in self.published:
            for field in UNIT_TEXT_FIELDS:
                with self.subTest(unit=u["id"], field=field):
                    self.assertNotRegex(u[field] or "", r"\bProbe\b")

    def test_no_probe_in_pack_provenance(self) -> None:
        for row in self.db.execute("SELECT id, provenance FROM packs"):
            with self.subTest(pack=row["id"]):
                self.assertNotRegex(row["provenance"] or "", r"\bProbe\b")

    # --- Learning Center ----------------------------------------------------

    def _has_learning_center(self) -> bool:
        row = self.db.execute(
            "SELECT 1 FROM sqlite_master WHERE type='table' AND name='learning_topics'"
        ).fetchone()
        return row is not None

    def test_learning_center_areas_and_topics(self) -> None:
        if not self._has_learning_center():
            self.skipTest("Learning Center tables not present (older DB)")
        from seed_learning_center import load_topics, validate_topic

        areas = [dict(r) for r in self.db.execute("SELECT * FROM learning_areas ORDER BY sort_order")]
        self.assertEqual([a["id"] for a in areas], ["java"])
        published = [
            dict(r)
            for r in self.db.execute("SELECT * FROM learning_topics WHERE status = 'published' ORDER BY sort_order")
        ]
        self.assertEqual([t["id"] for t in published], ["java.concurrency-jmm"])
        area_ids = {a["id"] for a in areas}
        topic_ids = {t["id"] for t in published}
        unit_ids = {u["id"] for u in self.published}
        term_ids = {r["id"] for r in self.db.execute("SELECT id FROM terms")}

        # Rebuild a topic dict shaped like the authoring JSON so validate_topic can run.
        for topic in load_topics():
            if topic.get("status") != "published":
                continue
            with self.subTest(topic=topic["id"]):
                errors = validate_topic(topic, area_ids, topic_ids, unit_ids, term_ids)
                self.assertEqual(errors, [], "; ".join(errors))

    def test_learning_center_refs_and_units_in_db(self) -> None:
        if not self._has_learning_center():
            self.skipTest("Learning Center tables not present (older DB)")
        topic_ids = {r["id"] for r in self.db.execute("SELECT id FROM learning_topics WHERE status='published'")}
        unit_ids = {u["id"] for u in self.published}
        term_ids = {r["id"] for r in self.db.execute("SELECT id FROM terms")}
        for row in self.db.execute(
            "SELECT topic_id, kind, sort_order, ref FROM learning_topic_items WHERE ref IS NOT NULL AND ref != ''"
        ):
            ref = row["ref"]
            with self.subTest(topic=row["topic_id"], kind=row["kind"], order=row["sort_order"], ref=ref):
                if ref.startswith("topic:"):
                    self.assertIn(ref.removeprefix("topic:"), topic_ids)
                elif ref.startswith("unit:"):
                    self.assertIn(ref.removeprefix("unit:"), unit_ids)
                elif ref.startswith("term:"):
                    self.assertIn(ref.removeprefix("term:"), term_ids)
                elif ref.startswith("section:"):
                    self.assertTrue(
                        row["kind"] in ("diagram", "video", "image"),
                        f"section: refs only for media kinds, got {row['kind']}",
                    )
                    self.assertTrue(ref.removeprefix("section:").strip(), "empty section id")
                else:
                    self.fail(f"unknown ref scheme: {ref}")
        for row in self.db.execute("SELECT topic_id, unit_id FROM learning_topic_units"):
            with self.subTest(topic=row["topic_id"], unit=row["unit_id"]):
                self.assertIn(row["topic_id"], topic_ids)
                self.assertIn(row["unit_id"], unit_ids)

    def test_no_em_dashes_in_learning_center(self) -> None:
        if not self._has_learning_center():
            self.skipTest("Learning Center tables not present (older DB)")
        for sql in (
            "SELECT id, title || ' ' || summary AS t FROM learning_topics",
            "SELECT topic_id || '/' || level AS id, body AS t FROM learning_topic_levels",
            """SELECT topic_id || '/' || kind || '/' || sort_order AS id,
                      COALESCE(title,'') || ' ' || COALESCE(body,'') || ' ' || COALESCE(code,'') || ' ' ||
                      COALESCE(answer,'') || ' ' || COALESCE(answer_code,'') || ' ' || COALESCE(hint,'') AS t
               FROM learning_topic_items""",
        ):
            for row in self.db.execute(sql):
                with self.subTest(row=row["id"]):
                    self.assertNotIn(EM_DASH, row["t"] or "")

    def test_curriculum_manifest_matches_db(self) -> None:
        if not self._has_learning_center():
            self.skipTest("Learning Center tables not present (older DB)")
        from export_curriculum_manifest import build_manifest

        manifest_path = ROOT / "backend" / "src" / "main" / "resources" / "curriculum" / "manifest.json"
        self.assertTrue(manifest_path.exists(), "curriculum manifest missing; rebuild content DB")
        on_disk = json.loads(manifest_path.read_text(encoding="utf-8"))
        rebuilt = build_manifest(self.db)
        self.assertEqual(on_disk["contentVersion"], int(self.meta("content_version")))
        self.assertEqual(on_disk, rebuilt)
        disk_topics = {t["id"] for a in on_disk["areas"] for t in a["topics"]}
        db_topics = {r["id"] for r in self.db.execute("SELECT id FROM learning_topics WHERE status='published'")}
        self.assertEqual(disk_topics, db_topics)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(add_help=False)
    parser.add_argument("--db", type=Path)
    known, rest = parser.parse_known_args()
    if known.db:
        DB_PATH = known.db
    unittest.main(argv=[sys.argv[0], *rest], verbosity=1)
