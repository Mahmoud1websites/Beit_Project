export type Role = "admin" | "landlord" | "tenant" | "technician";

// The safe user object returned by the API (it never has a password)
export type User = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: Role;
  is_verified: boolean;
  is_active: boolean;
  created_at: string;
};

// One field's problem, sent by the backend for validation errors
export type FieldError = {
  field: string;
  message: string;
};

// Every success response looks like this
export type ApiResponse<T> = {
  success: true;
  message: string;
  data: T;
};

// Every error response looks like this
export type ApiErrorBody = {
  success: false;
  message: string;
  errors?: FieldError[];
};

// data of login and refresh
export type AuthData = {
  accessToken: string;
  user: User;
};

// data of register and profile update
export type UserData = {
  user: User;
};
