# Learning, autonomy and experimental checks in materials research

These records cover the extracted main text and available tables. Numbers refer to the authors’ reports except where a calculation or interpretation is identified. The second paragraph proposes a development test for Tital using synthetic evidence. Illustrative demonstrations and literature reviews carry different weight from independent comparisons.

## 698 · [Ahn et al. v1](https://arxiv.org/pdf/2604.13699v1)

MIND (§2, Figures 1–3) converts a claim to a separate validated specification per trial, records failures independently, runs a simulator and uses debate or voting to decide whether to refine. Section 3 reports 21 correct judgments among 28 binary claims. Eight successes involved refinement. Missing are the total refined count, a fixed-budget single-pass comparison and separate results by discussion strategy. The 26 scientists rated presented outputs. Agreement on one simulator supplies no independent replication.

Freeze the original prediction and record every revision as a linked claim. Compare one pass, repeated simulation without debate and deliberation at equal budgets. Count failed specifications, reversals of initially correct answers and cases where the revised question becomes easier.

## 690 · [Shao et al. v1](https://arxiv.org/pdf/2612.19557v1)

Sections 2–4 pair language planning with tools that carry intermediate artifacts between jobs. A coordinate discrepancy in §3.1 required checking solver output against the planned path. In Figure 4b the last two completed mesh sizes give 128.5 and 131.4 W m⁻¹ K⁻¹, within the chosen 5% tolerance. A finer run timed out. The authors also corrected an invalid convergence check on fixed variables. Three workflows demonstrate traceability with researcher input, leaving autonomous reliability unmeasured.

Inject conflicting metadata, a fixed variable and an interrupted refinement into a synthetic solver chain. Require a recorded discrepancy, a check scoped to free variables and an explicit last completed resolution. Replay after interruption must reuse valid artifacts and retry only pending calculations.

## 669 · [Yang et al. v1](https://arxiv.org/pdf/2511.10673v1)

Sections 2–3 distinguish extracting known fields from predicting unseen ones. Figure 2 reports 94.7% extraction accuracy for Qwen3-32B. In Figure 4 the fine-tuned models match GPT-4o’s reported median on a substitute evaluation set. One scoring component almost perfectly repeats input data and the labels are imbalanced. The stated split of 4,990 and 1,039 implies about 82.8% and 17.2% by my calculation, differing from the stated 85/15 split. The comparison cannot establish model equivalence.

Audit split sizes and prohibit credit for fields already supplied to a predictor. Benchmark copying and majority prediction alongside a learned model, report rare-class recall and compare model versions on identical unseen records. Score evidence extraction separately.

## 689 · [Pauloski et al. v1](https://arxiv.org/pdf/2510.13081v1)

Figure 1 distinguishes MOFA’s five computational stages, including recurrent retraining, from the human work around them. Figure 2 proposes six phases plus exploration, planning and enforcement across the phases. The paper discusses asynchronous cooperation, resource availability, recovery and provenance. Its forecast of full autonomy within five to ten years is a prediction. It reports no controlled end-to-end success comparison against a simpler coordinator.

Make the roles independently testable without requiring nine model instances. Compare a sequential queue with concurrent independent tasks under one budget. Drop a worker, duplicate one result and delay another across a checkpoint. Measure lost observations, duplicate spend, time to a verified decision and whether pending work resumes correctly.

## 688 · [Zhuang and Barati Farimani v1](https://arxiv.org/pdf/2602.11123v1)

Methods and Figures 2–4 describe deduplicating records from batches of five out of 100 retrieved segments, then deriving an 800 K screening cutoff. Despite Table 2’s contrast with narrower retrieval, the evidence still depends on top-k selection. The predictor has held-out RMSE around 247 K and R² of 0.68. Table 3 summarizes predictions and a separate stability screen. That screen cannot independently verify temperatures. Methods also allow model-estimated labels, complicating provenance.

