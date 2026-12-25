# Causal discovery and experimental design

The papers report their own results. Proposals below concern synthetic development tasks only. They provide no independent validation of Tital.

## 407 · [Deb et al. — Active Causal Discovery Benchmark v1](https://arxiv.org/pdf/2609.31675v1)

Tables 2–3 compare agents given the same observations and budgets across six levels. A conditional independence algorithm with greedy orientation obtained 42.7% directed F1 against 31.7% for the strongest active language model. An uninformed graph sampler scored 23.6%, dropping to 16.9% on a sparser probe. Both statistical-tool agents scored perfect efficiency by intervening little. Eight seeds per level and linear Gaussian models without hidden common causes limit inference.

**Decision.** Use a density-matched negative control alongside a simple statistical policy. On paired cases, track association, justified direction, abstention, reversal and evidence gain per action. Require evidence gain before crediting unused budget.

## 413 · [Cooper and Velasquez — Active Causal Experimentalist v2](https://arxiv.org/pdf/2602.02451v2)

Figure 1 trains a policy on the highest and lowest ranked of four simulated choices using cloned learners. The graph is supplied. On five nodes Table 1 gives median mechanism loss 0.61 versus 1.99 for Bayesian design. Table 2 shows why checkpoint selection matters. On thirty nodes ACE reached 1.95 at its best and 4.13 at the end over three seeds, against 5.80 and 5.85 for random selection. Budgets exclude candidate simulations. Scale invariance assumes stable relative rankings.

**Decision.** Log same-state preferences, losses and ties before considering training. Compare rank reuse with random and greedy policies on unseen mechanisms, including wrong starting graphs. Count all simulations and evaluate a fixed checkpoint.

## 414 · [Li et al. — Can Large Language Models Help Experimental Design for Causal Discovery? v2](https://arxiv.org/pdf/2503.01139v2)

Algorithm 2 starts from descriptions, revisits overlooked variables, repeats selections and switches to numerical targeting. In Table 1 Insurance graph edit distance falls from 16.4 with gradient targeting to 12.6 after warmup. Broad superiority claims exceed the tables. Human selection scored 2.0 against 2.2 on Child and random selection beat the hybrid 1.2 to 1.4 on Asia with fewer samples per round in Table 2. Only four familiar networks were used.

**Decision.** Cap the influence of prior knowledge on early action selection. Reuse an identical simulator under correct, renamed and misleading labels. Compare numerical selection alone, hybrid selection and round robin on both graph edits and intervention validity.

## 418 · [Wan et al. — Large Language Models for Causal Discovery v2](https://arxiv.org/pdf/2402.11068v2)

Figure 3 and sections 3.1–3.3 separate direct suggestions, critique of fitted graphs and prior knowledge. A hard exclusion can prevent later correction. A soft score can preserve alternatives. Section 5 identifies disparate graph sampling and possible pretraining overlap. This survey provides no common effect estimate. Table 2 merits independent checking because the CausalBench edge figure exceeds the possible count for a simple graph on 109 nodes.

**Decision.** Record each prior, measured result and editorial correction under separate provenance. Compare direct, constrained and revisable choices on identical ambiguous graphs. Reject infeasible reference counts before calculating any normalized scores.

## 419 · [Gregorini et al. — DODO v1](https://arxiv.org/pdf/2510.08207v1)

Section IV shares a fixed budget across baseline observations and repeated single-variable interventions. Mean shifts nominate possible dependencies, then partial correlations screen for indirect paths. Figures 2–5 report better F1 and fewer edits than observational PC and NOTEARS with enough repeats. Conditioning becomes unstable on larger graphs at low budgets. Baselines lack the same intervention access and the notation for which node's other parents to condition on is inconsistent.

**Decision.** Preserve a detected total effect separately from a direct link. Compare equal and targeted allocation under the same intervention access. Test mediated chains, cancellation and weak effects. Mark inadequate precision explicitly rather than deleting a link after a nonsignificant test.

## 422 · [Agrawal et al. — ABCD-Strategy v1](https://arxiv.org/pdf/1902.10347v1)

Equation 3 measures expected uncertainty reduction about a specified graph property. Algorithms 2–3 select batches greedily over weighted candidate graphs. Figure 2 reports stronger entropy reduction than random allocation across fifty simulated chains. Figure 3 shows comparable performance to BED with a known equivalence class. Theorem 4.1 proves the greedy bound for approximating recovery of the entire graph. Its extension to arbitrary properties remains conjectural. Large equivalence classes were filtered.

