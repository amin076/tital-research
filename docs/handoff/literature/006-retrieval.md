# Verification and retrieval trajectory experiments

Readings of complete extracted main bodies with tables and figure text. Independent arithmetic checks are identified explicitly. No model training, independent replication or production promotion.

## 123 · [Zhu et al. v1](https://arxiv.org/pdf/2603.28376v1)

Sections 3–8 and Tables 1–6. Marco DeepResearch trains Qwen3-8B using verified synthetic questions, corrected trajectories, supervised fine-tuning and GRPO. It separately validates intermediate and final results, then can reset working context and re-evaluate candidates at inference. The reported setup used 64 A100s and allowed up to 600 tool calls in evaluation. Neither parameter count nor maximum calls demonstrates equal realized cost. Table 5 shows that reset alone reduced xBench-2505 from 75 to 72, while reset plus verification reached 82. The design lacks a verifier-only arm there. Reusing one model for solving and judging leaves correlated errors.

Arithmetic audit in Python: Table 2's GAIA change from 55.3 to 57.6 is +2.3, not the printed +1.7. The four visible gains in Table 4 average 2.925 points, whereas the text cites five benchmarks and 2.6. Do not infer the missing score. For Tital compare reset, verification, both and neither with identical tool allowances and logged actual work. Reset transient context only. Keep original failed attempts, contrary evidence, provenance and remaining budget through replay. Include a case in which the verifier and solver repeat the same unsupported premise.

## 120 · [Zhou et al. v2](https://arxiv.org/pdf/2601.18467v2)

Sections 2–6 and 9, Tables 2–4, Figures 3–5 and Appendix A.1–A.6. DeepForge traverses entity relationships, prunes clues and filters successful trajectories. OffSeeker uses Qwen3-8B, roughly 33,000 supervised traces and 21,000 preference pairs. Pairing the top two and bottom two same-task attempts yields up to four correlated comparisons per task after discarding ties. Compared with supervised tuning alone, preference optimization raises reported GAIA pass@1 from 47.6 to 51.5 and BrowseComp-zh from 24.2 to 26.6. WebExplorer-8B still scores 31.8 on the latter.

Zero incremental online search fees during offline optimization omit live collection, evaluation and 64 H20 GPUs. Data emphasizes web puzzles, excludes scientific literature and filters unsuccessful traces. Call count depends on policy and cannot certify difficulty. For Tital, group splits by underlying question and evidence family before comparing strategies. Preserve every failed trace in the audit log. Separately mark tool failures, unsupported lucky answers and ignored contradictory sources as ineligible for positive examples. Test whether a held-out paraphrase retrieves the missing contradiction at fixed cost, and whether a tie yields zero preference pairs.

## 121 · [de la Torre-López et al. v1](https://arxiv.org/pdf/2401.10917v1)

Sections 2–7, Figures 1–2 and Table 1. Five databases yielded 9,027 records and 2,417 duplicates. The authors added six backward citation candidates to 44 screened records, then retained 34 studies. Extraction used one reviewer with escalation on doubt. A June 2021 cutoff limits relevance to present platforms. The 68% automation figure concerns individual methods at execution and allows human-labeled training inputs. It cannot measure autonomy of the whole research process. Their own 300-paper screening trial recovered nearly 95% of primary studies with FAST2 and 10% with Abstrackr, a single corpus comparison. Section 5.2 mentions 11 papers for Table 1, but the table on page 17 has 17 reference rows, confirmed visually.

For Tital keep a candidate's discovery path, criterion-level decisions, full-text coverage and synthesis eligibility distinct. Attach a citation path to records recovered through references. On a synthetic collection with renamed terminology, duplicates and a relevant citation absent from the search results, measure unique-study recall per screening budget. Test that changing the priority order cannot silently mark unscreened studies excluded or reviewed.

## 117 · [Wang, Huey et al. v3](https://arxiv.org/pdf/2404.13765v3)

Sections 2.1 and 3–7, Figures 1–5, Appendices A–C. SciDaSynth works on already screened papers. It indexes summaries, retrieves original passages, tables and figure content, infers a table schema and lets researchers inspect and correct individual values or groups. Elicit appears in related work, outside the tested baselines. Two convenience samples of 20 papers each were used in a counterbalanced extraction study with blind raters. Assisted mean times were 44.74 vs 73.22 minutes and 29.72 vs 61.59 minutes. Table 2 reports identical 83.3% correct raw values for assisted and manual extraction. Section 5.1 lists groups totaling 20 despite reporting 24 researchers. Sections 6.1.1 and 6.1.3 give inconsistent automated baseline means. Preserve these uncertainties.