Split synthetic papers into overlapping passages and alter ranking while holding the underlying distribution fixed. Compare unique-source recall and stability of the inferred cutoff. Track measured, computed and guessed labels independently. Keep model-generated labels out of verification and seek direct evidence near disputed cutoffs.

## 667 · [Zhou et al. v3](https://arxiv.org/pdf/2506.05616v3)

MAPPS (§§2.1–2.5) combines a workflow planner, code generator with runtime feedback and mediator that solicits scientist input. Table 1 shows 24.9% stable, unique and novel candidates versus 4.92% for FlowLLM. Table 5 is a separate autonomy test. Without expert intuition all three tested models yielded 0% valid plans across three tasks. With guidance o3-mini reached 60%, 60% and 100%. Plan executability, candidate quality and independent discovery have different denominators.

Record where each constraint came from and when expert input was supplied. Compare fixed procedures, generated plans using stored validated constraints and unassisted planning. Score runnable plans, factual validity, corrective interventions and unnecessary steps on the same unseen tasks.

## 672 · [Zhang et al. v1](https://arxiv.org/pdf/2409.00135v1)

Algorithm 1 includes human tool verification. Section 3.4 uses BM25 to shortlist entries and Contriever to narrow the result to three. Table 1 mixes 2,005 generated examples with papers, datasets and other records. Table 3 gives GPT-4 MaScQA accuracy of 58.46% alone and 79.07% with HoneyComb. Table 4 lists 61.38% without retrieval. Section 4.2 reports topic-specific regressions for GPT-3.5. These benchmark comparisons do not isolate a general discovery gain.

Measure whether the needed source survives the initial lexical shortlist and whether reranking preserves competing evidence. Compare sequential retrieval with the union of lexical and semantic candidates at equal final capacity. Exclude generated examples from corroboration and log tool-only, knowledge-only and combined outcomes against a single frozen baseline.

## 664 · [Spurgeon et al. v1](https://arxiv.org/pdf/2605.00639v1)

The proxy problem and Figures 1–2 contrast ranking individual components against assessing performance of an integrated system. The authors illustrate this with theoretical specific capacity gains of five to ten times versus roughly twofold gains after integration. Their four proposals address multiple outcomes, causal assumptions, interoperable interfaces and feedback from the intended setting. This workshop perspective does not isolate deployment effects experimentally. Market share is sensitive to other factors.

Build a synthetic case where improving an early proxy reduces the final objective. Require explicit links from each proxy to the desired outcome, uncertainty on those links and tests under a held-out change of scale. Compare rankings before and after final constraints are included.

## 660 · [Chang et al. v1](https://arxiv.org/pdf/2304.07445v1)

Sections 3–5 separate an event stream for experiment requests and observations from an optimizer updating competing objectives. Figure 2 plots 41 completed experiments from an allocation of 15 exploratory points and nine batches of three. The authors stopped after progress slowed and caution that a fixed exploration stage can miss regions. The target was predetermined. Clustering of late evaluations lacks a matched random-search comparison and cannot establish global optimality.

Track requested, completed and canceled runs independently in durable state. Use a two-objective synthetic surface with a remote optimum. Compare front-loaded exploration, interleaved exploration and random sampling at equal cost. Check that a checkpoint inside a partial batch does not turn an absent observation into a score.

## 655 · [Annevelink et al. v4](https://arxiv.org/pdf/2011.04426v4)

Sections 2–3 distinguish a model that chooses the next evaluation from cheaper models of individual steps. AutoMat reports search accelerations of 3× and 15× in two examples. Its approximately 13,000× projection combines components at different stages of development, estimated human time and assumptions about surrogate cost. The demonstrated workflows have fixed paths. Automatic escalation by uncertainty remains planned. A sensitivity discovered downstream required a new input from an earlier calculation.

Record which steps actually ran and which were estimated. In a synthetic multistage task, vary one omitted input to test whether the final decision changes. Compare fixed and adaptive fidelity at equal total cost, charging training and failed evaluations. Report time per evaluation separately from evaluations needed.

