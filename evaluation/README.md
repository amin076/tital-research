# Tital evidence-retention evaluation

The [scientific-engine development checkpoint](../docs/scientific-engine-results-2026-12-22.md) records the later structural controls, two failed fresh acceptance attempts and current engineering receipts. The initial round described below remains preserved; its aggregate gate is not the acceptance outcome for the newer scientific engine.

This benchmark executes Tital's **actual free/local profile** with synthetic source packets. The application still plans its two searches, chooses sources, trims documents, extracts quotes, proposes findings, performs its conservative local verification, saves checkpoints and creates a report. Only search and document-fetch I/O are replaced with fixed synthetic packets.

The benchmark measures **retention of source text**, not scientific correctness. A quote can be faithfully copied from a false, dependent, superseded or irrelevant source. Exact source anchoring does not establish entailment, independent replication, causality, correct calculations or truth.

## Reproduce a run

Use Node 24 and the repository's locked dependencies. No provider key or cloud service is needed.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
node evaluation/run.mjs --repo . --dataset evaluation/fixtures/development.json.gz --out /tmp/tital-development
node evaluation/run.mjs --repo . --dataset evaluation/fixtures/holdout.json.gz --out /tmp/tital-holdout
```

Output directories must not already exist. Each run records a source inventory, source hashes, evaluator-bundle hash, dataset hash, blinded input, raw selections, actual findings, persistent research state and question-level scores. Dataset hashes refer to decompressed JSON bytes, so compression does not change the evaluated identity.

To make a paired comparison, run the same evaluator against two repository checkouts and the same dataset, then:

```sh
node evaluation/compare.mjs --before /tmp/tital-before/scores.json --after /tmp/tital-after/scores.json --out /tmp/tital-comparison.json
```

The initial baseline is upstream commit `686824a120957d7c3085f058a98c11e79598657c`. All 121 tracked files were independently matched to its Git tree `39cddf1729c590f64b162c2dbd60ba5dfc451714` before execution. Existing recovery checkouts were preserved.

## Isolation and budgets

The evaluator removes provider and cloud environment variables. The worker disables fetch, HTTP and socket connections, creates `webAdapter('free', {})`, and rejects every provider role except synthetic search and fetch. Gold annotations, family labels, dependency-cluster identifiers and declared provenance-group labels are absent from the worker input. Source text may naturally discuss provenance, limitations or corrections; those statements remain untrusted evidence.

Both arms use one cycle per question, the existing three-source selection cap, the same 18,000-character document-selection ceiling, and at most two 480-character excerpts per source. These are equal ceilings, not an assertion of identical selected text lengths. There are zero paid model calls; local timings include filesystem checkpoints and are not a controlled speed comparison.

## Questions and split

The initial set contains 72 synthetic questions in six document-challenge families: claim scope, shared provenance, opposing evidence, causal alternatives, memory revision, and successful execution of the wrong problem. Each split contains 36 questions, with entire scenario/template groups kept together. Different parameterizations of one scenario share a dependency-cluster identifier and are not treated as independent replications.

The family names describe the evidence that must survive retrieval. They **do not** mean that the full scientific capability named by that family was tested. In particular, exposing a correction does not prove that durable memory was corrected, and exposing a common source does not prove independence was correctly adjudicated.

Development and holdout packets were authored by separate collaborating agents, with only abstract scenario/layout collision checks shared. This is procedural separation within one workspace, not independent human validation or a security boundary. Implementation did not access holdout questions or answers before the candidate and scorer freeze. Once released in this repository, the initial holdout becomes a public regression set. Future tuning requires a new independent holdout for any new generalization claim.

## Metrics and interpretation

The primary score is the mean, across questions, of the fraction of required non-support source spans preserved in stored evidence. These spans include qualifications, scope restrictions, alternative explanations, source lineage and revisions. Supporting spans are scored separately to detect displacement of useful core evidence. Additional outputs measure retention in the selected document passages and in citations attached to final proposed findings. Citation retention requires the entire citation quote to be anchored in its named source; it does not mean the proposed finding text itself states or correctly interprets the qualification.

Required spans must occur in the registered original source. A matching string from another document receives no credit. These are preselected source occurrences, not an exhaustive catalogue of every useful caution: a semantically useful alternative quote can be unscored, and a copied fact retained in another source does not repair a miss at its required source. All failed or incomplete assigned questions remain in the evidence-retention denominator and receive zero. Empty-output source precision is undefined, not 100%. Exact normalized claim texts within a question are counted once in the supplementary text-uniqueness count; this is not semantic claim deduplication. Non-INSUFFICIENT verdicts are recorded as unexpected in local mode, not described as verified facts.

Question-level paired differences are primary. The comparison also reports a descriptive 95% percentile bootstrap interval over declared scenario/template clusters, using 4,000 fixed-seed resamples. Quotes and repeated examples are not independent bootstrap units. These synthetic intervals do not establish validity on real research tasks.

The local profile deliberately leaves every proposed finding at `INSUFFICIENT`, pending human verification. Its absence of verified answers is recorded, not rewarded as intelligent abstention. Scientific truth, semantic entailment, causal discrimination, automatic memory correction, method fidelity, live search quality and all model reasoning (including the optional local-neural mode) remain **UNMEASURED** in this run.

## Decision and limitations

Before opening holdout, the acceptance thresholds require at least a 0.10 absolute gain in qualification retention, no more than a 0.05 absolute drop in supporting-span recall, perfect anchoring of produced excerpts, no new incomplete questions, no budget violation, zero provider charges and no newly promoted verified local finding. Existing functional tests must have no failures; unavailable emulator checks remain explicitly skipped.

The initial source-selection heuristic uses surface cues and bounded context. Its choices remain fallible and language-dependent. It can preserve a misleading disclaimer, miss an implicit qualification or omit a useful result when the evidence budget is tight. The runtime still stores full source snapshots for review. No deployment or paid-model execution follows from a passing offline benchmark.

## Recorded first round

See [the dated result and decision record](results/2026-12-22/README.md). The aggregate gate passed, while a material opposing-evidence regression keeps production promotion on hold. Final artifacts preserve the failed first development iteration as well as the frozen second candidate.
