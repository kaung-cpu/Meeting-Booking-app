import { useState, useEffect } from 'react';
import { useMutation, useQuery } from '@apollo/client/react';
import { GET_LOCATIONS, CREATE_LOCATION, DELETE_LOCATION } from '../graphql/locations';
import { GET_SLOTS } from '../graphql/slots';
import moment from 'moment';
import { gsap } from 'gsap';

type Location = {
  id: string;
  name: string;
  description?: string;
  capacity?: number;
  equipment?: string[];
  createdAt: string;
};

type Slot = {
  id: string;
  startTime: string;
  endTime: string;
  date: string;
  isBooked: boolean;
  meetingId?: string;
  location: string;
};

type LocationFormData = {
  name: string;
  description: string;
  capacity: number;
  equipment: string;
};

export function LocationManager() {
  const [showForm, setShowForm] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  const [formData, setFormData] = useState<LocationFormData>({
    name: '',
    description: '',
    capacity: 1,
    equipment: ''
  });

  // Animate form appearance/disappearance
  useEffect(() => {
    const formElement = document.querySelector('.location-form');
    if (!formElement) return;

    if (showForm) {
      // Set initial state for animation
      gsap.set(formElement, {
        opacity: 0,
        y: -20,
        scale: 0.95,
        overflow: 'hidden'
      });
      
      // Animate in the form container
      gsap.to(formElement, {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.5,
        ease: 'back.out(1.2)',
        onComplete: () => {
          gsap.set(formElement, { overflow: 'visible' });
          // Animate form fields sequentially
          gsap.fromTo('.location-form .row, .location-form h4, .location-form .actions', 
            { opacity: 0, y: 10 },
            { 
              opacity: 1, 
              y: 0, 
              duration: 0.3, 
              stagger: 0.08,
              ease: 'power2.out'
            }
          );
        }
      });
    } else {
      // Animate out with a slight delay for visual feedback
      gsap.to(formElement, {
        opacity: 0,
        y: -20,
        scale: 0.95,
        duration: 0.4,
        ease: 'power2.inOut',
        stagger: 0.05
      });
    }
  }, [showForm]);

  const { data, loading, error, refetch } = useQuery<{ locations: Location[] }>(GET_LOCATIONS);
  const { data: slotsData } = useQuery<{ slots: Slot[] }>(GET_SLOTS, {
    variables: { 
      startDate: moment().startOf('month').format('YYYY-MM-DD'),
      endDate: moment().add(2, 'months').endOf('month').format('YYYY-MM-DD')
    },
    skip: !selectedLocation
  });
  const [createLocation, { loading: creating }] = useMutation(CREATE_LOCATION);
  const [deleteLocation, { loading: deleting }] = useMutation(DELETE_LOCATION);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim()) return;

    try {
      await createLocation({
        variables: {
          input: {
            name: formData.name.trim(),
            description: formData.description.trim() || undefined,
            capacity: formData.capacity || undefined,
            equipment: formData.equipment 
              ? formData.equipment.split(',').map(item => item.trim()).filter(Boolean)
              : undefined
          }
        }
      });

      // Reset form
      setFormData({
        name: '',
        description: '',
        capacity: 1,
        equipment: ''
      });
      setShowForm(false);
      await refetch();
    } catch (err) {
      console.error('Failed to create location:', err);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this location? This will also delete all slots for this location.')) {
      try {
        await deleteLocation({ variables: { id } });
        await refetch();
      } catch (err) {
        console.error('Failed to delete location:', err);
      }
    }
  };

  const locations = data?.locations || [];

  return (
    <div className="location-manager" style={{ height: '100%',width: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h3>Location Management</h3>
        <button 
          className="btn primary"
          onClick={() => setShowForm(!showForm)}
        >
          {showForm ? 'Cancel' : '+ Add Location'}
        </button>
      </div>

      {/* Add Location Form */}
      {showForm && (
        <div className="card location-form" style={{ marginBottom: '20px', padding: '20px', border: '1px solid var(--border)' }}>
          <h4>Create New Location</h4>
          <form onSubmit={handleSubmit}>
            <div className="row">
              <label>Location Name *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Conference Room A, Virtual Meeting, Office 1"
                required
              />
            </div>

            <div className="row">
              <label>Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Brief description of the location"
                rows={3}
                style={{ resize: 'vertical' }}
              />
            </div>

            <div className="row">
              <label>Capacity</label>
              <input
                type="number"
                value={formData.capacity}
                onChange={(e) => setFormData({ ...formData, capacity: Number(e.target.value) })}
                min="1"
                placeholder="Maximum number of people"
              />
            </div>

            <div className="row">
              <label>Equipment</label>
              <input
                type="text"
                value={formData.equipment}
                onChange={(e) => setFormData({ ...formData, equipment: e.target.value })}
                placeholder="e.g., Projector, Whiteboard, Video Conference (comma-separated)"
              />
              <small className="muted">Separate multiple items with commas</small>
            </div>

            <div className="actions">
              <button 
                type="button" 
                className="btn"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="btn primary"
                disabled={creating}
              >
                {creating ? 'Creating...' : 'Create Location'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Locations List */}
      <div className="locations-list" style={{ flex: 1, overflowY: 'auto' }}>
        {loading && <div className="muted">Loading locations...</div>}
        {error && <div className="error">{error.message}</div>}
        
        {locations.length === 0 && !loading && (
          <div className="muted">No locations created yet. Add your first location to get started.</div>
        )}

        {locations.map((location) => (
          <div key={location.id} className="location-card" style={{
            padding: '15px',
            border: '1px solid var(--border)',
            borderRadius: '8px',
            marginBottom: '10px',
            background: selectedLocation === location.name ? 'var(--accent-bg)' : 'var(--bg)',
            cursor: 'pointer',
            transition: 'background 0.3s ease'
          }}>
            <div onClick={() => setSelectedLocation(selectedLocation === location.name ? null : location.name)}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ flex: 1 }}>
                  <h4 style={{ margin: '0 0 8px 0' }}>{location.name}</h4>
                  {location.description && (
                    <p className="muted" style={{ margin: '0 0 8px 0', fontSize: '14px' }}>
                      {location.description}
                    </p>
                  )}
                  <div style={{ display: 'flex', gap: '15px', fontSize: '14px', color: 'var(--muted-color)' }}>
                    {location.capacity && (
                      <span>👥 Capacity: {location.capacity}</span>
                    )}
                    {location.equipment && location.equipment.length > 0 && (
                      <span>🔧 {location.equipment.join(', ')}</span>
                    )}
                  </div>
                </div>
                
                <button
                  className="btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(location.id);
                  }}
                  disabled={deleting}
                  style={{
                    background: '#ef4444',
                    color: 'white',
                    padding: '6px 12px',
                    fontSize: '12px'
                  }}
                >
                  {deleting ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>

            {/* Show slots when location is selected */}
            {selectedLocation === location.name && slotsData?.slots && (
              <div style={{ marginTop: '15px', paddingTop: '15px', borderTop: '1px solid var(--border)' }}>
                <h5 style={{ margin: '0 0 10px 0', fontSize: '14px' }}>
                  All Slots ({slotsData.slots.filter(s => s.location === location.name).length})
                </h5>
                <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                  {slotsData.slots
                    .filter(slot => slot.location === location.name)
                    .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime))
                    .map((slot) => (
                      <div key={slot.id} style={{
                        padding: '8px',
                        marginBottom: '5px',
                        border: '1px solid var(--border)',
                        borderRadius: '4px',
                        background: slot.isBooked 
                          ? 'color-mix(in srgb, #ef4444 10%, transparent)' 
                          : 'color-mix(in srgb, #22c55e 10%, transparent)',
                        fontSize: '12px'
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <strong>{slot.date}</strong> • {slot.startTime} - {slot.endTime}
                          </div>
                          <span style={{
                            padding: '2px 6px',
                            borderRadius: '3px',
                            fontSize: '10px',
                            background: slot.isBooked ? '#ef4444' : '#22c55e',
                            color: 'white'
                          }}>
                            {slot.isBooked ? '🔴 Booked' : '🟢 Available'}
                          </span>
                        </div>
                        {slot.meetingId && (
                          <div style={{ marginTop: '4px', color: 'var(--muted-color)' }}>
                            Meeting ID: {slot.meetingId}
                          </div>
                        )}
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
