export type UserRole = "USER" | "ADMIN";

export interface PublicUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  employeeId: string;
  role: UserRole;
}
