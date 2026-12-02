export interface User {
  firstName: string;
  lastName: string;
  age: number;
}

export interface CurrentUser {
  userId: string;
  firstName: string;
  lastName: string;
  fullName: string;
  phoneNumber: string | null;
  email: string | null;
  age: number | null; // null: account created by Google sign-in, age not informed yet
  // Additive API field: missing (older API) means BRL.
  currency?: string;
}
