import { useState, useEffect } from 'react';
import { useQuery } from '@apollo/client/react';
import { GET_SLOTS } from '../graphql/slots';
import { DELETE_SLOT } from '../graphql/slots';
import { useMutation } from '@apollo/client/react';
import { gsap } from 'gsap';

type Slot = {
  id: string;
  startTime: string;
  endTime: string;
  date: string;
  isBooked: boolean;
  meetingId?: string;
  location: string;
};

type LocationSlots = {
  [location: string]: Slot[];
};

export function LocationSlotList() {
  const [expandedLocation, setExpandedLocation] = useState<string | null>(null);
  const [locationSlots, setLocationSlots] = useState<LocationSlots>({});

  const { data, loading, error, refetch } = useQuery<{ slots: Slot[] }>(GET_SLOTS, {
    variables: { 
      startDate: '2024-01-01',
      endDate: '2025-12-31'
    },
  });

  const [deleteSlot, { loading: deleting }] = useMutation(DELETE_SLOT);

  useEffect(() => {
    if (data?.slots) {
      const grouped: LocationSlots = {};
      data.slots.forEach(slot => {
        if (!grouped[slot.location]) {
          grouped[slot.location] = [];
        }
        grouped[slot.location].push(slot);
      });
      setLocationSlots(grouped);
    }
  }, [data]);

  useEffect(() => {
    if (expandedLocation) {
      gsap.fromTo(`.slots-container-${expandedLocation.replace(/\s+/g, '-')}`, 
        { 
          height: 0, 
          opacity: 0,
          overflow: 'hidden'
        },
        { 
          height: 'auto', 
          opacity: 1,
          duration: 0.4,
          ease: 'power2.inOut'
        }
      );
    }
  }, [expandedLocation]);

  const handleLocationClick = (location: string) => {
    if (expandedLocation === location) {
      // Collapse
      gsap.to(`.slots-container-${location.replace(/\s+/g, '-')}`, {
        height: 0,
        opacity: 0,
        duration: 0.3,
        ease: 'power2.inOut',
        onComplete: () => setExpandedLocation(null)
      });
    } else {
      // Expand new location
      setExpandedLocation(location);
    }
  };

  const handleDeleteSlot = async (slotId: string) => {
    try {
      await deleteSlot({ variables: { id: slotId } });
      await refetch();
    } catch (err) {
      console.error('Failed to delete slot:', err);
    }
  };

  if (loading) return <div className="muted">Loading slots...</div>;
  if (error) return <div className="error">{error.message}</div>;

  const locations = Object.keys(locationSlots);

  return (
    <div className="location-slot-list">
      <h3>Locations & Slots</h3>
      
      {locations.length === 0 ? (
        <div className="muted">No slots created yet.</div>
      ) : (
        <div className="locations-container" style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          {locations.map((location) => (
            <div key={location} className="location-card" style={{
              border: '1px solid var(--border)',
              borderRadius: '12px',
              overflow: 'hidden',
              background: 'var(--bg)'
            }}>
              {/* Location Header */}
              <div
                className="location-header"
                style={{
                  padding: '15px 20px',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: expandedLocation === location ? 'var(--accent-bg)' : 'transparent',
                  transition: 'background 0.3s ease'
                }}
                onClick={() => handleLocationClick(location)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '18px', fontWeight: '600' }}>{location}</span>
                  <span className="muted" style={{ fontSize: '14px' }}>
                    ({locationSlots[location].length} slots)
                  </span>
                </div>
                <div style={{
                  fontSize: '20px',
                  transform: expandedLocation === location ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.3s ease'
                }}>
                  ▼
                </div>
              </div>

              {/* Slots Container */}
              <div
                className={`slots-container-${location.replace(/\s+/g, '-')}`}
                style={{
                  overflow: 'hidden',
                  height: expandedLocation === location ? 'auto' : '0',
                  opacity: expandedLocation === location ? '1' : '0'
                }}
              >
                <div style={{ padding: '0 20px 20px' }}>
                  <div className="slots-grid" style={{ display: 'grid', gap: '10px' }}>
                    {locationSlots[location]
                      .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime))
                      .map((slot) => (
                        <div
                          key={slot.id}
                          className="slot-item"
                          style={{
                            padding: '12px',
                            border: '1px solid var(--border)',
                            borderRadius: '8px',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            background: slot.isBooked 
                              ? 'color-mix(in srgb, #ef4444 10%, transparent)' 
                              : 'color-mix(in srgb, #22c55e 10%, transparent)'
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: '600', fontSize: '14px' }}>
                              {slot.date} • {slot.startTime} - {slot.endTime}
                            </div>
                            <div className="muted" style={{ fontSize: '12px' }}>
                              {slot.isBooked ? '🔴 Booked' : '🟢 Available'}
                              {slot.meetingId && ` • Meeting: ${slot.meetingId}`}
                            </div>
                          </div>
                          <button
                            className="btn"
                            onClick={() => handleDeleteSlot(slot.id)}
                            disabled={deleting || slot.isBooked}
                            style={{ 
                              fontSize: '12px',
                              padding: '6px 12px',
                              opacity: (deleting || slot.isBooked) ? 0.5 : 1,
                              cursor: (deleting || slot.isBooked) ? 'not-allowed' : 'pointer'
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
