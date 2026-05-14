import type { StepProps } from "../common/WizardStepProps";


export function AdminConfirmationStep({ data, onPrevious, onNext }: StepProps) { 
  return (
    <div className="step">
      <h3>Step: Confirmation</h3>
      <div className="confirmationStep">
        <h4>Admin task summary</h4>
        <div className="summaryContent">
          <div className="summaryItem">
            <strong>Location:</strong>
            <span>{data.createdLocationName ?? "(none provided)"}</span>
          </div>
          <div className="summaryItem">
            <strong>Slots:</strong>
            <span>{data.createdSlots ?? "(none provided)"}</span>
          </div>
        </div>
        <div className="confirmationMessage">
           If the location and slots are created above, click Finish.
        </div>
      </div>

      <div className="actions">
        <button className="btn" type="button" onClick={onPrevious}>
          Back
        </button>
        <button
          className="btn primary"
          type="button"
          onClick={() => onNext(data)}
        >
          Finish
        </button>
      </div>
    </div>
  );
}

