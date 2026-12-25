"""Small boundary checks for the fixed-location forecast."""
import unittest
from anticipation import measure, returns


class ForecastTests(unittest.TestCase):
    def setUp(self):
        self.people = [dict(player_slot=i, team=int(i > 1), death_details=[])
                       for i in range(1, 4)]
        self.game = dict(match_id=0, players=self.people)
        self.paths = {1: [(0, 5000)] * 26, 2: [(0, 9000)] * 26, 3: [(0, 10000)] * 26}

    def row(self):
        return measure(self.game, self.paths, 1, 10)

    def test_frozen_location_and_inclusive_horizon(self):
        self.paths[1][11:] = [(0, 3500)] * 15
        self.paths[2][25] = (0, 8000)
        row = self.row()
        self.assertEqual((row["first_s"], row["back_s"]), (15, 1))
        self.assertEqual(row["peak"], 1)

    def test_return_boundary_and_living_arrival(self):
        self.people[1]["death_details"] = [dict(game_time_s=5, death_duration_s=15)]
        self.paths[2][5:20] = [None] * 15
        self.paths[2][20] = (0, 5500)
        self.paths[3][12] = (0, 6000)
        row = self.row()
        self.assertEqual(returns(self.people[1], 20), 0)
        self.assertEqual((row["return_10"], row["first_s"], row["return_arrival_s"]),
                         (1, 2, 10))
        self.assertEqual(row["peak"], 1)

    def test_timer_alone_is_not_an_arrival(self):
        self.people[1]["death_details"] = [dict(game_time_s=5, death_duration_s=12)]
        self.paths[2][5:17] = [None] * 12
        self.assertEqual(self.row()["return_10"], 1)
        self.assertIsNone(self.row()["first_s"])

    def test_opponents_together(self):
        self.paths[2][11] = self.paths[3][11] = (0, 5500)
        self.assertEqual(self.row()["peak"], 2)


if __name__ == "__main__":
    unittest.main()
