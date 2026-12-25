# Additional reviews on autonomous research workflows

Each card covers the main text of the linked version. Findings are reported by the authors unless specified. Proposed tests refer to synthetic development cases.

## 83 · [Li et al. — MLR-Copilot v3](https://arxiv.org/html/2408.14033v3)

Sections 2–3 divide work between a trained ideation agent and a prototype-adapting execution agent. In Table 2 manual reproducibility ratings tie ResearchAgent at 3.9 despite higher feasibility. Table 4 defines success as at least 10% improvement over the prototype. Across five tasks with eight human-assisted trials each, average success reaches 50% with Claude-3.7 and 40% with GPT-4. The one-pass baseline fails execution, so the comparison mixes runtime repair with scientific improvement. Section 7 identifies limited feedback to ideation.

**Decision.** Test distinct recovery paths for implementation faults and valid null results. The former should preserve the hypothesis. The latter may create a linked revision while retaining the failed prediction and original metric.

## 68 · [Ni et al. — Personalized auto-research v1](https://arxiv.org/html/2608.14881v1)

Table 1 distinguishes autonomy from personalization. Equations 3–4 and Algorithm 1 condition retrieval and hypothesis ranking on prior work, methods and constraints, with optional feedback persisted between runs. Section 5 proposes comparing different profiles against a generic planner on the same question with histories frozen before a target paper. Historical similarity tests whether context affects behavior. The quality of untried alternatives remains unknown. This is a proposal with no measured uplift.

**Decision.** Persist explicit project constraints separately from scientific evidence. Change synthetic compute budgets and prior failures while holding data fixed. Feasible experiment ordering should adapt, while support labels and acceptance thresholds remain invariant. Verify that independent project histories stay isolated.

## 84 · [Ma et al. — TREX v2](https://arxiv.org/html/2604.14116v2)

Section 3.3 and Equation 2 condition experiment selection on ancestry, sibling trials and significant gains or failures. Table 4 shows 76 successful data pipeline refinements from 91 attempts with Gemini 3 Pro but only 16 improvements. For the Qwen backend, 86 of 117 succeed and nine improve. Section 5.3 compares tree search with greedy and sequential expansion on only two tasks. Taking the best iteration and best parallel variant raises selection bias.

**Decision.** Store attempts, executable runs and validated gains as separate counts. Compare ancestry-only planning against access to sibling failures on synthetic search trees. Keep all unsuccessful variants and score a selected branch once on independent data.

## 51 · [Xia et al. — AI Urban Scientist v1](https://arxiv.org/html/2512.07849v1)

Figures 2–6 connect ideation, criticism, data search and analysis through hypotheses, reviews, dataset descriptions, code and simulation. CAMP represents context, two variables, a mechanism and a measurable pattern. The preliminary results show a generic reviewer rejecting a paper that the domain critic ranks Tier 1. Calibration by venue impact factor may favor publication prestige. The electricity-access example supplies a seven-stage replication plan. The discussion acknowledges missing quantitative benchmarks, so reproduction success remains unclear.

**Decision.** Mutate one hypothesis component at a time and require a distinguishing observable prediction. Reject dataset matches with incompatible periods, units or granularity. Test venue-label swaps for evidence-rating bias. Preserve the difference between a protocol, simulated result and empirical finding.

## 67 · [Liu et al. — CLEAR v1](https://arxiv.org/abs/2611.06263v1)

