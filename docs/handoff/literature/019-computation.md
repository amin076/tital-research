# Computational research and reproducibility

Each review covers the extracted main text and its available results, tables and limitations. Claims about performance derive from each paper. The transfer paragraphs propose local synthetic tests. No results were independently replicated.

## 369 · [Saha Roy et al. v2](https://arxiv.org/pdf/2601.06606v2)

Sections 2–4, Table 1 and Figures 1–2 describe one router and two generators producing interleaved plan and code cells, with local execution and JSON resumption. A 10–20 step demonstration takes about three minutes, with defaults of 30 steps and three retries. Retaining the last 10,000 characters and omitting earlier failed cells can remove original constraints or repeat mistakes. There is no controlled comparison against a single planner or independent evaluation of correctness.

Keep the permanent event history separate from the context budget. Pin the task, acceptance criteria, unresolved errors and references to outputs. Test interruption after a failed step with oversized output. Compare a truncated history with explicit checkpoints for duplicate execution, lost constraints, cost and final numerical agreement.

## 364 · [Kim et al. v1](https://arxiv.org/pdf/2506.19724v1)

Sections 2–5, Tables 1–3 and Figures 2–5 remove essential functions from four replicated Python projects. GPT-4o passes 35.3% with one missing function and 8.5% with two. Mean required tests rise from 6.08 to 8.69 and all must pass, confounding difficulty. Choosing a successful trial with perfect hindsight reaches 48.2% at five tries for one missing function. That ceiling assumes access to withheld truth. Reproducing a value within 5% does not validate mechanism.

In synthetic development tasks hide one or more intermediate transformations and numerical targets while fixing evaluation cases. Compare interactive repair to fixed retries under equal limits. Report executed, numerically correct, independently selected and best attainable outcomes separately, with held-out perturbations to detect accidental agreement.

## 355 · [Samuel et al. v1](https://arxiv.org/pdf/2604.01072v1)

Sections 3–6, Table 1 and Figures 2–4 compare repository isolation plus inferred dependencies with historical environments relying on declarations. Of 96 repositories with installation problems, 64 recovered. Of 443 notebooks, 59 ran without errors and 15 reproduced all cell outputs. Reporting those denominators separately matters. Static randomness indicators in 114 notebooks are potential causes, and text equality can also flag timestamps. The historical comparison changes several factors together.

Persist the runtime, declared and inferred dependencies, input versions and seeds. Test missing data, successful execution with wrong values, and identical numbers with changed timestamps. Compare exact artifacts, declared numerical tolerances and scientific decisions independently. Block downstream use of partial outputs after a required step fails.

## 385 · [Samuel et al. v1](https://arxiv.org/pdf/2605.13275v1)

Sections 3–6, Equations 1–7 and Tables 1–5 distinguish 26 static checks from optional execution probes. On 423 repositories the environment score differs across five outcomes (H = 96.89), yet correlates −0.014 with success. Composite readiness has binary AUC 0.536. The combined score reaches 0.993 using labels themselves to construct runtime proxies. For instance, installation failures receive full import credit despite no independent import test. None of the 26 individual associations survives false discovery control.

Test richly documented broken and poorly documented working fixtures. Version policy separately from immutable observations. Preserve unavailable probes as unknown, especially after an earlier failure. Prevent any documentation score from promoting a claim that lacks successful execution and independent numerical checks.

## 359 · [Xu et al. v3](https://arxiv.org/pdf/2605.30434v3)

Sections 3–7, Table 2, Figures 5–6 and Appendix C.7 trace 2,225 turns over 68 tasks. Gemini-3.1-Pro averages 48.45% in 117.82 steps per task versus Claude-4.6-Sonnet at 41.56% in 170.04. Cascading errors dominate the long-range failures. The reset study preserves messages while clearing runtime variables. It excludes five weak trajectories, chooses reset times from baseline performance and groups by baseline. Regression to the mean can therefore mimic a recovery effect.