For Tital, keep raw values, units, source location, document version, experiment and model variant attached to every normalized cell. Joining solely by document name risks assigning a result to the wrong variant. Test two variants whose sizes appear on another page, with distinct pretraining and tuning counts. Omit one mapping and require an unresolved cell, then restore the mapping and verify the correction leaves the other row unchanged.

## 116 · [Xu, Zhao et al. v1](https://arxiv.org/html/2507.02694v1)

Sections 3–6, Figure 3, Tables 3–6 and Appendices A.3 and B. LimitGen pairs 1,000 controlled perturbations from 500 NLP papers with a separate sample of 1,000 submissions with filtered human criticisms. A coordinator uses a full-text worker and an expert. During refinement the expert can draw on passages from five reranked papers. GPT-4o’s human-rated synthetic detection rose from 45.9% to 61.9% with retrieval. Yet Table 12 reports 0% automated detection of irrelevant citations both ways for that model. Table 18 even reports a 1.1-point loss in methodology precision for MARG with retrieval. The task supplies a target aspect, human assessments use subsamples and GPT-4o contributes to both curation and judging. Non-textual evidence was excluded.

For Tital compare intact and selectively altered synthetic manuscripts. Remove a baseline, insert a topical but non-supporting citation, or place a valid control only in a figure. Require evidence for each critique and check unjustified objections on the originals. Score localization, scientific impact and proposed repair separately. A missed figure warrants an explicit coverage gap.

## 102 · [Zhang et al. v3](https://arxiv.org/pdf/2506.18959v3)

Sections 2–7, Figures 2–3 and Appendices A–B. This position paper compares prompted, supervised and reinforcement-learned approaches to alternating retrieval and inference. Figure 2 reports 51.5%, 42.9% and 26.6% for OpenAI Deep Research on BrowseComp, BrowseComp-ZH and HLE. Its comparison includes a single deep research system and does not isolate the effect of tool access or reasoning budget. Figure 3b interpolates normalized S1/AIME24 reasoning and IterDRAG/MuSiQue search results from separate experiments. The proposed joint scaling relationship remains a hypothesis. Repository star growth measures interest and supplies no independent validity check.

For Tital compare fixed versus adaptive search allocations on synthetic problems that either lack one necessary source or already contain all premises. Hold total work constant, count actual retrieval calls and inference tokens separately, and record marginal gains in evidence recall, supported conclusions and false certainty. Test whether early retrieval errors propagate when later evidence contradicts the first hit, including after an interrupted run.

## 101 · [Fang, Zhang et al. v3](https://arxiv.org/pdf/2508.00414v3)

Sections 2–4, Figures 1 and 3, Tables 3–7, Appendices A–B. Cognitive Kernel-Pro delegates web and file tasks to two specialists. A planner maintains completed work, remaining work, observations and lessons. The team trained a Qwen3-8B derivative and normalized subgoal rewards separately from final outcomes. Verification can trigger retries or rank alternative outputs. Table 7 reports GAIA-text pass@1 of 43.68 for supervised tuning and 41.34 with subgoal training plus verification. Pass@3 rises from 47.55 to 54.61. Web conditions changed. Table 3’s full-set CK-Pro-8B pass@1 of 32.73 conflicts with 52.7 in Figure 1a. The free-tool category exempts Google Search. Persona-generated questions lack manual gold answers.

For Tital record which subtasks completed, which sources justify each, and what failed. Keep subgoal credit separate from acceptance. Test interruption between file download and analysis, then inject three agreeing outputs derived from one flawed input. Resume should analyze the saved document once and count only one evidence origin. Measure first attempt and verifier-selected accuracy separately from any-success rates.

## 122 · [Peng, Qin et al. v1](https://arxiv.org/pdf/2604.06376v1)

Sections 3–6, Figure 1, Tables 1–4, Appendices A.8, B and C. MTA-Agent starts with a visual question and builds linked questions by requiring a unique entity and verifying evidence per step. Table 1's 21,155 examples include 8,456 original items and 12,699 two- to four-hop examples by Python summation. Three annotators per sampled trajectory examined 444 trajectories. Only 76.3% of questions required the image, despite filtering. Accuracy per hop was 89.4%, which does not establish accuracy for a whole chain.

For the 8B model, Table 4's six-benchmark mean after cached training was 46.34 vs 48.66 with live tools, a gap concealed by the conclusion's parity claim. The replay lookup in §5.3 admits approximate matches above 0.75 cosine similarity. In Tital use similarity to propose related evidence, then check exact source version, tool, parameters and entity identity before replay. Distinguish raw observations from question-specific summaries. Test identical short names in different jurisdictions, missing images and stale observations. A wrong-context cache hit should never count as independent confirmation.

