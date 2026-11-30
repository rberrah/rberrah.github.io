"""Build only explicitly allowed runtime files; no repository history, docs or tests.
Run from an audited checkout: python scripts/build_public.py --output /path/to/new-dir
The output must not already exist. Publishing is a separate, coordinator-owned operation.
"""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil

MODULES = '''app calibration-workshop boost-workshop tree-workshop wisconsin-ui wdbc-engine wdbc-data optimization-ui foundations prediction-audit development-game calibration-ui calibration causal-paths-ui causal-paths causal-ui causal ecosystem edition ensemble-ui ensemble importance-ui importance journeys mirror-aih model navigation neural-ui neural pmx-attention pmx-bridges-ui pmx-bridges pmx-svm regression-ui regression repeated-ui repeated rmt-ui rmt selection-ui selection split-audit-ui split-audit symbolic-ui symbolic unsupervised-ui unsupervised validation-ui validation'''.split()
FILES = ('index.html', 'style.css', 'core-adapter.css', 'NOTICE.txt',
         'vendor/explain-core/src/contract.mjs', 'vendor/explain-core/visual.css',
         'vendor/explain-core/ecosystem.json', 'vendor/explain-core/mirror.mjs', 'vendor/explain-core/mirror.css', 'vendor/explain-core/visual-pmx.css', *(f'src/{m}.mjs' for m in MODULES))
ROUTE_PATHS = ["game/","chapitres/","exercices/","laboratoires/","outils/","actualites/","references/","game/interpretation/","game/comparison/","game/development/","chapitres/clinical-target/","chapitres/clinical-fit/","chapitres/clinical-split/","chapitres/clinical-roc/","chapitres/clinical-calibration/","chapitres/clinical-generalization/","chapitres/regression-lab/","chapitres/selection-module/","chapitres/ensemble-module/","chapitres/validation-module/","chapitres/calibration-audit/","chapitres/split-audit/","chapitres/pmx-bridges/","chapitres/neural-module/","chapitres/interpretation-course/","chapitres/importance-module/","chapitres/causal-module/","chapitres/causal-paths/","chapitres/symbolic-module/","chapitres/unsupervised-module/","chapitres/rmt-module/","outils/clinical-prediction/","outils/selection-module/","outils/ensemble-module/","outils/calibration-audit/","outils/split-audit/","outils/pmx-bridges/","outils/neural-module/","outils/importance-module/","outils/causal-module/","outils/causal-paths/","outils/symbolic-module/","outils/unsupervised-module/","outils/rmt-module/","laboratoires/clinical-prediction/","laboratoires/selection-module/","laboratoires/ensemble-module/","laboratoires/calibration-audit/","laboratoires/split-audit/","laboratoires/pmx-bridges/","laboratoires/neural-module/","laboratoires/importance-module/","laboratoires/causal-module/","laboratoires/causal-paths/","laboratoires/symbolic-module/","laboratoires/unsupervised-module/","laboratoires/rmt-module/","laboratoires/repeated-lab/","laboratoires/regression-lab/","laboratoires/validation-module/"]
PINS = {'vendor/explain-core/mirror.mjs': '66cdf8a1813002141e1e22ce695289f7293f365d', 'vendor/explain-core/mirror.css': '792664ce8903ddf4746a27e8cbc60e6700bd286d', 'vendor/explain-core/visual-pmx.css': '14f448f75be7075f67ea6fdcd75bff49c3b07aa3','vendor/explain-core/src/contract.mjs': '9f9d16baebb9a4d724e387c877819905f0fb695d',
        'vendor/explain-core/visual.css': '887a5709898130ba39c6b568658e225992c4a46d',
        'vendor/explain-core/ecosystem.json': 'cfe98d34bbb615309354e068ae270b039a592402'}


def git_blob(data):
    return hashlib.sha1(f'blob {len(data)}\0'.encode() + data).hexdigest()


def build(root, output):
    root, output = root.resolve(), output.resolve()
    if output.exists():
        raise ValueError('Output already exists; choose a fresh directory')
    paths = {root / name for name in FILES}
    for path in paths:
        if not path.is_file() or path.resolve() != path:
            raise ValueError(f'Missing runtime file or symlink: {path}')
    for name, sha in PINS.items():
        if git_blob((root / name).read_bytes()) != sha:
            raise ValueError(f'Core pin mismatch: {name}')
    for path in paths:
        if path.suffix == '.mjs':
            for href in re.findall(r'\bfrom\s*[\'"]([^\'"]+)[\'"]', path.read_text()):
                if not href.startswith('.') or (path.parent / href).resolve() not in paths:
                    raise ValueError(f'Unapproved import {href} in {path.name}')
    notice = (root / 'NOTICE.txt').read_text()
    if 'Required Notice: Copyright (c) 2026 Racym Berrah — https://github.com/rberrah/rberrah.github.io' not in notice or 'https://polyformproject.org/licenses/noncommercial/1.0.0' not in notice:
        raise ValueError('Missing PMx license notice')
    registry = json.loads((root / 'vendor/explain-core/ecosystem.json').read_text())
    if [row['key'] for row in registry] != ['overview', 'pmx', 'omics', 'stats', 'omics2pk', 'pgx', 'aih', 'bm']:
        raise ValueError('Ecosystem registry mismatch')
    output.mkdir(parents=True)
    try:
        for name in FILES:
            dest = output / name
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(root / name, dest)
        html = (root / 'index.html').read_text()
        html = html.replace('href="./', 'href="/aih/').replace('src="./', 'src="/aih/')
        for route in ROUTE_PATHS:
            dest = output / route / 'index.html'
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_text(html.replace('https://rberrah.github.io/aih/', 'https://rberrah.github.io/aih/' + route))
        (output / '.nojekyll').touch()
    except Exception:
        shutil.rmtree(output)
        raise
    return len(FILES) + len(ROUTE_PATHS) + 1


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    print(f'{build(Path(__file__).resolve().parents[1], args.output)} public runtime files; not deployed')
