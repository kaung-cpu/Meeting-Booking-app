import React from 'react';
import moment from 'moment';

interface DateTimeLocationStepProps {
  data: any;
  onNext: (data: any) => void;
  onPrevious: () => void;
  isFirstStep: boolean;
  isLastStep: boolean;
  currentStep: number;
  totalSteps: number;
}

export function DateTimeLocationStep({ data, onNext, currentStep, totalSteps }: DateTimeLocationStepProps) {
  const [formData, setFormData] = React.useState({
    selectedDate: data.selectedDate || '',
    location: data.location || '',
    selectedSlot: data.selectedSlot || '',
    startAtLocal: data.startAtLocal || '',
    endAtLocal: data.endAtLocal || ''
  });

  const [showDatePicker, setShowDatePicker] = React.useState(false);
type MockSlot = { id: string; startTime: string; endTime: string; isBooked: boolean };

  const [availableSlots, setAvailableSlots] = React.useState<MockSlot[]>([]);
  const [uniqueLocations] = React.useState(['Room A', 'Room B', 'Conference Room', 'Virtual Meeting']); // This should come from props/API

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.selectedDate || !formData.location || !formData.selectedSlot) {
      alert('Please select date, location, and time slot');
      return;
    }
    
    onNext(formData);
  };

  const handleDateSelect = (date: string) => {
    setFormData(prev => ({ ...prev, selectedDate: date }));
    setShowDatePicker(false);
    // Load available slots for this date and location
    loadAvailableSlots(date, formData.location);
  };

  const handleLocationChange = (location: string) => {
    setFormData(prev => ({ ...prev, location, selectedSlot: '' }));
    if (formData.selectedDate) {
      loadAvailableSlots(formData.selectedDate, location);
    }
  };

  const handleSlotSelect = (slotId: string, startTime: string, endTime: string) => {
    const date = formData.selectedDate;
    const startAtLocal = `${date}T${startTime}`;
    const endAtLocal = `${date}T${endTime}`;
    
    setFormData(prev => ({
      ...prev,
      selectedSlot: slotId,
      startAtLocal,
      endAtLocal
    }));
  };

  const loadAvailableSlots = (_date: string, _location: string) => {
    // Mock available slots - this should come from API
    const mockSlots = [
      { id: '1', startTime: '09:00', endTime: '10:00', isBooked: false },
      { id: '2', startTime: '10:00', endTime: '11:00', isBooked: false },
      { id: '3', startTime: '11:00', endTime: '12:00', isBooked: true },
      { id: '4', startTime: '14:00', endTime: '15:00', isBooked: false },
      { id: '5', startTime: '15:00', endTime: '16:00', isBooked: false },
    ];
    setAvailableSlots(mockSlots);
  };

  return (
    <div className="step">
      <h3>Step {currentStep} of {totalSteps}: Date, Time & Location</h3>
      
      <form onSubmit={handleSubmit}>
        <div className="row">
          <label>Select Date *</label>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <input
              type="text"
              value={formData.selectedDate}
              readOnly
              onClick={() => setShowDatePicker(true)}
              style={{ cursor: 'pointer' }}
              placeholder="Click to select date"
            />
            <button 
              type="button" 
              className="btn"
              onClick={() => setShowDatePicker(!showDatePicker)}
            >
              📅 Choose Date
            </button>
          </div>
        </div>

        {showDatePicker && (
          <div className="datePicker" style={{ marginBottom: '20px', padding: '10px', border: '1px solid var(--border)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '5px' }}>
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                <div key={day} style={{ fontWeight: 'bold', textAlign: 'center' }}>{day}</div>
              ))}
              {Array.from({ length: 35 }, (_, i) => {
                const date = moment().startOf('month').add(i, 'days');
                const isCurrentMonth = date.month() === moment().month();
                const isPast = date.isBefore(moment(), 'day');
                
                return (
                  <button
                    key={i}
                    type="button"
                    className="btn"
                    onClick={() => handleDateSelect(date.format('YYYY-MM-DD'))}
                    disabled={isPast}
                    style={{
                      opacity: isCurrentMonth ? 1 : 0.3,
                      background: formData.selectedDate === date.format('YYYY-MM-DD') ? 'var(--accent-bg)' : 'var(--bg)'
                    }}
                  >
                    {date.date()}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="row">
          <label>Location *</label>
          <select
            value={formData.location}
            onChange={(e) => handleLocationChange(e.target.value)}
            required
          >
            <option value="">Select a location</option>
            {uniqueLocations.map((location) => (
              <option key={location} value={location}>
                {location}
              </option>
            ))}
          </select>
        </div>

        {formData.location && (
          <div className="row">
            <label>Available Time Slots *</label>
            <div style={{ display: 'grid', gap: '10px', maxHeight: '200px', overflowY: 'auto' }}>
              {availableSlots.length === 0 ? (
                <div className="muted">No available slots for this location and date.</div>
              ) : (
                availableSlots.map((slot) => (
                  <div
                    key={slot.id}
                    className={`timeSlot ${slot.isBooked ? 'booked' : 'available'} ${formData.selectedSlot === slot.id ? 'selected' : ''}`}
                    onClick={() => !slot.isBooked && handleSlotSelect(slot.id, slot.startTime, slot.endTime)}
                    style={{
                      padding: '10px',
                      border: '1px solid var(--border)',
                      borderRadius: '4px',
                      cursor: slot.isBooked ? 'not-allowed' : 'pointer',
                      background: slot.isBooked 
                        ? 'color-mix(in srgb, #ef4444 10%, transparent)' 
                        : formData.selectedSlot === slot.id
                          ? 'color-mix(in srgb, #22c55e 20%, transparent)'
                          : 'var(--bg)',
                      opacity: slot.isBooked ? 0.6 : 1
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>{slot.startTime} - {slot.endTime}</span>
                      <span style={{
                        padding: '2px 6px',
                        borderRadius: '3px',
                        fontSize: '10px',
                        background: slot.isBooked ? '#ef4444' : '#22c55e',
                        color: 'white'
                      }}>
                        {slot.isBooked ? 'Booked' : 'Available'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        <div className="actions">
          <button className="btn" type="button" onClick={() => {}} style={{ visibility: "hidden" }}>
            Back
          </button>
          <button className="btn primary" type="submit">
            Next
          </button>
        </div>
      </form>
    </div>
  );
}