[Version inferred from matching 4 November 2026 metadata](https://pith.science/paper/2611.06263). Sections 3.1–3.4 pair source-linked requirements with a readable summary. Agents repair only failed components and resume queued stages. In Tables 4–5 removing the specification step on the same Opus/Sonnet pair drops PaperBench from 29.87 to 24.14 and raises mean tokens from 564,337 to 841,619. Table 1 uses different backbones despite a same-family claim in §5.1. Repeated validation gains in Table 3 give weak evidence for generalization.

**Decision.** Attach exact source spans and explicit inference flags to experiment requirements. Interrupt synthetic workflows after a unit change. Resume only affected dependencies and measure stale outputs, redundant calls and held-out score against a full replay.

## 74 · [Huang — Grounded autonomous research v1](https://arxiv.org/abs/2607.02329v1)

[Version inferred from matching 2 July 2026 metadata](https://pith.science/paper/2607.02329). Forty-seven sessions share disk artifacts. In §4 the no-pilot run retains the reference 0.176 but fails to compare its own 0.066 across four review cycles. In §3.2 and Figure 3 explicit comparison retracts a confident result 2.44 times the reference. A denser mesh exposes 70% deviation after apparent agreement within 10%. A subsequent note questions the anchor itself. This single case needed three human knowledge edits and lacks repeat-trial variance.

**Decision.** Require each numerical replication to store units, signed discrepancy and convergence checks. Use an intentionally biased reference and an independent control to test whether failed convergence triggers investigation of both the implementation and reference, preserving uncertainty through report generation.

## 79 · [Nam et al. — ScientistTwo v1](https://arxiv.org/html/2609.19644v1)

Sections 3.2–3.6 combine subset screening, evolution from failed and successful traces, full-benchmark ablations and experiments prompted by reviewers. Table 3 reports 86 completions in 107 attempts. Table 4's mean 25.2% gain covers successful cases, with a 7.7% median. Across 49 ICML cases in Table 5 the second rebuttal raises the internal reviewer's acceptance from 79.6% to 93.9%, while held-out acceptance falls from 73.5% to 69.4%. These are automated judgments. Table 7 separates reproducibility from fidelity of the written method.

**Decision.** Require a reviewer objection to predict an observable difference between hypotheses before scheduling a supplementary run. Preserve failed branches and report transfer on untouched tasks, including objectives lost through early screening.

## 77 · [Ju — Goal-persistent coding agents v1](https://arxiv.org/abs/2609.31980v1)

[Version inferred from the 25 September 2026 submission](https://arxiv-troller.com/paper/3315958/). Sections 3–4 use an executable goal, profiler observations, a correctness oracle and durable logs of discarded trials. Table 1 rejects the faster 260.313 ms variant on rounding errors and retains 267.829 ms. The independent handoff rerun reaches 207.299 ms but misses the 200 ms target. Section 5 exposes an additional issue. Tests covered at most 64 neighbors, while an optimized branch starting at 256 could fail on dense inputs. Unequal budgets limit causal comparisons.

**Decision.** For any retrieval optimization, enumerate new cutoff branches and test both sides with dense ties, near-threshold records and empty results against exhaustive search. Preserve the earlier validated checkpoint when a speedup violates membership.

## 76 · [Prystawski et al. — auto-psych v1](https://arxiv.org/abs/2606.26460v1)

[Version inferred from the 24 June 2026 date and original title before December revision](https://zga-arxiv.unionpdf.com/abs/2606.26460). In §3.3 an outer loop selects stimuli by expected information gain over a registry. An inner loop uses posterior predictive discrepancies to propose new models. Figure 2 tests four omitted seeds and four atypical generators, five replicates each. Appendix B reports less reliable recovery without inner critique. Table 1 gives pooled RMSE 0.131 versus 0.149 for the best seed. Different mechanisms yield similar predictions, and Appendix C refits parameters on other runs.

**Decision.** Hide the generating family, vary its complexity and compare active designs against random choices at fixed budget. Measure frozen prediction error separately from mechanism identification and require abstention on equivalent alternatives.

## 168 · [Liu et al. — VeriCite v1](https://arxiv.org/abs/2611.38957v1)

[Version inferred from 28 November 2026 submission metadata](https://mlsanity.com/paper/2611.38957/). Sections 3–4 pair citation sentences with supplied evidence, distinguishing nine distortion types from correct citations. Table 3 shows Qwen-3.5 at 60.08 macro-F1 for ten classes and 95.38 after collapsing the same predictions into two. In §5.4 partial support reaches only 0.19–0.43 F1. Table 2 includes just 25 such examples among 1,453. Controlled edits to predominantly ML material and supplied evidence leave field performance and retrieval untested.

**Decision.** Compare judgments on gold and retrieved passages. Test scope expansion, invented restrictions and unsupported clauses separately from numeric edits. Keep the original claim alongside proposed corrections and measure macro-F1 and per-class confusion.

## 172 · [Abu Ahmad et al. — SciFactCheck v2](https://arxiv.org/abs/2606.21359v2)

[Version inferred from the revised question-form title and abstract](https://pith.science/paper/2606.21359). The transcription retains the initial 19 June date. [August revision](https://www.alphaxiv.org/abs/2606.21359) differs from the [declarative v1 title](https://fugumt.com/fugumt/paper_check/2606.21359v1_enmode). Across 2,500 prompts, Table 3 reports median OpenFActScore 0.632 for scientific variants versus 0.667 general. Table 2 shows an exception on another metric, with OpenScholar VeriScore 0.629 versus 0.604 for its base. Section 6.1 finds human agreement with web-backed verification of only κ=0.27 despite shared snippets. Training recipes differ.

**Decision.** For any candidate learning update, replay fixed synthetic claims against independent evidence. Score reference identity, actual support, certainty and abstentions separately. Reject gains confined to assertive wording.

## 178 · [Mouhoub — Islamic large language models v1](https://arxiv.org/abs/2606.16629v1)

[Version inferred from the v1 record](https://arxiv.deeppaper.ai/papers/2606.16629v1) and [15 June 2026 submission](https://mlsanity.com/paper/2606.16629/). This survey compares multiple-choice recall with structured intermediate judgments, exact lookup and deterministic computation. Sections 7–9 and Tables 5–6 distinguish inaccurate source locations, unsupported interpretation and mixing incompatible assumptions. Section 11 advocates localizing errors to individual spans. The draft explicitly awaits bibliographic audit and provides no controlled performance gain from its proposed architecture.

**Decision.** Store primary observations separately from interpretations. Use synthetic studies reaching opposed conclusions under different inclusion criteria, then paraphrase queries across languages. Recover both original spans, state each assumption and detect any unwarranted claim of consensus.

## 65 · [Guo et al. — WARA v1](https://arxiv.org/html/2608.14573v1)

Section II-E freezes the problem, mathematical formulation, algorithm and verified outputs. Table II routes defects to responsible stages under bounded retries. On ten paired topics Table IV reports mean manuscript scores 68.5 versus 37.4 for one-shot generation, compared with 81.4 for separate accepted papers. One-shot evidence scores zero because the baseline lacks execution. A single model scores manuscript PDFs, limiting conclusions about experimental validity and the specific contribution of repair.

**Decision.** Use synthetic code that silently substitutes a proxy solver or swaps plot labels while keeping plausible curves. Require traces matching the approved computation and exact table rows for each reported figure. Check repair provenance and invalidate dependent claims on upstream revision.

## 142 · [Liang et al. — Puzzles to paradigms v1](https://arxiv.org/html/2611.09917v1)

Section 2 distinguishes workflow stage from scientific context. The same retrieval operation may support an established protocol, a disputed finding or an exploratory analogy. Table 1 and §§3–4 compare failure risks. SchNovel illustrates sensitivity to order and affiliation. CLAIMCHECK illustrates difficulty locating the claim a criticism challenges. This selective survey codes reported designs, leaves empirical validation of its framework open and acknowledges transitions between contexts.

**Decision.** Record the research question and current evidential dispute independently of execution stage. Introduce a contradictory minority observation mid-run and permute source prestige and presentation order. Check retention of disagreement, exact target claim, pending falsification test and the original protocol after resume.

## 88 · [Abueidda et al. — Physics-audited agentic discovery v2](https://arxiv.org/pdf/2607.07379v2)

Sections 3.2–3.3 freeze physical constraints before search and retain reusable edits reproducing at least half a gain. In Tables 5–6 similar mean errors (0.002629 versus 0.002724) mask a causality failure 12.62 times tolerance in the unaudited search. Conversely, a zero predictor passes five checks in §5. Table 9 associates access to earlier lessons with about 38% lower error at two levels, each a single search using validation feedback. Isolated edits were rescored without a fresh physics audit.

**Decision.** Independently audit each proposed memory update on unseen families, repeating matched runs with and without the lesson. Change future evidence after the cutoff and require identical earlier predictions. Include trivial constant-output controls to check the power of each constraint.

## 86 · [Cunha Jr et al. — AI in mechanical engineering v1](https://arxiv.org/html/2610.33105v1)

Sections 5–7 contrast statistically stable prediction with identification of hidden parameters from sparse measurements. The authors propose constraining candidate mechanisms with physical laws, fitting residuals and combining simulations at different fidelity. Section 11 distinguishes measurement variability from uncertainty about model structure and warns about changing operating regimes. This round-table synthesis generated no dataset or controlled comparison. Its proposed efficiency and robustness gains require evaluation.

**Decision.** Generate paired mechanisms yielding indistinguishable observations in one regime and distinct ones elsewhere. Compare unconstrained fitting against residual correction on a known baseline. Track interval coverage under noise and regime shift separately and measure when selecting another observation resolves structural ambiguity.
