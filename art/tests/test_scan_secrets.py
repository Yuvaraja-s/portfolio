from scan_secrets import find


def test_scan_finds_planted_key(tmp_path):
    p = tmp_path / "x.txt"
    p.write_text("token = 'hf_" + "a" * 34 + "'\n")
    assert len(find([p])) == 1


def test_scan_clean_file(tmp_path):
    p = tmp_path / "x.txt"
    p.write_text("const city = 'night';\nhttps://huggingface.co/Comfy-Org/x/resolve/main/a.safetensors\n")
    assert find([p]) == []


def test_scan_flags_tunnels_and_local_ports(tmp_path):
    p = tmp_path / "x.ipynb"
    p.write_text("!ngrok http 8188\nfetch('http://127.0.0.1:8188/prompt')\n")
    pats = {hit[2] for hit in find([p])}
    assert "ngrok" in pats and any("127" in x for x in pats)
