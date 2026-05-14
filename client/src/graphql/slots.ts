import { gql } from "@apollo/client/core";

export const GET_SLOTS = gql`
  query GetSlots($startDate: String!, $endDate: String!) {
    slots(startDate: $startDate, endDate: $endDate) {
      id
      startTime
      endTime
      date
      isBooked
      meetingId
      location
    }
  }
`;

export const CREATE_SLOT = gql`
  mutation CreateSlot($input: CreateSlotInput!) {
    createSlot(input: $input) {
      id
      startTime
      endTime
      date
      isBooked
      location
    }
  }
`;

export const CREATE_RECURRING_SLOTS = gql`
  mutation CreateRecurringSlots($input: CreateRecurringSlotsInput!) {
    createRecurringSlots(input: $input) {
      id
      startTime
      endTime
      date
      isBooked
    }
  }
`;

export const DELETE_SLOT = gql`
  mutation DeleteSlot($id: ID!) {
    deleteSlot(id: $id) {
      id
    }
  }
`;

export const UPDATE_SLOT = gql`
  mutation UpdateSlot($id: ID!, $input: UpdateSlotInput!) {
    updateSlot(id: $id, input: $input) {
      id
      startTime
      endTime
      date
      isBooked
      location
    }
  }
`;

export const CREATE_BULK_SLOTS = gql`
  mutation CreateBulkSlots($input: CreateBulkSlotsInput!) {
    createBulkSlots(input: $input) {
      id
      startTime
      endTime
      date
      isBooked
      location
    }
  }
`;
