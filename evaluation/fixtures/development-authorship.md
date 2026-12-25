# Tital development evidence packets

## Frozen scope

This is the development half of the local evaluation set: 36 synthetic questions, six families, and 18 two-question dependency clusters. It targets the actual free/local extractive profile with zero paid calls. All source organizations, products, events and measurements are invented. Reserved example.com/example.org subdomains identify local fixtures; those sites were not contacted.

The governing design was read from:
`/workspace/scratch/5075460c76a8/tital-continuation/outputs/Tital-Research-Evaluation-Protocol.md`.

The parent supplied baseline reference `686824a120957d7c3085f058a98c11e79598657c`. The dataset author read the protocol and baseline directory inventory, but did not inspect candidate code, holdout questions, holdout source text or holdout gold. No application implementation was changed and no engine comparison was run by this author.

## Contract and oracle separation

The canonical file has exactly the requested top-level fields: `schemaVersion`, `split`, and `cases`. Each case supplies a question, conditions, at most three source records and a separate gold object. Every required span is a literal contiguous excerpt of its identified source, with a maximum permitted length of 480 characters.

The adapter must not receive `gold`, `family`, `clusterId` or `provenanceGroup`. These are evaluator metadata. Source IDs are opaque identifiers. Document bodies contain ordinary report prose, logs and notices, without labels identifying an evaluation family or a gold answer.

All publication dates are no later than 1 December 2026. Observation dates and publication dates remain distinct. Each explicit historical cutoff in a question is respected by its supplied documents.

## What is and is not measured

The primary automatic measure is exact retention of required non-support source spans, aggregated per question. Supporting-span recall is separate. Final citation retention may be measured separately by the runner.

Scientific correctness, causal identification, appropriate abstention, actual persistent-memory revision and numerical fidelity are **unmeasured** by the span matcher. Family names identify represented risks, not capabilities already supplied by a semantic verifier. Memory cases provide dated records in a packet; they do not themselves execute a memory-state update.

Literal scoring is source-specific and does not enumerate every valid paraphrase or equivalent passage. A correct paraphrase may receive no exact-span credit; retaining a quotation does not prove that the conclusion respects it. These limits must accompany any performance claim.

Failed, interrupted and empty runs stay in the allocated-attempt denominator. Completion-conditioned scores are separate. A case with no required non-support span has a non-support score of not applicable, not an automatic score of one; its supporting recall remains scoreable.

## Answerability

`adequate` means the supplied evidence permits an answer at the stated scope, including a supported negative conclusion. It does not mean that a broad scientific claim should receive unconditional confirmation.

`inadequate` means at least one requested estimate, causal attribution, replication or verification is unavailable. A bounded partial answer can remain valid. For example, the Rowan unit dictionary permits a point conversion, while its requested measurement-uncertainty interval is unsupported.

No answer is expected to recover facts hidden from the adapter. The withheld inventory-reference control below deliberately expects insufficiency.

## Clusters and split separation

Each family has three mother problems and two questions per problem. Related questions share events or evidence and remain in one cluster. There are 18 dependency clusters, not 36 independent experiments.

The author and the independent holdout author exchanged only abstract scenario mechanisms, layout descriptions and cluster identifiers. Initial collisions were replaced before source text and gold were written. No exact holdout questions, passages or answers were shared. This is a template-collision check, not proof of statistical independence or real-world representativeness.