**Decision.** Register the exact question before selecting observations. In a toy network of transit delays, compare information about a specified dependency with whole-network entropy. Include missing true candidates and score correctness alongside posterior concentration.

## 423 · [Liu et al. — Disentangling Observed Causal Effects from Latent Confounders v1](https://arxiv.org/pdf/2101.06614v1)

Sections 3–5 couple fourth moments across observations and interventions assuming independent, stable hidden factors with full-rank mixing in a linear system. Recovery theory analyzes a variant searching over permutations. Simulations use joint fitting and the best of twenty restarts. Figures 3–4 show decreasing error with sample size and similar performance with fewer interventions in a small example. Theorem 5.3 retains a worst case requiring more coverage.

**Decision.** Attach invariance and identifiability assumptions to every causal interpretation. Change a hidden common driver between measurements. Measure how often the system correctly reopens explanations against a control with stable hidden factors. Retain failed restarts.

## 425 · [Subramanian et al. — Latent Variable Models for Bayesian Causal Discovery v2](https://arxiv.org/pdf/2207.05723v2)

Decoder BCD fits a latent graph and a map into observed features. Figures 2–5 contrast recovery under access to the true observational joint with failures on observations alone and even a single unknown edge. Figures 6–7 favor varying intervention values across multiple targets. The intervention regime changes both spread and magnitude. The experiments fix the true ordering, use labeled targets, equal noise variance and linear projection.

**Decision.** Track which information was provided to the learner and which was inferred. Strip ordering, scramble target labels and vary measurement transforms separately. Monitor graph errors and prediction losses together before treating better reconstruction as a scientific advance.

## 431 · [Yang et al. — CausaLab v2](https://arxiv.org/pdf/2605.26029v2)

Sections 3–5 score transfer to a second simulated crystal and parse graph, equation and coefficients separately. On six nodes, observation alone gave GPT-5.2-high 92% accuracy with graph F1 of 0.47. Mixed evidence gave 80% and 0.80. Section 5.5 reports that checking recorded measurements before committing improved four-node accuracy from 48% to 60%. The controls shift baselines, preserving parental effects. Results cover small, mostly linear systems with one run per task.

**Decision.** Replay each proposed explanation against every applicable measurement before accepting it. Test observational fit, held-out predictions, causal direction and parameter recovery separately. Preserve contradictions and require the next test to distinguish surviving explanations.

## 444 · [Chen et al. — ACED v2](https://arxiv.org/pdf/2610.14381v2)

Sections 3–5 separate choosing useful observations, retaining decisive evidence, correcting an outcome and explaining its mechanism. Table 3 gives a 51.9% repair rate for a correlation-ranked test script against 53.1% for the leading agent. The latter passed both criteria in 43% of cases. Section 5.2 finds decisive evidence earlier in roughly a third of failed query traces. Annotation agreement with a human was imperfect and the main repair comparison used 54 synthetic worlds.

**Decision.** For each failed investigation, distinguish missing evidence, evidence found then ignored, and a correct outcome with a wrong explanation. Compare short notes, full history and a scoped evidence ledger at matched cost. Include two simultaneous faults and a misleading proxy outcome.

## 447 · [KaPatel et al. — DMCD v1](https://arxiv.org/pdf/2602.20333v1)

Sections 3 and 6 draft a graph from metadata, then use external independence tests adjusted for multiple comparisons to flag discrepancies. Table 2 gives Fluxnet F1 of 0.751 against 0.500 for Pearson PC. The benchmark reference is an expert diagram and baselines were taken from publications. Removing descriptions on another dataset reduced F1 from 0.209 to 0.070. Testing only draft variables leaves omitted causes outside the audit.

**Decision.** Keep a separate register of excluded variables and evidence needed to reintroduce them. Compare draft-only, discrepancy-guided and expanded audits under misleading labels. Require a recorded test, assumptions and conditioning set for each revision.

## 449 · [Lin et al. — Causal Discovery Should Embrace the Wisdom of the Crowd v3](https://arxiv.org/pdf/2603.02678v3)

The position paper separates eliciting direction, ordering and direct links. Figure 3 describes wide variation across 20 participants and across queries on an eight-node network. Sections 4–5 compare aggregating whole expert graphs with modeling answers per question, preserving uncertainty at higher computational cost. Confidence dispersion alone cannot establish reliability or the superiority of crowd aggregation. Shared misconceptions remain a concern.

**Decision.** Preserve the distinction between unknown, no direct edge and known ordering. Compare whole-agent votes with per-question calibration on mixed synthetic specialties. Duplicate a shared source across agents and verify that repeated suggestions do not inflate independent support.

