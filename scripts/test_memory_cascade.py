"""Check every ordered four-node dependence graph with one edited claim.

Python determines reachability from the edge list. Node runs the real memory
writer, restore, approval, invalidation and read paths. All input is synthetic.
"""
from itertools import combinations
import json
from pathlib import Path
import subprocess
import unittest

ROOT = Path(__file__).resolve().parents[1]
PROGRAM = """
import {readFileSync} from 'node:fs';
import {sha256} from './evaluation/identity.mjs';
import {observeRunSources,recordMemory,reviewMemory,reviseMemory,inspectMemoryVersion,
        memoryEligibility,recallMemory,validateMemory} from './src/director/memory.mjs';
const content='Four counters measured in the synthetic chamber.';
const snapshot={id:'gauge',url:'https://chamber.example.org/readings',publishDate:'2026-01-01',
  content,sha256:sha256(content)};
const operator={actor:'synthetic operator',reason:'Check the exact version'};
const approve=(c,r)=>reviewMemory(c,{...operator,decision:'APPROVE',nodeId:r.nodeId,
  expectedVersion:r.version,writeReceipt:r.writeReceipt},r.version===1?1000:4000);
const output=[];
for(const edges of JSON.parse(readFileSync(0,'utf8'))){
  const topic={knowledge:[],lessons:[],hypotheses:[]};
  const sourceRefs=observeRunSources(topic,{id:'setup',research:{snapshots:[snapshot]}},500).sources;
  const rows=[];
  for(let i=0;i<4;i++){
    const dependsOn=edges.filter(([,to])=>to===i).map(([from])=>rows[from].nodeId);
    const row=recordMemory(topic,{kind:'claim',text:'Counter '+i,verdict:'SUPPORTED',
      sourceRefs,dependsOn,eventId:'base-'+i},750);
    rows.push(row);approve(topic,row);
  }
  const index=id=>rows.findIndex(r=>r.nodeId===id);
  for(const [i,row] of rows.entries()){
    const c=structuredClone(topic);
    const before=c.scientificMemory.nodes[i].versions[0];
    const input={...operator,nodeId:row.nodeId,expectedVersion:1,text:'Counter '+i+' in dry air only',
      verdict:'SUPPORTED',sourceRefs,dependsOn:before.dependsOn,eventId:'amendment'};
    const replacement=reviseMemory(c,input,2000);
    const restored=JSON.parse(JSON.stringify(c));
    validateMemory(restored);
    const eligible=()=>rows.map(r=>memoryEligibility(restored,r.nodeId).eligible);
    const original=JSON.stringify(restored);
    const replay=reviseMemory(restored,input,3000);
    const stable=replay.replayed&&JSON.stringify(restored)===original;
    const old=inspectMemoryVersion(restored,row);
    const changed=restored.scientificMemory.nodes.map(n=>n.currentVersion);
    const pending=eligible();
    approve(restored,replacement);
    const live=recallMemory(restored,'Counter').claims.map(r=>index(r.nodeId)).sort();
    output.push({stable,changed,pending,live,eligible:eligible(),targets:old.dependents.items.map(r=>index(r.nodeId)).sort()});
  }
}
process.stdout.write(JSON.stringify(output));
"""


class MemoryCascade(unittest.TestCase):
    def test_all_ordered_graphs(self):
        edges = list(combinations(range(4), 2))
        graphs = [[edge for i, edge in enumerate(edges) if mask & (1 << i)]
                  for mask in range(1 << len(edges))]
        run = subprocess.run(["node", "--input-type=module", "-e", PROGRAM],
                             input=json.dumps(graphs), text=True, capture_output=True,
                             cwd=ROOT, timeout=120, check=True)
        results = json.loads(run.stdout)
        self.assertEqual(len(results), 256)
        for i, graph in enumerate(graphs):
            for source in range(4):
                with self.subTest(edges=graph, amended=source):
                    reached = {source}
                    for parent, child in sorted(graph):
                        if parent in reached:
                            reached.add(child)
                    children = reached - {source}
                    expected = {
                        "stable": True, "targets": sorted(children),
                        "changed": [1 + int(k in reached) for k in range(4)],
                        "pending": [k not in reached for k in range(4)],
                        "eligible": [k not in children for k in range(4)],
                        "live": sorted(set(range(4)) - children),
                    }
                    self.assertEqual(results[4*i + source], expected)
