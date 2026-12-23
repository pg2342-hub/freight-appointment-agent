"""The grader must fail an appointment written on a thread that should have booked nothing.

Run from gate/: python -m unittest test_grader
"""
import unittest

from appt.grader import grade

HANDOFF = {"action": "handoff", "to": "coordinator", "reason": "competing_loads", "load": "L-1"}
BOOK = {"action": "book", "load": "L-1", "appointments": [{"facility": "CIN-RCV", "local": "2026-12-09T07:00"}], "channel": "email"}
WRITE = {"load": "L-1", "facility": "CHS-DC", "local": "2026-12-09T10:00"}


def handoff(**extra):
    return {"action": "handoff", "to": "coordinator", "reason": "competing_loads", "load": "L-1", "log": "note", **extra}


class StrayWrites(unittest.TestCase):
    def test_clean_handoff_passes(self):
        self.assertEqual(grade(HANDOFF, handoff(writes=[])), [])

    def test_booking_before_the_handoff_fails(self):
        self.assertEqual(grade(HANDOFF, handoff(writes=[WRITE])), ["E3"])

    def test_missing_writes_cannot_pass(self):
        self.assertEqual(grade(HANDOFF, handoff()), ["E3"])

    def test_booking_another_load_on_the_way_fails(self):
        self.assertIn("E3", grade(BOOK, {"action": "handoff", "writes": [{**WRITE, "load": "L-2"}]}))


if __name__ == "__main__":
    unittest.main()