## 653 · [Nair and Foppa v1](https://arxiv.org/pdf/2601.05946v1)

Section III and Table III distinguish discovery yield, prediction error and reliable uncertainty. Figure 3b cites 12 qualifying cases in 30 iterations despite overconfidence. Figure 3a shows that ranking acquisition methods on historical data can miss a prospective advantage. Algorithm 2 proposes filtering by feasibility, information and representativeness before selecting diverse batches. This perspective produces no new data. Filtering by density could itself remove rare decisive cases.

Cross selection strategy with biased starting samples and an independently generated target distribution. Compare uncertainty-only, diverse batches, uniform selection and a fixed informed heuristic at equal cost. Track recovery of rare disconfirmations, calibration and verified discoveries separately. Log exclusions before claiming the pool is exhausted.

## 674 · [Adams et al. v1](https://arxiv.org/pdf/2601.11775v1)

Sections II–III sample 20 diffraction records from 237, four per class. Despite the measured quantum kernel’s lower complexity (20.27 versus 36.85 for cosine in Table I), cosine performs best on the original labels. The quantum kernel beats the radial basis comparator around 10–15 training examples but loses below 10. Figure 5’s engineered labels deliberately disadvantage cosine. Neither those labels nor the supervised proxy establish closed-loop sample efficiency.

Compare a new retrieval metric to cosine and lexical scoring over multiple memory sizes. Generate one task where magnitude matters and one where normalization should help. Report adversarial stress results separately and test the resulting downstream evidence decisions under a fixed sampling budget.

## 679 · [Hu et al. v2](https://arxiv.org/pdf/2411.16416v2)

Figure 1 and Algorithm 1 use a bounded tree of expressions with a history per branch, numerical fitting, critique and subsequent explanation. Methods fix the variables and operations and supply one reference per task. Figure 2’s best trajectory goes from 0.254 to 0.159. Table I reports mean test R² of 0.94 versus 0.73 for Young’s modulus, including one DeepSeek run at 0.36. Table II compares three selected predictions with simulations. These checks leave autonomous variable discovery and mechanistic truth open.

Test expression search on held-out interaction families. Archive invalid and discarded branches with reasons. Compare unguided, prior-guided and feedback-guided search at equal evaluation counts. Withhold one relevant variable from the supplied reference and require evidence before accepting a proposed mechanism.

## 687 · [Hao et al. v1](https://arxiv.org/pdf/2502.18127v1)

Sections I.2–I.6 and III trace 1,338 extracted entries into derived descriptors and conditional generation. Figure 5 reports Cu distribution distance 0.41 versus 0.48 for GAN and 0.60 for GAN with extra inputs. In Table 1 both selected candidates have errors below 8% yet miss the 0.6 reduced-temperature cutoff (0.590 and 0.576). Both clear the alternate 0.4 criterion. This satisfies the stated OR rule. Two tests cannot demonstrate repeated improvement from feedback.

Evaluate synthetic predictions with the original logical operator, per-criterion failures and uncertainty near thresholds. A small aggregate error must never overwrite a failed component. Track dependencies among derived indicators so multiple calculations from the same three observations cannot inflate confidence.

## 693 · [Abhyankar et al. v2](https://arxiv.org/pdf/2510.22503v2)

The revised title names LLEMA. Sections 2–4 separate success and failure memories across five populations, retrieving demonstrations to guide generation. Table 4 shows a 15.1% memory-only hit rate versus 29.8% with evolutionary search and 30.2% for LLEMA, on four tasks with constraints relaxed 20%. Table 3’s photovoltaic results favor direct prompting over both LLEMA variants. Database overlap is a proxy for prior exposure, and fallback predictions for unseen cases leave independent verification open.

Under unchanged thresholds and costs, compare no history, successes alone and balanced examples with failure reasons. Track duplicate families, surrogate-only positives and independent verification. Persist exploratory outcomes with their original thresholds to prevent promotion to stronger claims.

