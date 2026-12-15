import unittest
from unittest.mock import patch

import gateway_app as app


def response(text=" okay "):
    return {"choices": [{"message": {"content": text}}]}


class GatewayTests(unittest.TestCase):
    @patch.object(app, "call_model", return_value="okay")
    def test_task_mapping(self, call):
        self.assertEqual(app.route("easy", "review"), "okay")
        call.assert_called_with(app.EASY_MODEL, "review")
        self.assertEqual(app.route("hard", "code"), "okay")
        call.assert_called_with(app.HARD_MODEL, "code")
        with self.assertRaises(ValueError):
            app.route("unknown", "test")
        self.assertEqual(call.call_count, 2)

    @patch.object(app.litellm, "completion")
    def test_fallback_once_on_timeout(self, completion):
        completion.side_effect = [TimeoutError(), response()]
        with patch.object(app, "FALLBACK_MODEL", "ollama/fallback"):
            result = app.complete("ollama/primary", "prompt")
        self.assertEqual(result.served_model, "ollama/fallback")
        self.assertEqual(result.text, "okay")
        self.assertEqual(result.cost_usd, 0.0)
        self.assertEqual([c.kwargs["model"] for c in completion.call_args_list],
                         ["ollama/primary", "ollama/fallback"])
        self.assertTrue(all(c.kwargs["num_retries"] == 0 for c in completion.call_args_list))

    @patch.object(app.litellm, "completion", side_effect=TimeoutError)
    def test_same_model_never_repeated(self, completion):
        with self.assertRaises(TimeoutError):
            app.complete(app.FALLBACK_MODEL, "prompt")
        completion.assert_called_once()

    @patch.object(app.litellm, "completion", side_effect=[TimeoutError(), RuntimeError("offline")])
    def test_fallback_failure_surfaces(self, completion):
        with self.assertRaisesRegex(RuntimeError, "offline"):
            app.complete("different-model", "prompt")
        self.assertEqual(completion.call_count, 2)

    @patch.object(app.litellm, "completion", return_value=response())
    @patch.object(app.litellm, "completion_cost", side_effect=ValueError("unpriced"))
    def test_unknown_pricing_is_not_zero(self, cost, completion):
        self.assertIsNone(app.complete("remote/test", "prompt").cost_usd)
