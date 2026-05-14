import type { Step } from '../common/Wizard';
import { BasicInfoStep } from './BasicInfoStep';
import { DateTimeLocationStep } from './DateTimeLocationStep';
import { ConfirmationStep } from './ConfirmationStep';

export const bookingSteps: Array<Step> = [
  {
    label: 'Basic Information',
    main: BasicInfoStep,
  },
  {
    label: 'Date & Location',
    main: DateTimeLocationStep,
  },
  {
    label: 'Confirmation',
    main: ConfirmationStep,
  },
];
