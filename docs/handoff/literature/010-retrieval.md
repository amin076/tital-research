# Scientific correction, retrieval and verification

Each entry uses the extracted main text with evidence locations, a limitation and a proposed synthetic development test. Figure text and captions were included where available. Reported study results remain distinct from Tital results.

## 130 · [Cabanac v1](https://arxiv.org/pdf/2210.15912v1)

Sections 1–6 and Figure 1. This grant application describes screening unusual phrasing, reviewing candidate papers, collecting community feedback and tracking later editorial action. In the October 2021 snapshot, 602 of 2,225 flagged papers had comments. The figure breaks down only the commented subset. Neither a flag nor a comment establishes misconduct. The proposal warns that language normal in one discipline can trigger false alarms in another. Planned improvements and an intended information retrieval challenge have no prospective performance estimates here.

For Tital separate a screening signal, an open concern, an authenticated correction and a retraction. Retain dated notices and the original text. Revisit only claims depending on the affected result. Test a benign phrase shared across fields, a duplicated notice, a confirmed change to one cell and an unrelated finding from the same paper. Check that derived summaries of the corrected result become stale once, unaffected claims retain support and replay reconstructs the previous state.

## 140 · [Gaddipati et al. v2](https://arxiv.org/pdf/2509.12282v2)

Sections 3–7, Figures 1 and 5, Tables 2–4. AISSISTANT uses seven research roles and eight writing roles. Humans choose which outputs move forward. Semantic Scholar and ORKG ASK supply abstracts and bibliographic details. The final editor always uses o1 and excludes the bibliography from rewriting. Two operators generated 48 papers seeded from existing titles. Each received three human reviews and three GPT-5 reviews. Separate usability testing with five experts reports 99 to 34 minutes. Soundness averages in Table 3 remain 1.50/4 and 1.68/4. Figure 5 excludes input costs. Fixed sequential roles and shared final editing limit causal claims about agent count or model choice.

For Tital treat an approved source identity and its evidence location as immutable during drafting. Revalidate each revised statement against the cited material. Test an edit that preserves all titles but changes a conditional finding to a universal one. The unchanged bibliography should pass identity checks while the claim fails support. Track analyst time and source-checking cost separately.

## 139 · [Go et al. v1](https://arxiv.org/html/2510.05138v1)

Sections 3–7, Figure 1, Tables 3–6, Appendices D–F. LiRA drafts an outline, retrieves subsection references with FAISS, writes in parallel, edits and allows up to three review rounds. On 125 reviews per dataset with supplied references, citation F1 was 0.76 and 0.73 versus 0.63 and 0.55 for AutoSurvey. Assessment redacts fabricated titles and uses GPT-4o-mini on abstracts. The recall multiplier depends on average claim count. Python gives 0.1813 at 20 and 0.6321 at 100 claims even at identical raw support. Table 5 flags coverage as significant, whereas Table 6 gives coverage p=0.114 and relevance p=0.042. The extra abstract-analysis role in Appendix E tended to lower performance.

For Tital check joint evidence sufficiency first, then each source's individual support or necessity under removal. Preserve invalid citations in the denominator. Test a claim requiring two complementary passages, an irrelevant third citation and a fabricated fourth. Repeating the same claim must not improve unscaled support. A failed review after the retry limit stays unresolved.

## 131 · [Dong et al. v1](https://arxiv.org/pdf/2510.21603v1)

Sections 3–6, Figures 2–3, Tables 2–5 and 7, Appendix B. Doc-Researcher assigns document, page and region identifiers during layout parsing. A planner chooses granularity, a searcher and refiner iteratively fill gaps, and a reporter cites retrieved regions. Among 158 questions, 112 require multiple modalities and 58 use conversation history. DeepSeek-R1 with hybrid retrieval reaches 50.6% on a model-judged all-items checklist, versus 42.9% without the planner. The same run retrieves 82.9% of relevant documents yet just 41.0% of relevant layout elements. These rates measure different units. Python checks give 303 documents from the four domain counts despite the abstract's 304, and 50.6/15.8 ≈ 3.20 versus the stated 3.4-fold gain. Baselines also differ in model and passage budget.

For Tital index the document summary for discovery and link each result to page, region, modality and revision. Test a necessary unit in a small inset and conflicting results on an adjacent page. Measure document recall, exact evidence recall and fully supported answers separately under equal retrieval limits. Finding the document alone leaves that claim open.

## 133 · [Wan, Wang et al. v4](https://arxiv.org/pdf/2510.15862v4)

Sections 2–4, Figures 2–4, Tables 1 and 9, Appendices A–B. A Qwen2.5-7B-Instruct search agent is changed sequentially through model feedback, on-policy RLOO, filtering for informative training cases and test-time recovery. The last step repairs malformed tool calls or returns explicit failures within the turn budget. Reported reward increased from 0.6986 to 0.7107, without a corresponding training benefit. The 97.62% judge agreement is between two Gemini variants. It does not establish human accuracy. Evaluation used short answers, four trials and a curated sample. Python weighting of the displayed best-agent row by the stated 1,176 question counts yields 70.15%, versus 71.07% reported. The unweighted mean is 70.63%. Raw trials would be needed to resolve this.

