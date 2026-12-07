"""Extract headwords and one representative sense; omit examples and media."""
from pathlib import Path
import io, json, re, sys
import xml.etree.ElementTree as ET

def feat(node, key):
    element = node.find(f"feat[@att='{key}']")
    return element.get("val", "") if element is not None else ""

words = {}
for path in sorted(Path(sys.argv[1]).glob("*.xml")):
    data = path.read_bytes().replace(b"gudeul <syst", b"gudeul &lt;syst")
    for _, entry in ET.iterparse(io.BytesIO(data), events=("end",)):
        if entry.tag != "LexicalEntry":
            continue
        if feat(entry, "partOfSpeech") == "명사":
            word = entry.find("./Lemma/feat[@att='writtenForm']").get("val")
            sense = entry.find("Sense")
            if re.fullmatch("[가-힣]+", word) and sense is not None:
                grade = {"초급":1, "중급":6, "고급":11}.get(feat(entry,"vocabularyLevel"),15)
                row = [word, grade, feat(entry,"semanticCategory"), feat(sense,"definition")]
                if row[3] and (word not in words or grade < words[word][1]):
                    words[word] = row
        entry.clear()
assert len(words) > 20000
dest = Path(__file__).resolve().parents[1] / "dist/krdict.json"
dest.write_text(json.dumps(sorted(words.values()), ensure_ascii=False, separators=(",",":")), encoding="utf8")
print(len(words))
