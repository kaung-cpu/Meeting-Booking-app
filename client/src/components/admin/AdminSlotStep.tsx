import { SlotGridManager } from "../SlotGridManager";

import type { StepProps } from "../common/WizardStepProps";


export function AdminSlotStep({ data, onNext }: StepProps) {
  return (
    <div className="step">
      <h3>Step: Create Slots</h3>
      <SlotGridManager />

      <div className="actions" style={{ marginTop: 16 }}>
        <button
          className="btn primary"
          type="button"
          onClick={() => onNext({ createdSlots: data.createdSlots ?? null })}
        >
          Next
        </button>
      </div>
    </div>
  );
}