For Tital retry only validated, reversible requests with a recorded cause and remaining allowance. Test a missing argument, a malformed but unambiguous request, a second failure and an interruption after success. Check that replays never repeat a completed operation and each failure remains auditable. Include incorrect dates with high token overlap among negative cases.

## 129 · [Qiao et al. v2](https://arxiv.org/pdf/2509.13309v2)

Sections 2–6, Figures 2–5 and Table 3. WebResearcher rebuilds context from the question, a revised report and the last action and observation. WebFrontier retains questions a tool-equipped solver can answer while its unaided version fails. Rejection sampling uses final answer agreement, which cannot certify intermediate support. On BrowseComp-English, the linear baseline scores 25.4, the linear baseline using iterative training data 30.1, and the iterative agent 37.3. Figure 5 reports 49.33 with eight paths and 51.7 with sixteen. Synthesis uses Qwen3-235B-A22B alongside Qwen3-30B-A3B researchers. These comparisons increase work and cannot establish that summaries retain all information indefinitely.

For Tital build compact context from an immutable ledger and retain pointers to counterevidence, failed attempts and open questions. Compare two histories with an identical early summary but distinct unresolved controls. Following a restart, a question about that control should recover different evidence and conclusions. Measure missing qualifications and unique verified findings per unit of work across increasing history lengths.

## 148 · [MiroMind Team v1](https://arxiv.org/pdf/2603.15726v1)

Sections 3–8, Tables 1–4 and Figures 2 and 7. MiroThinker-1.7 uses a Qwen3 mixture of experts, four training stages and a single-agent loop retaining five recent observations in context. H1 adds local action review and global evidence review. Table 4 reports a local-only increase from 32.1 to 58.5 on 295 BrowseComp questions selected for prior baseline failures. That selection limits generalization. Figure 7 labels 85.9 as the 16× default and 88.2 as 64× compute. Table 1 highlights 88.2. Table 3 shows long-report factuality changing only from 78.5 to 79.1 on 50 generated tasks. The combined comparison cannot isolate global verification.

For Tital independently toggle local source checks and a final dependency audit. Compare all four conditions under matched actual work, including retries. Move a contradicting observation beyond the recent window and truncate a crucial tool result. Both events must remain discoverable. Recover the original evidence or abstain, even when the forced final answer would score on a benchmark.

## 137 · [Dong et al. v2](https://arxiv.org/pdf/2603.00582v2)

Sections 2–5, Figures 2–4, Tables 1 and 4, Appendices B.2, C and D. SuperResearch uses 300 expert-screened tasks, a graph linking observations to conclusions, and report-only questions. In 120 reports across 12 systems and ten tasks, removing or injecting one to three facts or links elicited directionally correct graph-score changes in 57.4–79.6% of cases versus 14.8–22.2% for the direct judge. The reference graph also supplies injected facts, favoring an evaluator measuring that same graph.

Appendix C.2 accepts a single path to a fact. Its equation implies consistency cannot exceed conclusion recall when denominators and aggregation agree. Python comparisons show all 12 consistency scores in Table 1 exceed Table 4’s conclusion recall by 0.18–0.88 points. Aggregation needs clarification. For Tital represent jointly necessary premises and genuinely alternative derivations separately. Delete each premise from a synthetic chain. A conclusion needing both loses support after either deletion, while an independent complete alternative preserves it. Enforce the coverage bound in tests.

## 150 · [Ruelas et al. v1](https://arxiv.org/pdf/2610.28648v1)

Sections 2–6, Tables 2–5, Appendices B–E. From 296 records in three databases, 258 were unique and 46 received full analysis. The survey distinguishes extracting mentions and relations, formalizing them under an ontology, and adding inferred or linked knowledge. A thesis may scatter its question, hypothesis, measurements and recommendation across sections. Appendix B searches English scholarly graph terminology, without explicit thesis or dissertation synonyms. The lack of thesis-specific implementations in this sample gives limited evidence of their absence elsewhere. Appendix D's 12,624 theses describe a prospective corpus. No retrieval baseline was tested there.

For Tital store section, source span, language, relation type and origin on each edge. Keep suggested entity matches reversible. Test a multilingual synthetic thesis whose recommendation contradicts its results. The recommendation must remain searchable without counting as an observed outcome. An incorrect alias merge must roll back without deleting the original mentions.

## 104 · [Liang et al. v3](https://arxiv.org/pdf/2512.23044v3)