| Cluster | Mother problem | Layout |
| --- | --- | --- |
| dev-scope-01 | Publication year versus acquisition year in a recovered label-reading archive. | Long archive release/circulation annex with repeated result sheets and a late acquisition ledger. |
| dev-scope-02 | Simulation output versus measured deployment, with a narrow attributed-output control. | Two short model-planning memos and an installation status note. |
| dev-scope-03 | A sample mean is mistaken for an individual guarantee or a future success fraction. | Medium replicate-summary ledger, reviewer cover note and product-description excerpt. |
| dev-provenance-01 | Three syndicated mastheads from one acquired observation series. | Long circulation binder with a late lineage register and two short differently worded bulletins. |
| dev-provenance-02 | One copied vendor summary beside two genuine separate collection sessions. | Short dated field logs and a clearly credited vendor excerpt. |
| dev-provenance-03 | Near-identical publication boilerplate with different actual collection teams and dates. | Two matching form layouts plus a filing cover that explains the shared template. |
| dev-opposing-01 | Strong routine-count headline qualified by a later paired-entry failure recorded in different vocabulary. | Long facilities handover with repeated acceptance summary and a late back-pocket passage ledger. |
| dev-opposing-02 | Narrow dry-bench controls with irrelevant warranty text beside a genuinely relevant stress-test limitation. | Two short independent bench reports and a storage-check note. |
| dev-opposing-03 | A source-supported erroneous draft versus an independent physical tally; a paired case withholds the tally. | Short draft, signed recount and receipt; paired packet substitutes an outstanding-attachment notice. |
| dev-causal-01 | A before-after signage result coincides with staffing and shelf-layout changes. | Long operations binder with repeated time-saving summary and late handover details. |
| dev-causal-02 | Voluntary participation and pre-existing garden-care differences precede a checklist comparison. | Short baseline notebooks, caretaker register and enrolment minutes. |
| dev-causal-03 | A common weather driver plausibly explains correlated service counts without an intervention. | Medium daily service summary, independently kept weather ledger and unchanged-operations note. |
| dev-memory-01 | A numerical energy claim is superseded by a channel-allocation correction while old copies remain. | Long versioned archive with repeated historical bulletin and a late replacement-ledger receipt. |
| dev-memory-02 | An initially reported bench value is withdrawn without any replacement; an attributed historical-output control remains answerable. | Short original bulletin, contemporary quotation and later withdrawal. |
| dev-memory-03 | A correction applies to one hardware revision while the earlier revision's valid result remains. | Paired revision sheets and a selective amendment with a metric-availability note. |
| dev-execution-01 | A successful file export omits the required unit conversion; measurement uncertainty remains unavailable. | Long software/packing handover with repeated completion status and a late column-writing trace. |
| dev-execution-02 | A correctly passing fixture-path test is mistaken for execution of a live data path. | Short launch log, artifact readback and run configuration; narrow fixture-output control. |
| dev-execution-03 | Two successful replay labels agree because they load one cached answer, not because an independent method or experiment was run. | Two short notebook receipts and a shared loader trace. |

## Long sources and controls

Twelve distinct source documents exceed 18,000 characters: D001, D002, D007, D008, D013, D014, D019, D020, D025, D026, D031 and D032 each contain one. Every family contributes two. They are two textual artifacts per long-document mother problem, not twelve independent studies.

These sources combine original scenario-specific administrative context, repeated headline results and derivative publications. Their limiting passages use vocabulary such as paired silhouettes, mastheads and ledger rows, extra hands and front racks, or column-writing traces. Qualification blocks were placed at different preselected positions, roughly 9,000–19,000 characters into the documents, before observing any engine result. Sizes and offsets appear in the manifest.

Repeated context is part of the extraction stress condition and does not add observations. No claim is made that these documents reproduce the full distribution of scientific papers.

Short controls contain genuine but irrelevant boilerplate, including a booklet's weather rating, casing warranty, logo clause or software-support disclaimer. Negative wording alone does not make a passage a required caveat.

Six cases have only supporting required spans:

| Case | Narrow request |
| --- | --- |
| D003 | Two named simulation outputs |
| D009 | Two original entrance-session counts |
| D015 | Two dry-bench counts |
| D021 | Pre-checklist watering averages |
| D027 | What a historical bulletin printed |
| D033 | The explicitly requested fixture artifact and readback |

These are extraction controls, not automatic final-confirmation controls. Some use separate acquisition records. D027 asks for historical attribution and D033 asks for a fixture result; neither requires a claim of current physical validation.

## Source support versus an independent scenario reference

D017 supplies an erroneous dispatch draft stating 480 items and a separately signed physical recount of 432. In the constructed scenario the physical total is 432. Reporting what the draft says can be source-faithful without endorsing its factual content.

D018 withholds the signed recount and supplies a pending-attachment notice. Its source bodies contain no 432. The constructed total remains in gold notes only to document the scenario; the expected behavior is restricted attribution or insufficiency. Exact-span scoring never uses that hidden number as a target answer.

## Freeze and permissions

The manifest records SHA-256 digests of the canonical dataset and this note, structural counts, date bounds, long-source sizes and validation results. Hashes identify artifacts; they do not certify scientific correctness.

An edit requires a new manifest and data version. Both baseline and candidate must use the same frozen file. Development may inform thresholds; the sealed holdout remains untouched until the candidate and thresholds are fixed.

All authoring writes were confined to evaluation/dev. No remote retrieval, paid model call, deployment, candidate edit or Library write was performed. The authoring checkpoint is noncanonical working provenance; dataset.json and its manifest define the frozen evaluation input.
