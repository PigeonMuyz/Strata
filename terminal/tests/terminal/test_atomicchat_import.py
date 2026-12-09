import unittest
from pathlib import Path
from unittest.mock import patch

from strata_control import models


class AtomicChatTests(unittest.TestCase):
    def setUp(self):
        self.trunk = {"architecture": "qwen4exp", "payload_extent_valid": True,
                      "expert_tensor_types": {"Q4_K": 60, "Q5_K": 50, "Q6_K": 10, "Q8_0": 3}}
        self.ple = {"type": "Q5_0", "shape": [128, 160003584]}
        self.parts = [Path("first.gguf"), Path("second.gguf")]
        self.sizes = [24_496_398_624, 14_080_315_584]

    @patch.object(models.gguf_preflight, "general_name", return_value="Qwen4-35B-A3B-Uncensored")
    def test_single_and_split(self, _name):
        one = models.atomicchat_candidate(self.parts[:1], [
            {**self.trunk, "tensor_count_scanned": 912, "ple_table": self.ple}], [38_576_714_016])
        two = models.atomicchat_candidate(self.parts, [
            {**self.trunk, "tensor_count_scanned": 911},
            {"tensor_count_scanned": 1, "ple_table": self.ple}], self.sizes)
        self.assertEqual(one["basis"], models.ATOMICCHAT_BASIS)
        self.assertEqual(one["local_model_files"], {"shard1": "first.gguf", "shard2": "first.gguf"})
        self.assertEqual(two["local_model_files"], {"shard1": "first.gguf", "shard2": "second.gguf"})

    @patch.object(models.gguf_preflight, "general_name", return_value="Qwen4-35B-A3B-Uncensored")
    def test_incorrect_ple_or_size_stays_unsupported(self, _name):
        lead = {**self.trunk, "tensor_count_scanned": 911}
        self.assertIsNone(models.atomicchat_candidate(self.parts, [
            lead, {"tensor_count_scanned": 1, "ple_table": {**self.ple, "type": "Q4_1"}}], self.sizes))
        self.assertIsNone(models.atomicchat_candidate(self.parts[:1], [lead], self.sizes[:1]))
