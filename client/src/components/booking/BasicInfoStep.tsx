import React from 'react';

interface BasicInfoStepProps {
  data: any;
  onNext: (data: any) => void;
  onPrevious: () => void;
  isFirstStep: boolean;
  isLastStep: boolean;
  currentStep: number;
  totalSteps: number;
}

export function BasicInfoStep({ data, onNext, isLastStep, currentStep, totalSteps }: BasicInfoStepProps) {
  const [formData, setFormData] = React.useState({
    title: data.title || '',
    hostName: data.hostName || '',
    inviteEmails: data.inviteEmails || ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title || !formData.hostName) {
      alert('Please fill in all required fields');
      return;
    }
    
    onNext(formData);
  };

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleClear = () => {
    setFormData({
      title: '',
      hostName: '',
      inviteEmails: ''
    });
  };

  return (
    <div className="step">
      <h3>Step {currentStep} of {totalSteps}: Basic Information</h3>
      
      <form onSubmit={handleSubmit}>
        <div className="row">
          <label>Meeting Title *</label>
          <input
            type="text"
            value={formData.title}
            onChange={(e) => handleChange('title', e.target.value)}
            placeholder="e.g. Weekly sync"
            required
          />
        </div>

        <div className="row">
          <label>Host Name *</label>
          <input
            type="text"
            value={formData.hostName}
            onChange={(e) => handleChange('hostName', e.target.value)}
            placeholder="Host name"
            required
          />
        </div>

        <div className="row">
          <label>Invite Emails</label>
          <input
            type="text"
            value={formData.inviteEmails}
            onChange={(e) => handleChange('inviteEmails', e.target.value)}
            placeholder="Comma-separated emails (e.g. a@x.com,b@y.com)"
          />
        </div>

        <div className="actions">
          <button className="btn" type="button" onClick={handleClear}>
            Clear
          </button>
          <button className="btn primary" type="submit">
            {isLastStep ? 'Complete' : 'Next'}
          </button>
        </div>
      </form>
    </div>
  );
}