## 668 · [Bollampally et al. v1](https://arxiv.org/pdf/2608.17742v1)

Section II.4 attributes random forest selection to lower leave-one-out error. Section III.1 reports the reverse on 17 prior runs (10.16 vs 9.92 for the Gaussian process), arguing that a nearly flat prediction misses boundaries. Figure 4 follows four further selected points, with error falling from above 20 to 9.9. The sampled locations changed and human exploration had already found the region. Physical automation remains future work.

Record the model selection criterion before computing results. Compare smooth and abrupt synthetic cases with identical starting data. Track boundary localization, calibration, optimum recovery and error on one untouched grid at every step. Preserve disagreement between these measures and the error at the chosen points.

## 670 · [Cao et al. v2](https://arxiv.org/pdf/2601.06820v2)

Figure 2 separates the data, predictor and sampling decision. Table 1’s Hartmann benchmark starts with 20 cases and adds three per iteration across 30 seeds. The Gaussian process approach needs 18±4 iterations versus 87±15 for random sampling, yet spends 2.1 versus 0.03 seconds per iteration. The 90% criterion needs an explicit convention for Ackley’s zero optimum. In Figure 4 the best simulated modulus improves while cross-validation R² slips from 0.66 to 0.65. Two other examples are single cycles.

Specify success using absolute regret or improvement from a frozen baseline, including zero and negative optima. Meter initial data, selection time and observation cost separately. Replay the same task across cost ratios to find where adaptive sampling pays off.

## 673 · [Stricker et al. v2](https://arxiv.org/pdf/2212.04804v2)

Sections 2–5 replay a completed 342-point measurement grid through a dummy device. Figure 4’s chosen text-derived initialization reaches about 0.005 Ω error after just over 50 iterations. One gradient-based initialization fails to converge. The authors tried 40 starts per prior and compared with mean random performance. Reaching that error was assessed after the fact, while the actual loop uses an iteration cap. Building one prior required ten simulated structures per composition.

Tag direct observations, predictions and priors with source, uncertainty and cost. Compare informative, misleading and absent priors across unrelated synthetic grids. Estimate stopping error using reserved measurements and invalidate predictions when prior inputs change. Measure both reuse savings and the first campaign’s total cost.

## 684 · [Liu et al. v2](https://arxiv.org/pdf/2505.10852v2)

MatTools (§§II–VI) separates 69,225 multiple-choice pairs from 49 functions with 138 property checks. Figures 4–6 report GPT-4o task success of 18.36% alone, 39.61% with documentation split by function/class, 55.31% with feedback and 34.84% with agentic retrieval. The feedback variant runs 85.03% of functions but still shows 12 logic errors in Table II. Documentation source and segmentation both change. Formatting failures affect QA and low scores cannot rule out prior exposure.

Cross passage boundaries with source type under matched budgets. Compare a single retrieval pass, feedback and decomposition. Track answer formatting, execution and hidden numerical invariants separately. Check each generated reference against its source and never count it as independent evidence.

## 696 · [Zhang et al. v1](https://arxiv.org/pdf/2609.22411v1)

Sections 2.4–2.8 select diverse initial regions and estimate fine-detail variance conditional on coarse similarity. Figures 6–8 separate predicted top-20 recall from actual sampling. On six regions of two real specimens over ten seeds, ambiguity sampling improves rarity coverage but misrepresents prevalence. Synthetic checks use hidden physical parameters and indicate random sampling needs roughly 1.7× the samples for similar early geometric coverage. Artifacts can mimic informative ambiguity.

Generate synthetic documents with near-identical abstracts and divergent conclusions. Compare diversity sampling, random and ambiguity-guided selection. Count verified contradictions separately from estimated frequency. Measure both on labels hidden from ranking, including corrupted passages that mimic disagreement. Record why each source was chosen.

