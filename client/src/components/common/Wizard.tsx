import React, { useState } from 'react';

export interface Step {
  label: string;
  main: React.ComponentType<any>;
}

interface WizardProps {
  steps: Step[];
  initialData?: any;
  onComplete?: (data: any) => void;
  resetOnComplete?: boolean;
}

export function Wizard({ steps, initialData = {}, onComplete, resetOnComplete = false }: WizardProps) {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [wizardData, setWizardData] = useState(initialData);

  const currentStep = steps[currentStepIndex];
  const CurrentStepComponent = currentStep.main;

  const handleNext = (stepData: any) => {
    const updatedData = { ...wizardData, ...stepData };
    setWizardData(updatedData);

    if (currentStepIndex < steps.length - 1) {
      setCurrentStepIndex(currentStepIndex + 1);
    } else if (onComplete) {
      onComplete(updatedData);
      // Reset to first step after completion if requested
      if (resetOnComplete) {
        setCurrentStepIndex(0);
        setWizardData(initialData);
      }
    }
  };

  const handlePrevious = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(currentStepIndex - 1);
    }
  };

  const handleGoToStep = (stepIndex: number) => {
    if (stepIndex >= 0 && stepIndex < steps.length) {
      setCurrentStepIndex(stepIndex);
    }
  };

  return (
    <div className="wizard">
      {/* Step Indicators */}
      <div className="stepIndicators">
        {steps.map((step, index) => (
          <div
            key={index}
            className={`stepIndicator ${
              index === currentStepIndex ? 'active' : 
              index < currentStepIndex ? 'completed' : ''
            }`}
            onClick={() => handleGoToStep(index)}
            style={{ cursor: index <= currentStepIndex ? 'pointer' : 'default' }}
          >
            <div className="stepNumber">{index + 1}</div>
            <div className="stepLabel">{step.label}</div>
          </div>
        ))}
      </div>

      {/* Current Step Content */}
      <div className="stepContent">
        <CurrentStepComponent
          data={wizardData}
          onNext={handleNext}
          onPrevious={handlePrevious}
          isFirstStep={currentStepIndex === 0}
          isLastStep={currentStepIndex === steps.length - 1}
          currentStep={currentStepIndex + 1}
          totalSteps={steps.length}
        />
      </div>
    </div>
  );
}