Compare plain persistence, full resets and selective invalidation of descendants of a faulty result. Inject errors at prespecified turns, branch temporary assumptions without changing defaults, restart and join prior states by version. Measure propagation length, numerical agreement and redundant recomputation across independent trajectories.

## 360 · [Guo et al. v5](https://arxiv.org/pdf/2402.17453v5)

Sections 2–6, Tables 1–4 and Figures 3–6 combine retrieval, feedback-driven reranking and reuse of successful solutions. The 12-task development ablation reports average best ranks 2.08 with reranking, 2.58 without it and 3.41 without case reasoning. Over 18 deployment tasks GPT-4 builds runnable models in one pass 99.44% versus 60.56% with a random case. Tasks share a distribution. The retention step describes test predictions each iteration, creating a selection risk if those scores inform retention.

Keep a versioned case bank of assumptions, executable transformations, validated outcomes and negative results. Permit reranking only from development evidence. Compare no case, random case, nearest case and feedback reranking on held-out families. Track negative transfer and numerical validity alongside execution and cost.

## 371 · [Hewage and Meedeniya v2](https://arxiv.org/pdf/2202.10169v2)

Sections 2–5 and Tables 1–2 compare eight tools along seven lifecycle features and eight language or framework columns. The paper distinguishes experiment logging and registration in MLflow from lightweight references to data artifacts in DVC and pull-request reporting in CML. Its 2021 documentation snapshot and binary marks give no comparative failure rates, operating costs or evidence of correct propagation across versions.

Join data, code, configuration, model and assessment revisions in a run manifest. With synthetic inputs, change each dimension separately and verify that cached descendants are invalidated and unaffected branches retained. Compare an uninterrupted run and a restored one, including archived failures. Keep release authority independent of successful checks.

## 363 · [Zhang et al. v3](https://arxiv.org/pdf/2407.10499v3)

Sections 3–5, Tables 1–3 and Figures 4–10 evaluate 234 sequential Python tasks. End-to-end GPT-4o records 100% tool invocation and 97.2% execution, yet 74.1% numerical accuracy. Providing correct intermediate context increases the last metric to 81.7%. Oracle context gives stronger assistance than ordinary user correction. The model count differs between Section 4.1 and Table 3. Visual similarity may reward an unchanged layout despite a wrong value.

Record invocation, completion and validation independently. Replay failed trajectories with a single corrected upstream result to localize propagation, keeping assisted runs out of autonomous scores. Test equivalent Persian and English requests and check underlying chart data, units and labels independently of appearance.

## 386 · [Wu et al. v1](https://arxiv.org/html/2403.02528v1)

Sections 2–6 and Tables 1–5 pair a trained answer preference score with rewards for intermediate code and a regularizer. Human evaluators favor Daco-RL over supervised tuning 57.72% of the time. Against the latter, ChatGPT gives the complete system 58.49% wins versus 40.00% for the answer-only reward. The contribution heuristic favors printing, while necessary joins and cleaning score poorly. External InfiAgent-DA accuracy improves from 12.92 to 14.61, leaving considerable room for error.

Evaluate the effect of removing or perturbing a step on downstream numerical correctness. Include verbose output without computation, a necessary silent join and a misleading recommendation from valid descriptive statistics. Keep explanatory helpfulness separate from evidence validation and use only independently verified gains for learning.

## 357 · [Jing et al. v3](https://arxiv.org/pdf/2409.07703v3)

Sections 2–5 and Tables 2–7 distinguish answering 466 questions in 38 challenges from producing predictions on 74 competitions. AutoGen with GPT-4o reaches 34.12% question accuracy but 26.72% when averaging by challenge. Its modeling completion rate is 71.62%, with normalized performance 34.74 against GPT-4's 45.52 in Table 6. The abstract's best result needs that qualification. Clipping negative performance to zero hides the size of regressions. Human comparisons cover selected subsets.

Report both per-item and per-family accuracy, raw signed changes and task completion. Compare matched inputs with extra irrelevant tables or longer descriptions, keeping data and problem complexity fixed. Test ties between baseline and reference, where relative normalization is undefined.

