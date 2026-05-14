import { gql } from "@apollo/client/core";

export const SETTINGS = gql`
  query Settings {
    settings {
      workDays
      workStartHour
      workEndHour
    }
  }
`;

export const UPDATE_SETTINGS = gql`
  mutation UpdateSettings($input: UpdateSettingsInput!) {
    updateSettings(input: $input) {
      workDays
      workStartHour
      workEndHour
    }
  }
`;