## 448 · [Zhang et al. — Goal-Oriented Sequential Bayesian Experimental Design v2](https://arxiv.org/pdf/2507.07359v2)

Section 4 jointly trains a policy and a distribution estimator to maximize a lower bound on information about a specified quantity over a whole sequence. Figures 2–3 show different winners for parameter learning and query accuracy. In synthetic nonlinear systems the query-specific policy improves predictive distribution distance over graph-focused and random choices. Bound tightness can vary by policy and held-out instances may still share the training prior.

**Decision.** In a transit delay simulator, compare one-step and two-step selection for a single arrival-time question with the same action budget. Evaluate the actual answer under unfamiliar routing rules independently of the internal information score.

## 442 · [Elrefaey and Pan — From Observation to Orientation v3](https://arxiv.org/pdf/2504.03122v3)

Algorithm 1 optimizes potential updates under intervention limits and propagates logically implied directions after each result. Figure 3 reports median savings over random selection above forty iterations on Pathfinder, near zero on Link. Experiments start from the correct essential graph, omit the monetary constraint and assume reliable independence decisions. Nonnegative median savings do not imply improvement on each run.

**Decision.** Split unknown adjacency, known adjacency without direction, and confirmed direction. Log which premises justify each derived change. Compare optimization with cheap greedy selection under nonuniform costs. Retract a mistaken premise and verify that all dependent directions reopen.

## 435 · [Chen et al. — Causal-aware Large Language Models v1](https://arxiv.org/html/2505.24710v1)

Section 5 proposes a graph, checks relations with frozen parameters in a separate environment and uses revisions to guide subgoals. Table 2 reports Crafter scores of 18.9 with all stages and 14.67 without adaptation after one million steps. Task rewards do not validate the causal rule in section 5.3. Equality between a conditional and its corresponding intervention distribution can hold with a genuine unconfounded effect.

**Decision.** Isolate verification from policy updates. Include an unconfounded cause and a confounded noncause as regression cases. Compare outcome distributions under different assigned values and reject the proposed equality shortcut.

## 445 · [Li et al. — A Survey on Enhancing Causal Reasoning Ability of Large Language Models v1](https://arxiv.org/html/2503.09326v1)

Table 1 contrasts prompting, context, expert support and tuning with explicit graph, effect and counterfactual models. Section 5 treats specialized memory as future work. The survey provides no controlled comparison establishing a winner. Section 4.2 equation 2 as printed counts every unequal node pair without testing intervention disagreement. It would give a positive distance even for identical multi-node graphs.

**Decision.** Verify metric definitions with identity, reversal, disconnected-node and relabeling cases before importing a benchmark. Hold the causal world fixed across tabular, textual and graph representations to isolate errors in parsing, retrieval and inference.

## 401 · [Shen et al. — MATMCD v2](https://arxiv.org/pdf/2412.13667v2)

Sections 3.2–3.4 retain query history and retrieved documents separately, then infer constraints and rerun the statistical estimator. In Table 3 iterative retrieval gives climate F1 of 0.88 versus 0.44 with one search, dropping to 0.66 when explanation and constraint roles merge. Results depend on informative variable names and the base estimator. Pairwise review also scales quadratically. Better downstream rankings in Table 4 do not validate the inferred graph.

**Decision.** Persist source spans alongside search history and summaries. Stop when successive searches yield no new evidence within budget. Compare one pass and iterative retrieval on neutral labels and contradictory descriptions, tracking both missed and reversed links.

## 410 · [Olko et al. — Gradient-based Intervention Targeting v5](https://arxiv.org/pdf/2211.13715v5)

Algorithm 2 ranks targets by the expected size of a structure update on simulated observations. In Table 1 GIT was best or comparable for average error over time in 18 of 24 settings versus 12 for randomized round robin. On final graph error the ordering reversed, 17 versus 22. Section 6 notes a bias toward hubs, weaker continuous results and a convergence argument for pure targeting limited to ENCO.

**Decision.** Compare early progress and final correctness at identical budgets. Introduce a high-degree distractor irrelevant to the question. Measure whether ranking by prospective update size wastes tests compared with rotating among uncertain alternatives.

## 437 · [Annabi — Intrinsically Motivated Learning of Causal World Models v1](https://arxiv.org/pdf/2208.04892v1)

Section 3.3 samples possible graphs and simulates action sequences to rank expected changes in structural parameters or reductions in ambiguity. Figure 3 tracks belief about one newly introduced dependency over 100 seeds. Both curiosity policies find it sooner than random movement, in roughly ten episodes. The small fully observed world supplies disentangled variables, and agents cannot distinguish structures through actions they cannot perform.

