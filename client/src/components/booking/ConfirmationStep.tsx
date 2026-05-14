import React from 'react';
import moment from 'moment';

interface ConfirmationStepProps {
  data: any;
  onNext: (data: any) => void;
  onPrevious: () => void;
  isFirstStep: boolean;
  isLastStep: boolean;
  currentStep: number;
  totalSteps: number;
}

export function ConfirmationStep({ data, onNext, onPrevious, currentStep, totalSteps }: ConfirmationStepProps) {
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const handleConfirm = async () => {
    setIsSubmitting(true);
    
    try {
      // Here you would make the API call to create the meeting
      console.log('Creating meeting with data:', data);
      
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Call onNext to complete the wizard
      onNext(data);
      
      // Show success message or redirect
      alert('Meeting booked successfully!');
    } catch (error) {
      console.error('Error creating meeting:', error);
      alert('Failed to create meeting. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="step">
      <h3>Step {currentStep} of {totalSteps}: Booking Confirmation</h3>
      
      <div className="confirmationStep">
        <h4>Booking Summary</h4>
        <div className="summaryContent" style={{ 
          background: 'var(--accent-bg)', 
          padding: '20px', 
          borderRadius: '8px',
          marginBottom: '20px'
        }}>
          <div className="summaryItem" style={{ marginBottom: '10px' }}>
            <strong>Title:</strong> {data.title}
          </div>
          <div className="summaryItem" style={{ marginBottom: '10px' }}>
            <strong>Host:</strong> {data.hostName}
          </div>
          {data.inviteEmails && (
            <div className="summaryItem" style={{ marginBottom: '10px' }}>
              <strong>Invites:</strong> {data.inviteEmails}
            </div>
          )}
          <div className="summaryItem" style={{ marginBottom: '10px' }}>
            <strong>Date:</strong> {data.selectedDate}
          </div>
          <div className="summaryItem" style={{ marginBottom: '10px' }}>
            <strong>Location:</strong> {data.location}
          </div>
          <div className="summaryItem" style={{ marginBottom: '10px' }}>
            <strong>Start:</strong> {moment(data.startAtLocal).format("YYYY-MM-DD HH:mm")}
          </div>
          <div className="summaryItem" style={{ marginBottom: '10px' }}>
            <strong>End:</strong> {moment(data.endAtLocal).format("YYYY-MM-DD HH:mm")}
          </div>
        </div>
        
        <div className="confirmationMessage" style={{ 
          background: 'color-mix(in srgb, #22c55e 10%, transparent)', 
          padding: '15px', 
          borderRadius: '8px',
          marginBottom: '20px',
          border: '1px solid #22c55e'
        }}>
          <p style={{ margin: 0, color: '#22c55e' }}>
            ✅ Please review the meeting details above and click "Confirm Booking" to finalize your reservation.
          </p>
        </div>
        
        <div className="actions">
          <button className="btn" type="button" onClick={onPrevious}>
            Back
          </button>
          <button 
            className="btn primary" 
            type="button" 
            onClick={handleConfirm}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Confirming…" : "Confirm Booking"}
          </button>
        </div>
      </div>
    </div>
  );
}
