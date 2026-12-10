"""Offline regression checks using a sanitized real API tree."""
import json
from pathlib import Path
import unittest
from resolve_sounds import flatten, resolve
from verify_audio import sample

ROOT = Path(__file__).resolve().parent


class AudioTests(unittest.TestCase):
    def setUp(self):
        self.raw = json.loads((ROOT / 'fixtures/api-sample.json').read_text())
        self.catalog = dict(coverage=[dict(id='abrams', hero='Abrams'), dict(id='ivy', hero='Ivy')], clips=[
            dict(hero_id='abrams', hero='Abrams', category='selection', filename='atlas/abrams_select_01.mp3'),
            dict(hero_id='ivy', hero='Ivy', category='selection', filename='tengu/ivy_select_01.mp3'),
            dict(hero_id='ivy', hero='Ivy', category='ability dialogue', filename='tengu/missing.mp3')], ui_events=[
            dict(event='UI.One', files=['sounds/ui/ui_menu_hover_01.vsnd'], source='test'),
            dict(event='UI.Two', files=['sounds/ui/ui_menu_hover_01.vsnd'], source='test')])

    def test_real_tree(self):
        self.assertEqual(len(list(flatten(self.raw))), 3)

    def test_only_audio_https_leaves(self):
        self.assertEqual(list(flatten(['http://a.test/a.mp3', 'https://a.test/a.json', None, 'https://a.test/a.mp3?x=1'])), [('3', 'https://a.test/a.mp3?x=1')])

    def test_ivy_alias_preserves_original(self):
        row = next(c for c in resolve(self.raw, self.catalog)['clips'] if c.get('hero_id') == 'ivy')
        self.assertEqual(row['filename'], 'tengu/ivy_select_01.mp3')
        self.assertEqual(row['path'], 'vo/tengu/tengu_select_01')

    def test_missing_is_not_guessed(self):
        result = resolve(self.raw, self.catalog)
        self.assertEqual(len(result['unresolved']), 1)
        self.assertNotIn('url', result['unresolved'][0])

    def test_duplicate_resource_retains_both_events(self):
        clips = resolve(self.raw, self.catalog)['clips']
        ui = [c for c in clips if c['category'] == 'interface']
        self.assertEqual(len(ui), 1)
        self.assertEqual(ui[0]['events'], ['UI.One', 'UI.Two'])

    def test_coverage_and_sample(self):
        result = resolve(self.raw, self.catalog)
        self.assertEqual([r['selection_urls'] for r in result['coverage']], [1, 1])
        self.assertEqual(len(sample(result['clips'])), 3)

    def test_generated_matches_index(self):
        result = json.loads((ROOT / 'playable-catalog.json').read_text())
        self.assertEqual(len(result['coverage']), 44)
        self.assertTrue(all(c['selection_urls'] >= 3 for c in result['coverage']))
        self.assertEqual(len(result['clips']), len({c['url'] for c in result['clips']}))
        self.assertEqual(result['counts']['resolved_urls'], len(result['clips']))
        self.assertTrue(all(c['url'].startswith('https://assets-bucket.deadlock-api.com/') for c in result['clips']))


if __name__ == '__main__':
    unittest.main()
