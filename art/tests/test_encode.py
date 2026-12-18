from encode import budget_failures, manifest

SHOTS = ["ch1_rooftop", "ch2_facade", "ch3_lab", "ch4_avenue", "ch5_storm", "ch6_dawn"]


def stills(sizes={828: 60e3, 1280: 120e3, 1920: 200e3}, webp_k=1.3):
    files = {}
    for n in range(1, 7):
        for w, b in sizes.items():
            files[f"ch{n}-{w}.avif"] = int(b)
            files[f"ch{n}-{w}.webp"] = int(b * webp_k)
    return files


def test_within_budget_passes():
    assert budget_failures(stills()) == []


def test_big_key_frame_fails():
    f = stills()
    f["ch3-1920.avif"] = 260_000
    assert any("ch3-1920.avif" in m for m in budget_failures(f))


def test_phone_total_fails():
    f = stills({828: 400e3, 1280: 120e3, 1920: 200e3})
    assert any("phone" in m for m in budget_failures(f))


def test_desktop_total():
    f = stills({828: 60e3, 1280: 120e3, 1920: 240e3})
    for n in range(1, 7):
        f[f"ch{n}.mp4"] = 1_600_000
    assert budget_failures(f) == []
    for n in range(1, 7):
        f[f"ch{n}.mp4"] = 2_400_000
    assert any("desktop" in m for m in budget_failures(f))


def test_video_over_chapter_cap_fails():
    f = stills()
    f["ch5.webm"] = 2_600_000
    assert any("ch5.webm" in m for m in budget_failures(f))


def test_manifest_shape():
    shots = [{"shot": s, "chapter": i + 1, "focus": 0.5, "copy_side": "left"} for i, s in enumerate(SHOTS)]
    files = {"ch2.mp4": 1, "ch2.webm": 1, "ch3.mp4": 1}
    m = manifest(shots, files)
    assert m["version"] == 1 and m["widths"] == [828, 1280, 1920]
    assert [c["n"] for c in m["chapters"]] == [1, 2, 3, 4, 5, 6]
    assert [c["video"] for c in m["chapters"]] == [False, True, False, False, False, False]
    assert set(m["chapters"][0]) == {"n", "focus", "copy", "video"}


def test_missing_stills_are_listed():
    from encode import missing_stills

    f = stills()
    assert missing_stills(f) == []
    del f["ch4-828.webp"]
    assert missing_stills(f) == ["ch4-828.webp"]
    assert len(missing_stills({})) == 36


def test_fit_crf_picks_the_best_quality_that_fits():
    from encode import fit_crf

    size = lambda crf: 4_000_000 - crf * 100_000  # higher crf, smaller file
    assert fit_crf(size, 18, 40, 1_600_000) == 24
    assert fit_crf(size, 18, 40, 9_000_000) == 18


def test_fit_crf_gives_up_when_nothing_fits():
    import pytest
    from encode import fit_crf

    with pytest.raises(RuntimeError):
        fit_crf(lambda crf: 5_000_000, 18, 40, 1_600_000)
