"""Audit unique full-body review headings. Run with the private CSV locally."""
import argparse
import csv
import json
import pathlib
import re

BASE = pathlib.Path(__file__).resolve().parents[1] / "docs" / "handoff"
HEADING = re.compile(r"^#{2,3} (?:Catalogue )?(\d+) [·—] .*?https://arxiv.org/(?:pdf|html|abs)/(\d{4}\.\d{4,5})(v\d+)\)", re.M)


def progress(folder, index=None):
    done = {}
    for path in [folder / "RESUME.md", *sorted((folder / "literature").glob("*.md"))]:
        for number, paper, version in HEADING.findall(path.read_text(encoding="utf-8")):
            key = int(number)
            if key in done or paper in {row["paper"] for row in done.values()}:
                raise ValueError(f"duplicate review {key} {paper}")
            if not 1 <= key <= 1000:
                raise ValueError(f"invalid catalogue ID {key}")
            done[key] = dict(paper=paper, version=version, file=path.name)
    if index:
        with open(index, encoding="utf-8-sig", newline="") as stream:
            rows = list(csv.DictReader(stream))
        catalogue = {int(row["Original ID"]): row["arXiv ID"] for row in rows}
        if len(rows) != 1000 or set(catalogue) != set(range(1,1001)) or len(set(catalogue.values())) != 1000:
            raise ValueError("index is incomplete or contains duplicates")
        for key, row in done.items():
            if catalogue[key] != row["paper"]:
                raise ValueError(f"identity mismatch {key}")
    return dict(registered=len(done), outstanding=1000-len(done), checked_index=bool(index),
                records=dict(sorted(done.items())))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--index")
    args = parser.parse_args()
    print(json.dumps(progress(BASE, args.index),indent=2))
