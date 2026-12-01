# Tasks: fixture for `plan:check --autopilot`

Six tasks a headless run can't finish (T1 to T6) and two it can (T7, T8).

- [ ] **T1 — Drag a card. [Live]**
  - Change the card.
  - **Verify:** drag the card along a curve with computer use.

- [ ] **T2 — Open the simulator window. [Live]**
  - Change the layout.
  - **Verify:** look at the screen in Device Hub.

- [ ] **T3 — Check on hardware. [Live]**
  - Change the header.
  - **Verify:** the header fits on a real iPhone.

- [ ] **T4 — Label the button. [Live]**
  - Change the label.
  - **Verify:** VoiceOver reads the label aloud.

- [ ] **T5 — Review the note. [Live]**
  - Change the note.
  - **Verify:** the note passes Plannotator review.

- [ ] **T6 — Use a new package. [Live]**
  - Code:
    ```ts
    import { thing } from "not-a-real-package-for-plan-check";
    ```
  - **Verify:** `pnpm test` is green.

- [ ] **T7 — Plain flow. [Live]**
  - Code:
    ```ts
    import { useState } from "react";
    ```
  - **Verify:** the golden-path flow is green.

- [ ] **T8 — Plain test.**
  - **Verify:** `pnpm test scripts/plan-check` is green.
