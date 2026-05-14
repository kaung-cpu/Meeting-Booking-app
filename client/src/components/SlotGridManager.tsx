import { useState, useEffect } from 'react';
import { useMutation, useQuery } from '@apollo/client/react';
import moment from 'moment';
import { GET_SLOTS, CREATE_BULK_SLOTS, DELETE_SLOT } from '../graphql/slots';
import { GET_LOCATIONS } from '../graphql/locations';

type Slot = {
  id: string;
  startTime: string;
  endTime: string;
  date: string;
  isBooked: boolean;
  location: string;
};

type TimeSlot = {
  time: string;
  selected: boolean;
  existingSlot?: Slot;
};

type DaySlots = {
  [date: string]: TimeSlot[];
};

export function SlotGridManager() {
  const [selectedLocation, setSelectedLocation] = useState<string>('');
  const [selectedDates, setSelectedDates] = useState<string[]>([]);
  const [daySlots, setDaySlots] = useState<DaySlots>({});
  const [locations, setLocations] = useState<string[]>([]);
  const [slotDuration, setSlotDuration] = useState(30); // minutes
  const [workStartHour, setWorkStartHour] = useState(9);
  const [workEndHour, setWorkEndHour] = useState(17);

  const { data: slotsData, refetch: refetchSlots } = useQuery<{ slots: Slot[] }>(GET_SLOTS, {
    variables: { 
      startDate: moment().startOf('month').format('YYYY-MM-DD'),
      endDate: moment().add(2, 'months').endOf('month').format('YYYY-MM-DD')
    },
  });

  const { data: locationsData } = useQuery<{ locations: { id: string; name: string }[] }>(GET_LOCATIONS);

  const [createBulkSlots, { loading: creating }] = useMutation(CREATE_BULK_SLOTS);
  const [deleteSlot, { loading: deleting }] = useMutation(DELETE_SLOT);

  useEffect(() => {
    if (locationsData?.locations) {
      const locationNames = locationsData.locations.map(loc => loc.name);
      setLocations(locationNames);
    } else if (slotsData?.slots) {
      // Fallback to extracting from slots if locations query fails
      const uniqueLocations = Array.from(new Set(slotsData.slots.map(slot => slot.location)));
      setLocations(uniqueLocations);
    }
  }, [locationsData, slotsData]);

  useEffect(() => {
    if (selectedDates.length > 0 && selectedLocation) {
      const newDaySlots: DaySlots = {};
      
      selectedDates.forEach(date => {
        const slots: TimeSlot[] = [];
        const start = moment(date).hour(workStartHour).minute(0);
        const end = moment(date).hour(workEndHour).minute(0);
        
        while (start.isBefore(end)) {
          const timeStr = start.format('HH:mm');
          const endTime = start.clone().add(slotDuration, 'minutes').format('HH:mm');
          
          // Check if slot already exists
          const existingSlot = slotsData?.slots?.find(slot => 
            slot.date === date && 
            slot.startTime === timeStr && 
            slot.endTime === endTime &&
            slot.location === selectedLocation
          );
          
          slots.push({
            time: timeStr,
            selected: !!existingSlot,
            existingSlot
          });
          
          start.add(slotDuration, 'minutes');
        }
        
        newDaySlots[date] = slots;
      });
      
      setDaySlots(newDaySlots);
    }
  }, [selectedDates, selectedLocation, slotDuration, workStartHour, workEndHour, slotsData]);

  const handleDateSelect = (date: string) => {
    setSelectedDates(prev => 
      prev.includes(date) 
        ? prev.filter(d => d !== date)
        : [...prev, date]
    );
  };

  const handleSlotToggle = (date: string, time: string) => {
    console.log('Toggling slot:', { date, time });
    setDaySlots(prev => {
      const updated = {
        ...prev,
        [date]: prev[date].map(slot => {
          if (slot.time === time) {
            const newSelected = !slot.selected;
            console.log(`Slot ${time} selected: ${newSelected}`);
            return { ...slot, selected: newSelected };
          }
          return slot;
        })
      };
      console.log('Updated daySlots:', updated[date].filter(s => s.selected));
      return updated;
    });
  };

  const handleCreateSlots = async () => {
    if (!selectedLocation || selectedDates.length === 0) return;

    type SlotToCreate = {
      date: string;
      startTime: string;
      endTime: string;
      location: string;
    };

    const slotsToCreate: SlotToCreate[] = [];

    
    selectedDates.forEach(date => {
      const currentDaySlots = daySlots[date] || [];
      currentDaySlots.forEach(slot => {
        if (slot.selected) {
          console.log('Processing selected slot:', slot);
          // Only create if it doesn't already exist
          if (!slot.existingSlot) {
            const endTime = moment(date + ' ' + slot.time).add(slotDuration, 'minutes').format('HH:mm');
            slotsToCreate.push({
              date,
              startTime: slot.time,
              endTime,
              location: selectedLocation
            });
          } else {
            console.log('Slot already exists, skipping:', slot.existingSlot);
          }
        }
      });
    });

    if (slotsToCreate.length > 0) {
      try {
        console.log('Creating slots:', slotsToCreate);
        console.log('Selected location:', selectedLocation);
        console.log('Available locations:', locations);
        
        const result = await createBulkSlots({
          variables: {
            input: {
              slots: slotsToCreate
            }
          }
        });
        console.log('Slots created successfully:', result);
        await refetchSlots();
      } catch (err) {
        const e = err as { message?: string; networkError?: unknown; graphQLErrors?: unknown };
        console.error('Failed to create slots:', e);
        console.error('Error details:', e.message);
        console.error('Error network error:', e.networkError);
        console.error('Error graphQLErrors:', e.graphQLErrors);
      }

    } else {
      console.log('No slots to create');
    }
  };

  const handleDeleteSlots = async () => {
    const slotsToDelete: string[] = [];

    
    selectedDates.forEach(date => {
      const currentDaySlots = daySlots[date] || [];
      currentDaySlots.forEach(slot => {
        if (!slot.selected && slot.existingSlot) {
          slotsToDelete.push(slot.existingSlot.id);
        }
      });
    });

    if (slotsToDelete.length > 0) {
      try {
        await Promise.all(slotsToDelete.map(id => deleteSlot({ variables: { id } })));
        await refetchSlots();
      } catch (err) {
        console.error('Failed to delete slots:', err);
      }
    }
  };

  const generateWeekDates = () => {
    const start = moment().startOf('week');
    return Array.from({ length: 7 }, (_, i) => start.clone().add(i, 'days').format('YYYY-MM-DD'));
  };

  const weekDates = generateWeekDates();

  return (
    <div className="slot-grid-manager">
      <h2>Slot Management Dashboard</h2>
      
      {/* Location and Settings */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '15px', marginBottom: '20px' }}>
        <div className="row">
          <label>Location *</label>
          <select
            value={selectedLocation}
            onChange={(e) => setSelectedLocation(e.target.value)}
            style={{ width: '100%' }}
          >
            <option value="">Select location</option>
            {locations.map(location => (
              <option key={location} value={location}>{location}</option>
            ))}
            <option value="new">+ Add New Location</option>
          </select>
        </div>

        <div className="row">
          <label>Slot Duration (min)</label>
          <select
            value={slotDuration}
            onChange={(e) => setSlotDuration(Number(e.target.value))}
            style={{ width: '100%' }}
          >
            <option value={15}>15 min</option>
            <option value={30}>30 min</option>
            <option value={60}>60 min</option>
            <option value={90}>90 min</option>
          </select>
        </div>

        <div className="row">
          <label>Work Hours</label>
          <div style={{ display: 'flex', gap: '5px' }}>
            <input
              type="number"
              value={workStartHour}
              onChange={(e) => setWorkStartHour(Number(e.target.value))}
              min="0"
              max="23"
              style={{ width: '60px' }}
            />
            <span>-</span>
            <input
              type="number"
              value={workEndHour}
              onChange={(e) => setWorkEndHour(Number(e.target.value))}
              min="0"
              max="23"
              style={{ width: '60px' }}
            />
          </div>
        </div>
      </div>

      {/* Date Selection */}
      <div className="row" style={{ marginBottom: '20px' }}>
        <label>Select Days</label>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {weekDates.map(date => (
            <button
              key={date}
              type="button"
              className={`btn ${selectedDates.includes(date) ? 'primary' : ''}`}
              onClick={() => handleDateSelect(date)}
              style={{ 
                padding: '8px 12px',
                fontSize: '12px',
                background: selectedDates.includes(date) ? 'var(--accent-bg)' : 'transparent'
              }}
            >
              {moment(date).format('ddd D')}
            </button>
          ))}
        </div>
      </div>

      {/* Slot Grid */}
      {selectedLocation && selectedDates.length > 0 && (
        <div className="slot-grid-container">
          <h3>Available Slots - {selectedLocation}</h3>
          
          {selectedDates.map(date => (
            <div key={date} className="day-slot-grid" style={{ marginBottom: '20px' }}>
              <h4>{moment(date).format('dddd, MMMM D')}</h4>
              
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(auto-fill, minmax(80px, 1fr))',
                gap: '8px',
                padding: '15px',
                border: '1px solid var(--border)',
                borderRadius: '8px',
                background: 'var(--bg)'
              }}>
                {(daySlots[date] || []).map(slot => (
                  <button
                    key={slot.time}
                    type="button"
                    className={`slot-btn ${slot.selected ? 'selected' : ''}`}
                    onClick={() => handleSlotToggle(date, slot.time)}
                    disabled={slot.existingSlot?.isBooked}
                    style={{
                      padding: '8px 4px',
                      fontSize: '11px',
                      border: '1px solid var(--border)',
                      borderRadius: '4px',
                      background: slot.existingSlot?.isBooked 
                        ? '#ef4444' 
                        : slot.selected 
                          ? '#22c55e' 
                          : 'transparent',
                      color: slot.selected || slot.existingSlot?.isBooked ? 'white' : 'inherit',
                      cursor: slot.existingSlot?.isBooked ? 'not-allowed' : 'pointer',
                      opacity: slot.existingSlot?.isBooked ? 0.6 : 1
                    }}
                  >
                    {slot.time}
                    {slot.existingSlot?.isBooked && '🔴'}
                  </button>
                ))}
              </div>
            </div>
          ))}

          {/* Action Buttons */}
          <div className="actions" style={{ marginTop: '20px', display: 'flex', gap: '10px' }}>
            <button
              className="btn primary"
              onClick={handleCreateSlots}
              disabled={creating || !selectedLocation || selectedDates.length === 0}
            >
              {creating ? 'Creating...' : 'Create Selected Slots'}
            </button>
            
            <button
              className="btn"
              onClick={handleDeleteSlots}
              disabled={deleting || !selectedLocation || selectedDates.length === 0}
              style={{ background: '#ef4444', color: 'white' }}
            >
              {deleting ? 'Deleting...' : 'Delete Unselected Slots'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