## 358 · [Shu et al. v1](https://arxiv.org/pdf/2602.24288v1)

Sections 3–6 and Tables 2, 5–10 use matched instruction and prediction tasks. Training Qwen3-32B on procedural tasks alone raises classification adherence from 17.11 to 40.99 but lowers predictive classification from 30.71 to 22.38. Mixed training reaches 38.58 and 43.82 while forecasting without test covariates remains at zero. The adapted external DSBench score rises from 32.38 to 42.41. Identical predictions can arise from different procedures, and clipping negative R² hides failure severity.

Check execution traces against mandatory operations and score unseen outcomes separately. Include synthetic time series without future covariates and a wrong method that happens to fit familiar inputs. Preserve raw error, raw R², coverage and timeout counts. Compare mixed case retrieval to specialist banks under equal limits.

## 365 · [Alizadeh et al. v1](https://arxiv.org/pdf/2606.11447v1)

Sections 2–7, Figures 1–6 and Table 1 compare 221 reproduction tasks from 54 papers. Giving Claude Code the original PDF raises overall accuracy from 93.4% to 94.5% but reduces correct unavailable-data diagnoses from 100% to 63.3% on ten such tasks. For Codex the latter falls from 100% to 90%. The small negative subset, unequal repair instructions and selection of otherwise repeatable results limit generalization. Failing to recover metadata cannot exclude result memorization.

Freeze execution outputs before revealing claimed values. Include mismatched reported values and missing inputs, compare blinded versus visible claims and report false reproductions per unavailable case. Append alternative analyses separately and prohibit retroactive replacement of the declared primary analysis.

## 395 · [Siegel et al. v2](https://arxiv.org/pdf/2409.11363v2)

Tables 2–5 and Sections 4.1–4.7 use the same questions under three degrees of execution support. CORE-Agent with GPT-4o reaches 60.00%, 57.78% and 21.48% against AutoGPT at 35.56%, 37.78% and 6.67%. The first result differs from the 60.60% in Section 4.2. Training-set hard accuracy only improves from 26% to 31% at a $10 instead of $4 limit. All 90 packages are preselected for reproducibility and baseline replication counts differ.

Compare extraction, prepared execution and fresh setup for identical synthetic results. Measure wrong-file selections with plausible neighboring figures, repeated unchanged failures and cost per verified reproduction. Stop repeated identical repairs and retain the unresolved state. Include deliberately broken cases before judging refusal quality.

## 388 · [Ustyuzhanin and Carlens v1](https://arxiv.org/pdf/2312.05185v1)

Sections 1–3, Table 1 and Sections 6–9 distinguish submitting predictions from evaluating executable methods privately. In their 2022 sample, 158 of 210 competitions used major platforms. Of seven compared, only CodaLab and EvalAI are marked for both staged and private evaluation. These historical feature checks can miss undocumented support. Prize and conference filters limit coverage, and adoption is no measure of scientific quality.

Keep the synthetic development referee separate from data preparation. Key cached comparisons by dataset, split, method, budget and scoring version, as in the shared experiment approach discussed for OpenML. Change only the scoring protocol and verify that a ranking cannot silently reuse old scores. Record unknown capabilities separately from tested absences.

## 384 · [Wang et al. v4](https://arxiv.org/pdf/2510.18013v4)

Sections 2–3, Figure 2 and Sections 5–6 illustrate why error attribution needs replay. Compared with earlier labels, executing the failing and repaired notebooks changed 7 of 74 root-cause assignments. Of the final 111 pairs, 20 involve execution order and four replace restricted numeric inputs with synthetic data. The balanced Kaggle sample omits hardware failures and silent wrong outputs. Matching a crash with fewer rows establishes only that failure.

Version the observed, reproduced and repaired traces separately. Replay an interrupted synthetic study after shuffling completion order or duplicating a preprocessing step. Require the original failure location and diagnosis to be reproducible, then compare repaired numerical outputs to a clean run before promoting the correction.

