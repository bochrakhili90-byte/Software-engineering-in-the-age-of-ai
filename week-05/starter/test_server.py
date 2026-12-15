from unittest import TestCase
from unittest.mock import patch

import httpx
import server


class DataExplorerTests(TestCase):
    def setUp(self):
        server._countries = None

    def tearDown(self):
        server._countries = None

    def test_lookup_and_empty_result(self):
        server._countries = [{"name": {"common": "France", "official": "French Republic"},
                              "cca3": "FRA", "capital": ["Paris"], "currencies": {"EUR": {}},
                              "languages": {"fra": "French"}, "borders": ["AND"]}]
        self.assertEqual(server.search_countries(" french ")[0]["capital"], "Paris")
        self.assertEqual(server.search_countries("missing"), [])
        self.assertEqual(server.get_country_details(" FRENCH Republic ")["flag_url"].rsplit("/", 1)[1], "fra.svg")
        self.assertEqual(server.get_country_details("French")["code"], "not_found")

    def test_invalid_input_skips_network(self):
        with patch.object(server, "load_countries") as load:
            self.assertEqual(server.search_countries("")[0]["code"], "invalid_input")
            self.assertEqual(server.search_countries("France", -1)[0]["code"], "invalid_input")
            self.assertEqual(server.get_country_details(" ")["code"], "invalid_input")
            load.assert_not_called()

    def test_upstream_failures_are_structured_for_both_tools(self):
        for error, code in [(httpx.ReadTimeout("late"), "upstream_timeout"),
                            (httpx.ConnectError("down"), "upstream_http"),
                            (ValueError("bad JSON"), "upstream_data")]:
            with self.subTest(code=code), patch.object(server.httpx, "get", side_effect=error):
                self.assertEqual(server.search_countries("France")[0]["code"], code)
                self.assertEqual(server.get_country_details("France")["code"], code)
                self.assertIsNone(server._countries)

    def test_http_status_failure(self):
        response = httpx.Response(503, request=httpx.Request("GET", server.DATA_URL))
        with patch.object(server.httpx, "get", return_value=response):
            self.assertEqual(server.get_country_details("France")["code"], "upstream_http")

    def test_valid_fetch_is_cached(self):
        response = httpx.Response(200, json=[], request=httpx.Request("GET", server.DATA_URL))
        with patch.object(server.httpx, "get", return_value=response) as get:
            server.search_countries("France")
            server.get_country_details("France")
            get.assert_called_once()
