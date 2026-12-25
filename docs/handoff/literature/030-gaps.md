# Additional source reviews on retaining and using experience

The first three reviews use full arXiv text transcriptions. The version of 264 was also verified from the arXiv PDF stamp. For 282 and 297, v1 is inferred by matching the date in each transcription to the version metadata linked below. The transcription itself has no explicit version stamp. Numerical outcomes are author-reported unless a check is described.

## 264 · [Reddy — TraceRetain v1](https://arxiv.org/abs/2606.29178v1)

[Version metadata for 28 June 2026](https://pith.science/paper/2606.29178). Section 3 scores retention by features including outcome and redundancy. In Table 2 with three failed distractors per real write, precision at five is 16.6% versus FIFO’s 3.8%. Success intervals overlap. The stress favors these features. In Table 3, 47 versus 39 successes cannot yield the stated paired sign-test p below 0.001. Even eight gains and zero losses give a one-sided probability of 1/256.

**Decision.** Bound the active retrieval set while archiving failures separately. Test clean, noisy, and rare contradictory evidence with identical candidates. Report paired gains and losses, retrieval precision and scientific error separately.

## 282 · [Kang Ruiyuan — Memory-Skill Isomorphism v1](https://arxiv.org/abs/2609.16669v1)

[Version metadata for 15 September 2026](https://pith.science/paper/2609.16669). Equations 1–3 share lookup for lessons and procedures while preserving archival history separately. Table 2 finds one of four mutation paths logged. In Table 4 a resident index and BM25 each score 8/10 on application. The small sample cannot establish equivalence. Section 5.1 reports zero detailed opens in 16 follow-up trials.

**Decision.** Trace availability, delivery before action, actual reference and outcome separately. Compare concise cues alone with full lessons. Verify that every revision path appends provenance, and rejected revisions leave the current view intact.

## 297 · [Li et al. — ComfyClaw v1](https://arxiv.org/abs/2607.01709v1)

[Version metadata for 2 July 2026](https://pith.science/paper/2607.01709). Section 3.4 clusters successes and failures, then accepts revisions with a nonnegative average change on three generated prompts related to the cluster. Table 3 gives Claude with LongCat a mean human rating of 4.49 versus 3.65 for Base. Section 4.1 removes both verification and refinement from Base, so that contrast cannot isolate cross-task learning.

**Decision.** Compare fixed procedures, same-task repair, and repair plus accumulated lessons at equal budgets. Keep failed revisions. Test a candidate improvement that compromises one critical constraint and confirm it is rejected despite a better mean.

## 283 · [Lychee Team — KnowAct-GUIClaw v2](https://arxiv.org/html/2607.12625v2)

Equation 2 passes only declared values between tasks and blocks if inputs are missing. Section 4.5 separates repair of a failed procedure from creation of new ones. In Table 2 the smaller executor with orchestration and memory scores 34.5%, rising to 37.9% with skills. Table 5 shows 51.3% when any of three runs counts, 26.5% when all must pass. The host consumes extra tokens and several changes are bundled.

**Decision.** Enforce typed evidence handoffs with units, source revision and outstanding fields. Inject a missing measurement on resume and check that downstream inference remains blocked. Record success consistency across runs and include coordination cost.