## 383 · [Jiang et al. v2](https://arxiv.org/pdf/2602.02619v2)

Sections 4–7 and Tables 1–3 compare full fine-tuning on linked changes, temporal neighbors and isolated patches. GLM-4.6 trained on 239 linked sequences reaches 0.231 Toolathlon against 0.213 temporal, 0.120 isolated and 0.157 unadapted. The airline score falls from 0.620 to 0.597. Selection via the same model family, varying training volume and up to five linked changes constrain interpretation. Section 5 says Qwen3-8B while Table 2 labels the small model 4B.

Compare dependency-based retrieval of prior experiment, failure and correction against chronological and isolated memories with identical token budgets and fixed weights. Hide later outcomes until their step. Score recovery after interruption, regressions and tool calls separately. This retrieval experiment would test a new hypothesis, independent of their training result.

## 389 · [Acharya et al. v1](https://arxiv.org/pdf/2601.12607v1)

Sections 3–6 and Tables 1–2 describe six stateless specialists under a supervisor with indexed metadata and separate object storage. In 120 synthetic tests, 97.5% yielded timely non-refusal responses and 90% reported correct routing. On 2,786 external questions, completion reached 90.5% versus 61% correctness. Prompt reuse and self-reported tool selection weaken the routing audit. Session memory disappears on disconnect despite persistent objects. The index took about half their $1,500 monthly steady cost.

Compare direct dispatch with supervised routing on ambiguous synthetic requests. Derive calls from execution receipts. Disconnect between artifact write and index update, then verify resumed ownership, job identity and result integrity without resubmission. Track fixed index cost separately from per-run computation and verified answers.

## 392 · [Lei et al. v1](https://arxiv.org/pdf/2512.04324v1)

Sections 2–3 and Tables 3–10 score pipeline components with correct upstream inputs, then propagate actual dependency failures. English GPT-5 implementation falls from 61.98 isolated to 30.79 propagated. Evolution SR@8 reaches 20.00%. In the judge comparison, GPT-5 scores range from 53.72 to 71.57 despite high rank agreement. Section 3.2 cites 56.14 for analysis where Table 6 peaks at 49.49, so aggregate claims need explicit subset labels. Stable ordering alone cannot validate thresholds.

For synthetic evidence graphs, inject a wrong upstream measurement, then replay each descendant with oracle and observed inputs. Report first failing edge, affected conclusions, independent branches preserved and strict end-to-end success. Allow multiple valid methods with independently checked numerical anchors.

## 353 · [Jin et al. v2](https://arxiv.org/pdf/2602.07195v2)

Tables 1–5 and Sections 4.1–5.2 distinguish target scores from functional fidelity. Timestamp-based dependency rollback lowered apparent reproduction from 26% to 12% over 12,106 notebooks. On 8,210 selected failures, GPT-OSS-120b exceeded GPT-5.2 on recovered scores (44.9% versus 40.1%) but trailed on manually assessed functional equivalence (52.7% versus 71.5%). Offline splits differ, repairs saw targets and failing to reject a difference does not establish equivalence.

Archive exact dependency versions and keep repair candidates separate from original executions. Require preregistered equivalence margins, the original estimand and independent synthetic perturbations. Detect a changed estimator calibrated to match the old mean despite different subgroup effects. Record per-attempt cost including timeouts.

## 362 · [Jiang et al. v2](https://arxiv.org/html/2510.24339v2)

Algorithm 1, Section 4 and Tables 8–12 describe four analytical roles and a fifth auditing predictability, computability and stability. Adding that audit raised conditional model scores from 0.4748 to 0.7090 for online shopping and 0.2486 to 0.3010 for housing. Housing submission validity remained 0.8333. Sampling until five valid results biases quality comparisons across unequal effort. Table 11 still shows shopping gains from five to ten perturbations despite the claimed plateau.

Perturb plausible cleaning choices such as pooled versus grouped imputation on synthetic clustered data. Compare sign, subgroup error and prediction under a fixed attempt budget. Preserve invalid attempts and prevent an unstable preferred conclusion from passing on its mean alone.

