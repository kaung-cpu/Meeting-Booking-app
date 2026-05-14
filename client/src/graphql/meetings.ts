import { gql } from "@apollo/client/core";

export const GET_MEETINGS = gql`
  query GetMeetings {
    meetings {
      id
      title
      hostName
      startAt
      endAt
      createdAt
      createdBy {
        id
        name
        email
        role
      }
    }
  }
`;

export const CREATE_MEETING = gql`
  mutation CreateMeeting($input: CreateMeetingInput!) {
    createMeeting(input: $input) {
      id
      title
      hostName
      startAt
      endAt
      createdAt
      createdBy {
        id
        name
        email
        role
      }
      inviteEmails
    }
  }
`;


export const CANCEL_MEETING = gql`
  mutation CancelMeeting($id: ID!) {
    cancelMeeting(id: $id)
  }
`;

// In the current backend demo, cancelled meetings are removed from `meetings`.
// This query is added for your UI, and should be implemented server-side.
export const GET_CANCELLED_MEETINGS = gql`
  query GetCancelledMeetings {
    cancelledMeetings {
      id
      title
      hostName
      startAt
      endAt
      createdAt
      cancelledAt
      inviteEmails
      createdBy {
        id
        name
        email
        role
      }
    }
  }
`;



