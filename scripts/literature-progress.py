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
    papers = set()
    for path in [folder / "RESUME.md", *sorted((folder / "literature").glob("*.md"))]:
        content = path.read_text(encoding="utf-8")
        headlines = list(re.finditer(r"^#{2,3} .*$", content, re.M))
        for i, headline in enumerate(headlines):
            title = headline.group()
            is_review = (title.startswith("### Catalogue ") if path.name == "RESUME.md"
                         else bool(re.match(r"^#{2,3} (?:Catalogue )?[0-9]", title)))
            if not is_review:
                continue
            match = HEADING.match(title)
            if not match:
                raise ValueError(f"missing versioned review heading in {path.name}: {title}")
            end = headlines[i+1].start() if i+1 < len(headlines) else len(content)
            if not content[headline.end():end].strip():
                raise ValueError(f"empty review in {path.name}: {title}")
            number, paper, version = match.groups()
            if version.startswith("v0"):
                raise ValueError(f"invalid version {version}")
            key = int(number)
            if key in done or paper in papers:
                raise ValueError(f"duplicate review {key} {paper}")
            if not 1 <= key <= 1000:
                raise ValueError(f"invalid catalogue ID {key}")
            papers.add(paper)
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
    parser.add_argument("--open-ids", action="store_true", help="Print only the remaining catalogue IDs")
    args = parser.parse_args()
    result = progress(BASE, args.index)
    if args.open_ids:
        result = sorted(set(range(1, 1001)) - result["records"].keys())
    print(json.dumps(result, indent=2))
