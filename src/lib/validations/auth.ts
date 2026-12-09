export interface LoginValues {
  email: string;
  password: string;
}

export interface RegisterValues {
  fullName: string;
  email: string;
  phone: string;
  employeeId: string;
  password: string;
  confirmPassword: string;
}

export type LoginErrors = Partial<Record<keyof LoginValues, string>>;
export type RegisterErrors = Partial<Record<keyof RegisterValues, string>>;

export interface PasswordStrength {
  minLength: boolean;
  hasLetter: boolean;
  hasNumber: boolean;
  isStrong: boolean;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[6-9]\d{9}$/;
const REF_CODE_RE = /^[A-Za-z0-9\s-]{2,20}$/;

/** Normalize common Indian phone formats (+91, 91 prefix, leading 0, spaces, hyphens) to 10 digits when applicable. */
export function normalizePhoneNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  return digits;
}

export function checkFullName(raw: string): string | undefined {
  const value = raw.trim();
  if (!value) return "Enter your full name";
  if (value.length < 2) return "Name looks too short";
  return undefined;
}

export function checkEmail(raw: string): string | undefined {
  const value = raw.trim().toLowerCase();
  if (!value) return "Enter your email address";
  if (!EMAIL_RE.test(value)) return "Enter a valid email address";
  return undefined;
}

export function checkPhone(raw: string): string | undefined {
  const digits = normalizePhoneNumber(raw);
  if (!digits) return "Enter your mobile number";
  if (!PHONE_RE.test(digits)) return "Enter a valid 10-digit mobile number";
  return undefined;
}

export function checkEmployeeId(raw: string): string | undefined {
  const value = raw.trim();
  if (!value) return undefined;
  if (!REF_CODE_RE.test(value)) {
    return "Reference code must be 2 to 20 letters, numbers, or hyphens";
  }
  return undefined;
}

export function evaluatePasswordStrength(raw: string): PasswordStrength {
  const minLength = raw.length >= 8;
  const hasLetter = /[A-Za-z]/.test(raw);
  const hasNumber = /\d/.test(raw);
  return {
    minLength,
    hasLetter,
    hasNumber,
    isStrong: minLength && hasLetter && hasNumber,
  };
}

export function checkPassword(raw: string): string | undefined {
  if (!raw) return "Create a password";
  const strength = evaluatePasswordStrength(raw);
  if (!strength.minLength) return "Use at least 8 characters";
  if (!strength.hasLetter || !strength.hasNumber) {
    return "Include at least one letter and one number";
  }
  return undefined;
}

export function validateLogin(values: LoginValues): LoginErrors {
  const errors: LoginErrors = {};
  const emailError = checkEmail(values.email);
  if (emailError) errors.email = emailError;
  if (!values.password) {
    errors.password = "Enter your password";
  }
  return errors;
}

export function validateRegister(values: RegisterValues): RegisterErrors {
  const errors: RegisterErrors = {};

  const nameError = checkFullName(values.fullName);
  if (nameError) errors.fullName = nameError;

  const emailError = checkEmail(values.email);
  if (emailError) errors.email = emailError;

  const phoneError = checkPhone(values.phone);
  if (phoneError) errors.phone = phoneError;

  const employeeIdError = checkEmployeeId(values.employeeId);
  if (employeeIdError) errors.employeeId = employeeIdError;

  const passwordError = checkPassword(values.password);
  if (passwordError) errors.password = passwordError;

  if (!values.confirmPassword) {
    errors.confirmPassword = "Confirm your password";
  } else if (values.password !== values.confirmPassword) {
    errors.confirmPassword = "Passwords do not match";
  }

  return errors;
}

/** Validate a relative internal redirect target to avoid loops back to auth screens or open redirects. */
export function resolveSafeNextPath(
  raw: string | null | undefined,
  fallback: string,
  portal?: "user" | "admin",
): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return fallback;
  }
  if (
    trimmed === "/login" ||
    trimmed === "/register" ||
    trimmed === "/admin/login" ||
    trimmed.startsWith("/login?") ||
    trimmed.startsWith("/register?") ||
    trimmed.startsWith("/admin/login?")
  ) {
    return fallback;
  }
  if (portal === "admin" && !trimmed.startsWith("/admin")) {
    return fallback;
  }
  if (portal === "user" && trimmed.startsWith("/admin")) {
    return fallback;
  }
  return trimmed;
}
