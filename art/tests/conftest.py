import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "tools"))
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "blender"))

def pytest_configure(config):
    config.addinivalue_line("markers", "slow: renders with Blender")