## 352 · [Rahman et al. v1](https://arxiv.org/html/2608.10366v1)

Tables 2–4, Sections 5–6 and Limitations distinguish task state from analytical ability across 275 desktop tasks. With structured UI state, Claude-4.6-Sonnet achieves 63.86% single-stage versus 51.24% multistage success. Extending the 15-step limit to 50 moves the reported 24.54% baseline to 25.81%. Open models lacked structured observations and roughly 10% of tasks used a visual judge after deterministic checks, limiting comparisons.

On identical synthetic inputs compare structured tool results with raw logs. Track first divergence, successful corrections and cost per verified artifact under fixed action limits. Check output data mappings separately from plot appearance. Separate tool-state faults from faulty inference by replaying on prepared intermediate artifacts.

## 368 · [Huang et al. v2](https://arxiv.org/pdf/2605.00803v2)

Sections 3–5, Figures 4–7 and Limitations cover 85 claims from ten papers. Under the same Sonnet model, explicit four-stage orchestration wins 23.5%, ties 44.7% and loses 31.8% against a general coding agent. Its rigor difference gives p=0.038 one-sided and 0.076 two-sided. Even with outputs supplied, interpretation success spans 36–45%. Calibration used only 40 traces and the claims were selected for reproducibility.

Replay identical claims with raw procedures, executable artifacts and finished outputs. Deliberately match a published scalar on a wrong subset. Require cohort identity, protocol fidelity, uncertainty and a justified verdict before accepting the reproduction. Compare orchestration under equal resources and cluster errors by source paper.

## 387 · [Nam et al. v4](https://arxiv.org/pdf/2509.21825v4)

Sections 3–6 and Tables 1–5 evaluate generated file descriptions, progressive verification and backtracking. On KramaBench DS-STAR improves from 44.69 to 52.55 given relevant files. It still loses on archaeology to DA-Agent, 25.00 versus 41.67. Removing descriptions drops DABStep hard accuracy from 45.24 to 26.98. The verifier ablation also changes planning and judge preference for reports cannot establish claim truth.

Compare metadata-only, parsed file descriptions and oracle retrieval against synthetic mixed-format records with conflicting units. Measure complete supporting-set recall and answer accuracy conditional on perfect recall. Link claims to a subquestion, script and versioned inputs. On contradiction, invalidate descendants while preserving failed branches for replay.

## 377 · [Singh et al. v1](https://arxiv.org/html/2601.07966v1)

Sections 3–5 and 8–11 distinguish seven microservices from the orchestrator and two specialists pictured in Figure 8. The external XGBoost example reports R² of 0.956, while Figure 3 illustrates 35 optimization iterations after five initial samples. No matched manual comparison establishes cycle-time savings. Despite broader descriptions in Section 2, custom graph execution and direct HPC and laboratory integration are described as future work.

Record planned, configured and verified capabilities independently. Version the raw object, measurement unit, uncertainty, semantic field and transformation. Under fixed synthetic costs, compare recommendations from normalized versus raw tables. Require identical recommendations after equivalent unit changes and an explicit stop on missing dimensions.

## 398 · [Wu et al. v2](https://arxiv.org/pdf/2511.00802v2)

Sections 4–6 and Tables 1, 7, 11 and 15 separate executable variants from improvement. Across the balanced comparison, the two-role system failed 3 of 162 times versus 17 for direct prompting. On Scope-RL its median gain of 4.4% excludes nonpositive results. On multiclass doubly robust error, random search improved 83.6% versus 23.7% for the matched two-role setting. Section 6.8 concedes the selector can carry a degraded result forward by omitting the original baseline.

Always include the unchanged candidate. Freeze the target policy and test search on synthetic logs with known rewards, disjoint selection and confirmation samples, and matched evaluation counts. Preserve regressions and flag undefined relative changes at a zero baseline. Verify that when every proposed change worsens error the prior method survives.

