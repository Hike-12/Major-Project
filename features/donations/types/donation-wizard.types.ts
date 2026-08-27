import type { donationTypes } from "../schemas";

export type DonationType = (typeof donationTypes)[number];

export interface DonationDraft {
  donationType: DonationType;
  donorType: string;
  title: string;
  description: string;
  quantity: string;
  unit: string;
  availableFrom: string;
  availableUntil: string;
  expiryAt: string;
  specialInstructions: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  images: string[];
  details: Record<string, string | number | boolean>;
}

export type LocationResult = {
  id: string;
  displayName: string;
  latitude: number;
  longitude: number;
};

export const DONATION_TYPE_LABELS: Record<DonationType, string> = {
  FOOD: "Food & Meals",
  CLOTHES: "Clothes & Apparel",
  MEDICINES: "Medicines & Medical Supplies",
  BOOKS: "Books & Educational Items",
  ELECTRONICS: "Electronics & Appliances",
  HOUSEHOLD_ITEMS: "Household Goods",
  OTHER: "Other Essentials",
};
