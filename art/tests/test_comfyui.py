import json
import pathlib

from scan_secrets import find

ART = pathlib.Path(__file__).resolve().parents[1]
SHOTS = {"ch1_rooftop", "ch2_facade", "ch3_lab", "ch4_avenue", "ch5_storm", "ch6_dawn"}


def test_workflow_is_api_format():
    wf = json.loads((ART / "comfyui/wan22_i2v.json").read_text())
    assert all("class_type" in node and "inputs" in node for node in wf.values())
    kinds = [node["class_type"] for node in wf.values()]
    assert kinds.count("LoadImage") == 1
    assert kinds.count("SaveVideo") == 1
    text = json.dumps(wf)
    assert "/content/" not in text and "C:\\\\" not in text and "/home/" not in text


def test_notebook_has_no_tunnels_or_tokens():
    nb = ART / "comfyui/city_motion.ipynb"
    assert nb.exists()
    json.loads(nb.read_text())
    assert find([nb]) == []


def test_motion_settings_cover_six_shots():
    m = json.loads((ART / "settings/motion.json").read_text())
    assert set(m) == SHOTS
    for v in m.values():
        assert v["prompt"].strip() and v["negative"].strip()
        assert v["frames"] == 121 and v["steps"] == 30
