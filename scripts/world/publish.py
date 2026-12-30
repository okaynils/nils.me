from pathlib import Path
import datetime, gzip, hashlib, json, os, subprocess, sys, tempfile, traceback

root = Path(__file__).resolve().parent
state = root / "published.txt"
folder = Path.home() / "Minecraft-Backups/Beta-Unleashed"
os.environ.update(GIT_TERMINAL_PROMPT="0", GCM_INTERACTIVE="Never")


def log(msg):
    with (root / "publish.log").open("a", encoding="utf8") as f:
        print(datetime.datetime.now().isoformat(), msg, file=f)


def verify(out):
    m = json.loads((out / "world.json").read_text())
    if m["chunks"] < 13419 or sum(m["counts"]) != m["chunks"] * 32768:
        raise ValueError("Incomplete world")
    for k in m["tiles"].values():
        blob = (out / "tiles" / (k + ".bin")).read_bytes()
        raw = gzip.decompress(blob)
        if not raw or len(raw) % 7 or hashlib.sha256(blob).hexdigest()[:16] != k:
            raise ValueError("Invalid tile")
    return m


def main():
    latest = max(folder.glob("Beta-*.zip"))
    if state.exists() and state.read_text() == latest.name:
        return
    if not any(
        line.endswith("verified " + str(latest))
        for line in (folder / "backup.log").read_text(encoding="utf8").splitlines()
    ):
        raise ValueError("Archive not verified")
    with tempfile.TemporaryDirectory(prefix="forever-world-") as tmp:
        repo = Path(tmp) / "site"

        def run(*args):
            return subprocess.run(
                args,
                check=True,
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                text=True,
                timeout=1200,
                creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
            ).stdout.strip()

        def git(*args):
            return run("git", "-C", str(repo), *args)

        run(
            "git",
            "clone",
            "--quiet",
            "--depth",
            "1",
            "--branch",
            "main",
            "https://github.com/okaynils/nils.me.git",
            str(repo),
        )
        out = repo / "public/world"
        before = verify(out)
        if before["date"] > latest.name[5:21]:
            raise ValueError("Refusing to roll back")
        if (repo / "scripts/world/export.py").read_text() != (
            root / "export.py"
        ).read_text():
            raise ValueError("Update installed exporter")
        if before.get("snapshot") != latest.stem[5:24]:
            log("Rendering " + latest.name)
            run(sys.executable, str(root / "export.py"), "--out", str(out))
            after = verify(out)
            if (
                after["snapshot"] != latest.stem[5:24]
                or after["chunks"] < before["chunks"]
                or not before["tiles"].keys() <= after["tiles"].keys()
            ):
                raise ValueError("Unexpected world change")
            keep = (
                set(after["tiles"].values())
                | set(json.loads((out / "first.json").read_text())["tiles"].values())
                | set(before["tiles"].values())
            )
            for tile in (out / "tiles").glob("*.bin"):
                if tile.stem not in keep:
                    tile.unlink()
            git(
                "add",
                "--",
                "public/world/tiles",
                "public/world/world.json",
                "public/world/atlas.png",
            )
            git("commit", "-qm", "Refresh Forever World " + after["date"])
            git("push", "origin", "HEAD:main")
        state.write_text(latest.name)
        log("Published " + latest.name)


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        log(traceback.format_exc())
        if isinstance(e, subprocess.CalledProcessError):
            log(e.stdout)
        sys.exit(1)
