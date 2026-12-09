import { isPickupSlotAvailable } from "@/lib/pickup";
import {
  checkEmployeeId,
  checkFullName,
  checkPhone,
} from "@/lib/validations/auth";
import { PAYMENT_METHODS } from "@/types/order";
import type { PaymentMethodType } from "@/types/order";

export const NOTES_MAX_LENGTH = 200;

export interface CheckoutValues {
  fullName: string;
  phone: string;
  employeeId: string;
  pickupDate: string;
  pickupTime: string;
  notes: string;
  paymentMethod: PaymentMethodType;
}

export type CheckoutErrors = Partial<Record<keyof CheckoutValues, string>>;

// Browser-side check for quick feedback. In Phase 7 the server repeats it.
export function validateCheckout(
  values: CheckoutValues,
  now: Date,
): CheckoutErrors {
  const errors: CheckoutErrors = {};

  const fullNameError = checkFullName(values.fullName);
  if (fullNameError) errors.fullName = fullNameError;

  const phoneError = checkPhone(values.phone);
  if (phoneError) errors.phone = phoneError;

  const employeeIdError = checkEmployeeId(values.employeeId);
  if (employeeIdError) errors.employeeId = employeeIdError;

  if (values.pickupDate === "") {
    errors.pickupDate = "Choose a pickup day";
  }

  if (values.pickupTime === "") {
    errors.pickupTime = "Choose a pickup time";
  } else if (
    values.pickupDate !== "" &&
    !isPickupSlotAvailable(values.pickupDate, values.pickupTime, now)
  ) {
    errors.pickupTime = "That time is no longer available. Please choose another.";
  }

  if (values.notes.trim().length > NOTES_MAX_LENGTH) {
    errors.notes = `Notes must be ${NOTES_MAX_LENGTH} characters or fewer`;
  }

  // Only the two known payment methods are accepted.
  if (!PAYMENT_METHODS.includes(values.paymentMethod)) {
    errors.paymentMethod = "Choose a payment method";
  }

  return errors;
}