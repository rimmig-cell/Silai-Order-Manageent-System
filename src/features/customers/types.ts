import type { CustomerType } from "@/features/customers/constants";

export type Customer = {
  id: string;
  code: string;
  customerType: CustomerType;
  name: string;
  contactPerson: string | null;
  phone: string;
  email: string | null;
  farmName: string | null;
  emirate: string;
  location: string | null;
  farmSizeHa: string | null;
  crops: string | null;
  isActive: boolean;
};