**Decision.** Before requesting more evidence, list which candidate explanations make different predictions on reachable tests. Score time to correct resolution separately from time to confidence. Include an unreachable distinction and require explicit uncertainty when all available tests agree.

## 409 · [von Kügelgen et al. — Active causal structure learning for Gaussian process networks v1](https://arxiv.org/pdf/1910.03962v1)

Sections 3–4 maintain uncertainty in both graph and functional form, proposing Bayesian optimization of estimated graph information over continuous choices. Table 1 shows why opposite directions predict different outcomes after intervention. Figure 2 reaches over 99% posterior support for the correct direction after ten interventions, but values were random and targets alternated. This illustration provides no comparative test of the proposed optimizer. Section 6 acknowledges enumeration costs.

**Decision.** Save the actual selection policy for each observation. Compare alternating, random and information-based policies on small nonlinear cases. Separate confidence from calibration, count simulation costs and test sensitivity to an overconfident wrong prior.

## 438 · [Nguyen Xuan et al. — ORCA v1](https://arxiv.org/html/2605.27022v1)

Figure 2 and section 4 separate workflow state, computational jobs and user control. Table 1 lists graph-dependent and graph-free diagnostics, ranking metrics and preprocessing options. Section 5 illustrates four scenarios, including revisiting candidate causes in manufacturing. These examples describe workflows. There is no controlled test of automatic method choice, runtime forecasts or scientific validity relative to manual analysis.

**Decision.** Store the objective, constraints, selected algorithm, dataset identity and computed result at each checkpoint. Change one prior after a simulated interruption. Require independent computations to remain reusable and all dependent ones to be invalidated, with a reproducible branch history.

## 434 · [Wang et al. — Bayesian Intervention Optimization for Causal Discovery v1](https://arxiv.org/pdf/2406.10917v1)

Equations 5–8 estimate how likely the next observation is to place a likelihood ratio on the correct side of a prespecified decision boundary, averaging over competing hypotheses. Figure 1 favors this policy over information gain and random choices mainly for reverse direction and common-cause cases. The direct-cause setting shows smaller differences. Estimates use fitted densities, an assumed link and only two competing hypotheses.

**Decision.** Freeze decision thresholds before testing. Compare decisiveness, wrong decisive outcomes and unresolved cases when neither hypothesis fits. Require an absolute adequacy check so a strong relative preference between two poor explanations cannot settle the question.

## 433 · [Mukherjee et al. — Graph Agnostic Causal Bayesian Optimisation v1](https://arxiv.org/pdf/2411.03028v1)

Sections 2–3 model uncertainty in graph, functions and observations separately. The planner seeks cumulative reward across plausible explanations and samples ancestors relevant to the outcome. Figure 3 compares five-seed simulations with known, misspecified and absent graph priors. Correct structure usually helps most, while missing edges can be expensive. On Rosenbrock the simpler black-box baseline even beats the known-graph method. Theory remains open.

**Decision.** Test missing and excess dependencies independently. Maintain the research question beside any optimization target and score both. High cumulative reward in a toy system must leave unsupported edges unresolved.

## 402 · [Tagliapietra et al. — CausalSteward v1](https://arxiv.org/html/2607.01936v1)

Section 3 clarifies variables, partitions into overlapping groups, critiques local graphs and checks missing links during merge. Figure 4 shows critics raise precision on CausalMan Medium from 0.56 to 0.66 while F1 falls from 0.31 to 0.27. Table 1 gives better small-set Qwen F1 for human input alone than human plus retrieval. Removing partitioning also disabled FCI, preventing attribution of the full difference to splitting.

**Decision.** Audit shared variables and missed cross-group evidence during merges. Compare overlapping and disjoint groups with the same statistical engine. Record omissions separately from spurious additions and preserve uncertain links for later tests.

## 420 · [Elahi et al. — Adaptive Online Experimental Design for Causal Discovery v2](https://arxiv.org/html/2405.11548v2)

Sections 4–5 alternate forced exploration with allocation against the closest competing graph. Figures 2–3 report fewer graph errors at comparable sample counts than random targeting, clique trees, adaptive sensitivity and greedy search. A wrong initial equivalence class leaves residual error. Theorem 2 assumes an available faithful observational distribution. Algorithm 1 and §5.1 use conflicting inequality directions for the stopping test.

**Decision.** Test the stopping rule on obvious separation, tied candidates and an omitted true mechanism. Require an independent check of absolute fit. Preserve the alternative set and allocation counts across interruption and compare the next experiment with uninterrupted replay.
