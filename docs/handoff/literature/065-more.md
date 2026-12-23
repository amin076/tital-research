# Learning and collaboration across research sessions

These reviews evaluate claims from the main texts. Suggested tests concern synthetic data and leave existing scientific acceptance criteria unchanged.

## 59 · [The Station, Chung and Du v1](https://arxiv.org/pdf/2511.06309v1)

Sections 2–3 let five researchers choose actions under common objectives and a clock. Newcomers inherit private records but wait 50 ticks for peers’ submissions. An outside reviewer, debugger and stagnation intervention shape behavior. Table 1 and §3.2 show a .0010 aggregate advantage masking lower scores on four human datasets (.5589 versus .5737). The 700-tick open run in §4 illustrates a deeper error. Limiting public activity changed token consumption as predicted, yet the group attributed this to an invented mechanism. Changing goals, models and supporting services together prevents a clean causal comparison.

For Tital, preserve a successful intervention separately from its proposed explanation. Simulate variable message length and simultaneous actions. Hold one fixed, perturb the other, and require independent predictions to distinguish explanations. Compare immediate sharing with separate initial proposals under equal total compute, reporting per-family losses and duplicated evidence.

## 75 · [InternAgent, Shanghai Artificial Intelligence Laboratory v3](https://arxiv.org/pdf/2505.16938v3)

Sections 2–3, Figures 2–4 and 7 separate abstract screening, full-text query expansion, baseline inspection, idea revision, method specification and bounded debugging. GPT-4o supports ideation, Claude 3.7 Sonnet implements changes. Summing Tables 3–4 gives 120 tested ideas, 81 executable, 55 improved. The averages in Tables 1–2 condition on improvements. Table 8’s image-classification ablation raises improved attempts from 2 to 5 of 10. Table 10 reports lower reviewer confidence on that task, 3.32 against 3.87, despite §4.2’s sweeping comparison. Section 6 leaves systematic method–implementation agreement unresolved.

For Tital, attach every proposed change to a source location, predicted outcome, executable check and baseline. Report gains per attempted candidate and conditional on execution. Compare fixed and feedback-driven planning across the same synthetic tasks, preserving failed branches. Include an implementation that passes shape checks while calculating the wrong statistic.

## 82 · [Kosmos, Mitchener et al. v2](https://arxiv.org/pdf/2511.02824v2)

Sections 2.1–2.5 and Figure 1 connect two specialist roles via a shared structured record. Up to ten parallel tasks feed each cycle and claims link to notebooks or papers. Experts initially denied those artifacts judged 102 statements from three reports. Accuracy by type was 85.5% for analyses, 82.1% for literature and 57.9% for interpretations. Section 4.1 allowed clarification of uncertain statements. Figure 1d’s seven plotted runs conflict with n=6 in the text. Both effort estimates are indirect. Among seven examples, §2.2.3 discards failed fits, Figure 6 uses evidence in both ranking and validation, and §4.7.2 discloses human selection at cycle 8 from a 35-cycle run. Sections 3 and 5 describe input sensitivity and pending datasets.

For Tital, store each original claim, amendment, reviewer decision and evidence lineage. Keep computational reproduction, external corroboration and causal interpretation separate. Test a reproducible association with an unsupported causal gloss, a ranker evaluated on its own inputs and a curator-selected early checkpoint. Count blinded and clarified verdicts separately and compare every checkpoint against the selected one.
