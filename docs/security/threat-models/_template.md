# Threat model: <feature>

**Date:** <yyyy-mm-dd> · **Authors:** <names> · **Security owner:** the repository owner ·
**Spec:** SPEC-API §<n>, AC<n>–AC<n>

Copy this file to `threat-models/<feature>.md` before designing the feature (doc 01 §6).
Spend about 30 minutes with the security owner. Link it from the commit or PR.

## Scope

- **Services:** <api / db / browser / new service>
- **Endpoints:** <method path, …>
- **Data and its class (doc 10 §2):** <e.g. pupil names: Confidential>

## Data flow

```mermaid
flowchart LR
  Browser -->|TB1| API -->|TB2| DB[(PostgreSQL)]
  API -->|TB-new| External["<new service, if any>"]
```

## Assumptions and open questions

- <assumption> (doc 15 A<n>)
- <question> (doc 15 Q<n>)

## STRIDE

Always ask: could another class see this? What can a pupil at the open tablet do?

| ID | Cat | Threat | Likelihood | Impact | Control | Test |
|---|---|---|---|---|---|---|
| F1 | S | <someone pretends to be the teacher> | <low/med/high> | <low/med/high> | <control> | <ACn test> |
| F2 | T | <data changed by someone who shouldn't> | | | | |
| F3 | R | <can't tell afterwards who did it> | | | | |
| F4 | I | <pupil data leaks> | | | | |
| F5 | D | <teacher can't use the chart in class> | | | | |
| F6 | E | <someone does more than allowed> | | | | |

(Ids here are local to the feature; threats that affect the whole app go into the register in
doc 01 §5 with the next free T-id.)

## Security requirements

Each one becomes an acceptance criterion in `SPEC-API.md` §7 and a test.

- S1. <testable requirement>
- S2. <…>

## Residual risks

| Risk | Accepted by | Date |
|---|---|---|
| <what remains> | <name> | <date> |
