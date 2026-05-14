import { LocationManager } from "../LocationManager";

import type { StepProps } from "../common/WizardStepProps";


export function AdminLocationStep({ data, onNext }: StepProps) {
  return (
    <div className="step">
      <h3>Step: Create a Location</h3>
      <LocationManager />

      <div className="actions" style={{ marginTop: 16 }}>
        <button
          className="btn primary"
          type="button"
          onClick={() => onNext({ createdLocationName: data.createdLocationName ?? null })}
        >
          Next
        </button>
      </div>
    </div>
  );
}

