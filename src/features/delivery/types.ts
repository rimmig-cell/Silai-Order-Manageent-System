export type DeliveryMethod = {
  code: "delivery" | "collection";
  name: string;
  description: string;
  chargeFils: number;
};