Sections 3–6, Figure 2, Tables 1–6, Appendices A.4, A.6 and B.1–B.4. Video-Browser tests query rewrites against known training targets. Of 846 memory entries, 739 retrieved the target in BM25's top three and 107 preserve hints after failure. On 450 offline questions Qwen3-VL-8B accuracy rises from 22.2% to 25.1% with memory and 27.3% after sparse visual screening. A rewrite can also harm dense retrieval. Qwen3-Embedding-8B recall at ten falls from 48.5% raw to 37.5% with the Qwen rewrite. Multi-source recall credits any one seed. Supplying all correct videos still yields just 61.6% Qwen accuracy.

For Tital benchmark raw and rewritten queries per retriever on disjoint topics. Track candidate inclusion, passage selection, all-premise coverage and reasoning with supplied evidence separately. Keep failed searches as diagnostic leads. Test that a rewrite recovering one premise cannot close a two-premise question.

## 108 · [Bolaños et al. v2](https://arxiv.org/pdf/2402.08565v2)

Read the main text through §§1–8, Figures 1–5, Tables 1–5 and the printed Appendix A.1–A.3. The authors combine eight surveys, software directories and citation tracing, then assess 21 systems on 34 features. Nineteen support screening, four extraction and two both. ASReview can start from one positive and one negative. Colandr maps sentences to user categories, ExaCT ranks candidate sentences before extraction, and LitSuggest alone supports ongoing updates in Table 4. Several rows there use a denominator of 19. The separate exploratory search in §7 (p. 32) narrowed 164 tools to 18 candidates and 11 selections. Table 5 (p. 33) lists Scite, Elicit (row 2, reference 203), Consensus, EvidenceHunt, MirrorThink, Perplexity and SciSpace for search, Jenni.ai, ResearchBuddies and Silatus for writing, and Textero.ai for both. Section 7.1 (pp. 33–34) associates Elicit with category extraction, Semantic Scholar and GPT. This is a 2024 snapshot. Neither feature coverage nor the authors’ product descriptions establish comparative accuracy or current internals.

For Tital keep ranking feedback distinct from extraction approval. Record the original citation context, review stage and exclusion reason. In a simulated update, insert a contradictory paper and a duplicate. Require one new review candidate, recoverable decisions after restart and unchanged approved claims until appraisal. Compare screening effort at fixed recall across topic prevalences.

## 136 · [Huang et al. v2](https://arxiv.org/pdf/2506.18096v2)

Sections 3–7, Figures 1 and 4, Tables 1–6. The survey separates adaptive planning, division of work and memory. Section 3.5 distinguishes retrieving a fixed collection of cases from updating which procedures are reused based on outcomes. Table 5 lists Agent-KB GAIA test scores of 84.91 on level 1 and 57.69 on level 3. These are reported task scores with different questions at each level. They cannot isolate a memory effect or establish the right number of agents. Some commercial browser details in §3.1 are explicitly inferred, and §4.7 has an unresolved reference.

For Tital keep a versioned record of actions, scope, cost, outcome and failure reason apart from scientific observations. Compare frozen, adaptive and disabled case retrieval with the same model, source snapshot and budget. Interrupt after one independent branch completes and change a premise on another. Resume only affected work and verify that a past successful procedure cannot itself support the new conclusion.

## 143 · [Kanewala and Bieman v1](https://arxiv.org/pdf/1804.01954v1)

Sections 2–5, Tables 1–4 and 8–9, Figures 1–2. The January 2013 search yielded over 6,000 hits. Reference tracing recovered 13 studies rejected by title, bringing the retained set from 49 to 62. Only 12 reported at least one of five conventional test types and eight of these reported just one. These findings describe reporting in a historical sample. The review distinguishes code defects from flaws in the scientific model, and warns that even independent implementations may share an error. Metamorphic testing checks predictable changes across inputs when the correct answer is unknown. Choosing a useful relation requires domain judgment.

For Tital preserve excluded candidates and their reasons. Reopen a synthetic paper linked by a retained source despite an uninformative title. Separately, permute evidence order and duplicate an observation under a mirror URL. Neither transformation may increase independent support. Test that passing these checks leaves scientific acceptance pending for an underdetermined hypothesis.

## 127 · [Xi et al. v3](https://arxiv.org/pdf/2508.05668v3)

Sections 2–8, Figure 2, Limitations and Appendices A–C. The review distinguishes parallel reformulation, sequential feedback and branching searches with explicit dependencies. Counting the structure labels in Tables 1 and 2 gives 25 hybrid and 16 sequential entries without tuning. With tuning there are 9 hybrid, 36 sequential, one parallel and one unspecified (ZeroSearch). The tasks, budgets and judges vary. Frequency cannot identify the most effective design.

Table 3 (p. 29) classifies Elicit and Consensus as tuned commercial assistants without multiple agents. The Elicit reference points to the product homepage accessed June 2025. The authors acknowledge limited implementation disclosure. Treat these labels as historical secondary claims. Table 4 also lists HoVer twice with conflicting environment labels. For Tital key evaluation records by task, version and environment, then flag collisions. Compare independent rewrites against a search requiring an entity discovered in a prior step. At equal cost measure complete source coverage, redundant queries and resolution of a planted conflict.

