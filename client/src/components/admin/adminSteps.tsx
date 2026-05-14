import type { Step } from "../common/Wizard";

import { AdminLocationStep } from "./AdminLocationStep";
import { AdminSlotStep } from "./AdminSlotStep";
import { AdminConfirmationStep } from "./AdminConfirmationStep";

export const adminSteps: Array<Step> = [
  {
    label: "Location",
    main: AdminLocationStep,
  },
  {
    label: "Slots",
    main: AdminSlotStep,
  },
  {
    label: "Confirm",
    main: AdminConfirmationStep,
  },
];

